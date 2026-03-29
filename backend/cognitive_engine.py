"""
Cognitive Inference Engine — v4
Balanced weighted signal fusion with HEAD POSE (gaze direction) support.

5 signal sources:
1. Emotion (FER)        — 25%
2. Activity (keyboard/mouse) — 25%
3. Blinks (MediaPipe)   — 15%
4. Browser (tab active)  — 10%
5. Gaze (head pose)     — 25%   ← NEW: looking away = instant distraction

Key design: Neutral emotion no longer maps to focus.
Focus requires ACTIVE signals + looking at screen.
"""

from dataclasses import dataclass
from typing import Dict, List, Any, Optional


@dataclass
class CognitiveState:
    state: str
    focus_score: float
    confusion_score: float
    fatigue_score: float
    distraction_score: float
    confidence: float


# Signal weights — now includes gaze
WEIGHTS = {
    "emotion": 0.25,
    "blink": 0.15,
    "activity": 0.25,
    "browser": 0.10,
    "gaze": 0.25,       # Head pose is a strong distraction signal
}

STATE_EMA_ALPHA = 0.4

# Blink rate ranges (research: normal 15-20/min)
NORMAL_BLINK_LOW = 10.0
NORMAL_BLINK_HIGH = 20.0
FATIGUE_BLINK = 25.0


