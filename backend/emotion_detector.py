"""
Emotion Detection Module — v3
Uses FER (Facial Expression Recognition) as the primary detection engine.
Includes CLAHE preprocessing, temporal smoothing (EMA), and multi-face support.
"""

import numpy as np
import cv2
from typing import Dict, Any, Optional, List
from fer import FER

# Standard emotion labels
EMOTIONS = ["happy", "sad", "angry", "surprise", "neutral", "fear", "disgust"]

# Temporal smoothing factor (higher = more responsive, lower = smoother)
EMA_ALPHA = 0.5


class EmotionDetector:
    def __init__(self) -> None:
        # Use OpenCV Haar cascade (fast, reliable) instead of MTCNN
        self.detector = FER(mtcnn=False)
        self._ema_scores: Optional[Dict[str, float]] = None
        self._frame_count: int = 0
        print("✓ FER emotion detector initialized")

    def _preprocess(self, frame: np.ndarray) -> np.ndarray:
        """Enhance frame with CLAHE contrast + noise reduction."""
        h, w = frame.shape[:2]

        # Resize if too large (speed)
        if w > 640:
            scale = 640.0 / w
            frame = cv2.resize(frame, (640, int(h * scale)))

        # CLAHE contrast enhancement on luminance channel
        lab = cv2.cvtColor(frame, cv2.COLOR_BGR2LAB)
        clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
        lab[:, :, 0] = clahe.apply(lab[:, :, 0])
        enhanced = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)

        # Light Gaussian blur to reduce noise
        enhanced = cv2.GaussianBlur(enhanced, (3, 3), 0)

        return enhanced

    def _apply_ema(self, raw: Dict[str, float]) -> Dict[str, float]:
        """Exponential moving average for stable, jitter-free output."""
        if self._ema_scores is None:
            self._ema_scores = dict(raw)
            return dict(raw)

        smoothed = {}
        for e in EMOTIONS:
            r = raw.get(e, 0.0)
            p = self._ema_scores.get(e, 0.0)
            smoothed[e] = EMA_ALPHA * r + (1 - EMA_ALPHA) * p
        self._ema_scores = smoothed
        return smoothed

    def detect(self, frame: np.ndarray) -> Dict[str, Any]:
        """
        Detect emotions from a BGR video frame.
        Returns dominant emotion, all scores (0-1), face_detected flag, num_faces.
        """
        self._frame_count += 1

        try:
            enhanced = self._preprocess(frame)

            # Run FER detection
            results = self.detector.detect_emotions(enhanced)

            # If CLAHE-enhanced didn't find faces, try the raw frame
            if not results:
                results = self.detector.detect_emotions(frame)

            # Last resort: try grayscale-converted frame
            if not results:
                gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                gray_bgr = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
                results = self.detector.detect_emotions(gray_bgr)

            if not results:
                return self._default_result()

            # Pick the largest face (closest to camera)
            if len(results) > 1:
                face = max(results, key=lambda r: r["box"][2] * r["box"][3])
            else:
                face = results[0]

            # Extract raw emotion scores (FER returns 0.0-1.0)
            raw_emotions = face.get("emotions", {})
            normalized: Dict[str, float] = {}
            for e in EMOTIONS:
                normalized[e] = float(raw_emotions.get(e, 0.0))

            # Apply temporal smoothing
            smoothed = self._apply_ema(normalized)

            # Get dominant emotion
            dominant = max(smoothed, key=lambda k: smoothed[k])

            # Face bounding box
            box = face.get("box", [0, 0, 0, 0])

            return {
                "dominant_emotion": dominant,
                "scores": smoothed,
                "face_detected": True,
                "face_region": {
                    "x": box[0], "y": box[1],
                    "w": box[2], "h": box[3],
                },
                "num_faces": len(results),
            }

        except Exception as e:
            print(f"Emotion detect error: {e}")
            return self._default_result()

    def _default_result(self) -> Dict[str, Any]:
        """Default when no face is found."""
        return {
            "dominant_emotion": "neutral",
            "scores": {e: (1.0 if e == "neutral" else 0.0) for e in EMOTIONS},
            "face_detected": False,
            "face_region": {},
            "num_faces": 0,
        }