class CognitiveEngine:
    def __init__(self) -> None:
        self.history: List[Dict[str, Any]] = []
        self._ema_scores: Optional[Dict[str, float]] = None
        self._baseline: Optional[Dict[str, float]] = None
        self._calibration_buffer: List[Dict[str, float]] = []
        self._frame_count: int = 0
        self.WARMUP_FRAMES: int = 5  # Return ramping scores during warmup

    def infer(
        self,
        emotion: str,
        emotion_scores: Dict[str, float],
        blink_rate: float,
        activity_score: float = 0.0,
        is_tab_active: bool = True,
        is_idle: bool = False,
        gaze_direction: str = "center",
        is_looking_away: bool = False,
        away_duration: int = 0,
    ) -> Dict[str, Any]:
        """Infer cognitive state from multiple signals including head pose."""
        self._frame_count += 1

        # 1. Compute signal contributions
        e_sig = self._emotion_signals(emotion, emotion_scores, activity_score, is_idle)
        b_sig = self._blink_signals(blink_rate)
        a_sig = self._activity_signals(activity_score, is_idle)
        br_sig = self._browser_signals(is_tab_active)
        g_sig = self._gaze_signals(gaze_direction, is_looking_away, away_duration)

        # 2. Weighted fusion
        raw: Dict[str, float] = {}
        for state in ["focus", "confusion", "fatigue", "distraction"]:
            raw[state] = (
                e_sig[state] * WEIGHTS["emotion"] +
                b_sig[state] * WEIGHTS["blink"] +
                a_sig[state] * WEIGHTS["activity"] +
                br_sig[state] * WEIGHTS["browser"] +
                g_sig[state] * WEIGHTS["gaze"]
            )

        # 3. Normalize to 100%
        total = sum(raw.values())
        if total > 0:
            normalized = {k: (v / total) * 100.0 for k, v in raw.items()}
        else:
            normalized = {k: 25.0 for k in raw}

        # 4. Temporal smoothing (starts from exactly 0)
        smoothed = self._apply_ema(normalized)

        # 5. Dominant state
        dominant = max(smoothed, key=lambda k: smoothed[k])
        confidence = smoothed[dominant]

        # 6. Calibrate
        self._update_baseline(smoothed)

        final = {k: round(v, 1) for k, v in smoothed.items()}

        self.history.append({
            "state": dominant,
            "focus": final["focus"],
            "confusion": final["confusion"],
            "fatigue": final["fatigue"],
            "distraction": final["distraction"],
        })

        return {
            "state": dominant,
            "focus_score": final["focus"],
            "confusion_score": final["confusion"],
            "fatigue_score": final["fatigue"],
            "distraction_score": final["distraction"],
            "confidence": round(confidence, 1),
        }

    def _emotion_signals(
        self, emotion: str, scores: Dict[str, float],
        activity_score: float, is_idle: bool,
    ) -> Dict[str, float]:
        """
        Convert emotion to cognitive signals.
        Neutral face + low activity = distraction, not focus.
        """
        happy = scores.get("happy", 0.0)
        sad = scores.get("sad", 0.0)
        angry = scores.get("angry", 0.0)
        surprise = scores.get("surprise", 0.0)
        neutral = scores.get("neutral", 0.0)
        fear = scores.get("fear", 0.0)
        disgust = scores.get("disgust", 0.0)

        engaged = activity_score > 30 and not is_idle

        if engaged:
            focus = neutral * 0.3 + happy * 0.5
        else:
            focus = happy * 0.3

        confusion = surprise * 0.5 + fear * 0.3 + angry * 0.3

        fatigue = sad * 0.6 + disgust * 0.3
        if not engaged:
            fatigue += neutral * 0.3

        distraction = happy * 0.2 + fear * 0.2
        if not engaged:
            distraction += neutral * 0.35

        max_score = max(scores.values()) if scores else 0.0
        if max_score < 0.3:
            distraction += 0.25

        return {"focus": focus, "confusion": confusion, "fatigue": fatigue, "distraction": distraction}

    def _blink_signals(self, blink_rate: float) -> Dict[str, float]:
        """Blink rate to cognitive signals."""
        focus = 0.0
        confusion = 0.0
        fatigue = 0.0
        distraction = 0.0

        if NORMAL_BLINK_LOW <= blink_rate <= NORMAL_BLINK_HIGH:
            focus = 0.8
        elif blink_rate < NORMAL_BLINK_LOW:
            if blink_rate < 3.0:
                fatigue = 0.4
                distraction = 0.3
            else:
                focus = 0.5
                fatigue = 0.1
        elif blink_rate > FATIGUE_BLINK:
            fatigue = 0.8
            distraction = 0.1
        elif blink_rate > NORMAL_BLINK_HIGH:
            fatigue = 0.4
            confusion = 0.3
            focus = 0.1

        return {"focus": focus, "confusion": confusion, "fatigue": fatigue, "distraction": distraction}

    def _activity_signals(self, activity_score: float, is_idle: bool) -> Dict[str, float]:
        """Activity level to cognitive signals."""
        level = activity_score / 100.0

        if is_idle:
            return {"focus": 0.0, "confusion": 0.0, "fatigue": 0.4, "distraction": 0.6}
        elif level > 0.6:
            return {"focus": 1.0, "confusion": 0.0, "fatigue": 0.0, "distraction": 0.0}
        elif level > 0.3:
            return {"focus": 0.5, "confusion": 0.1, "fatigue": 0.1, "distraction": 0.2}
        elif level > 0.1:
            return {"focus": 0.2, "confusion": 0.1, "fatigue": 0.2, "distraction": 0.4}
        else:
            return {"focus": 0.0, "confusion": 0.0, "fatigue": 0.3, "distraction": 0.7}

    def _browser_signals(self, is_tab_active: bool) -> Dict[str, float]:
        """Tab visibility signal."""
        if is_tab_active:
            return {"focus": 0.6, "confusion": 0.0, "fatigue": 0.0, "distraction": 0.0}
        else:
            return {"focus": 0.0, "confusion": 0.0, "fatigue": 0.2, "distraction": 0.8}

    def _gaze_signals(
        self, gaze_direction: str, is_looking_away: bool, away_duration: int,
    ) -> Dict[str, float]:
        """
        Head pose → cognitive signals.
        Looking at screen = focus. Looking away = distraction.
        The longer they look away, the stronger the distraction signal.
        """
        if gaze_direction == "center":
            # Looking straight at the screen — very strong focus signal
            return {"focus": 0.9, "confusion": 0.0, "fatigue": 0.0, "distraction": 0.0}

        elif is_looking_away:
            # Actively looking away from screen
            if away_duration >= 5:
                # Looked away for 5+ seconds — very distracted
                return {"focus": 0.0, "confusion": 0.0, "fatigue": 0.1, "distraction": 0.9}
            elif away_duration >= 3:
                # 3-5 seconds — getting distracted
                return {"focus": 0.0, "confusion": 0.0, "fatigue": 0.1, "distraction": 0.7}
            else:
                # Brief glance away (1-2s) — might be thinking
                return {"focus": 0.1, "confusion": 0.2, "fatigue": 0.0, "distraction": 0.4}

        else:
            # Slight head tilt but not strongly away
            if gaze_direction in ("looking_down",):
                # Looking down could be reading notes
                return {"focus": 0.3, "confusion": 0.2, "fatigue": 0.1, "distraction": 0.2}
            else:
                # Looking left/right/up slightly
                return {"focus": 0.1, "confusion": 0.1, "fatigue": 0.0, "distraction": 0.5}

    def _apply_ema(self, scores: Dict[str, float]) -> Dict[str, float]:
        """Temporal smoothing starting from exactly 0."""
        if self._ema_scores is None:
            self._ema_scores = {k: 0.0 for k in scores}

        # Start with a gentle alpha so values rise smoothly from 0
        # instead of jumping straight to 40% on the first frame.
        alpha = 0.1 if self._frame_count <= 20 else STATE_EMA_ALPHA

        smoothed = {}
        for state in scores:
            raw = scores[state]
            prev = self._ema_scores.get(state, 0.0)
            smoothed[state] = alpha * raw + (1 - alpha) * prev

        self._ema_scores = smoothed
        return smoothed

    def _update_baseline(self, scores: Dict[str, float]) -> None:
        if self._frame_count <= 30:
            self._calibration_buffer.append(dict(scores))
        elif self._baseline is None and self._calibration_buffer:
            self._baseline = {}
            for state in ["focus", "confusion", "fatigue", "distraction"]:
                values = [s[state] for s in self._calibration_buffer]
                self._baseline[state] = sum(values) / len(values)

    def get_timeline(self) -> List[Dict[str, Any]]:
        return list(self.history[-100:])

    def reset(self) -> None:
        self.history = []
        self._ema_scores = None
        self._baseline = None
        self._calibration_buffer = []
        self._frame_count = 0
