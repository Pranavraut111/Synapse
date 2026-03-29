"""
Blink Detection Module — v3
Uses MediaPipe FaceLandmarker with blendshapes for accurate blink counting.

Key fix for 1fps webcam: Instead of requiring open→closed→open transitions
(which miss 300ms blinks at 1s intervals), we count EVERY frame where
a blink is detected. At 1fps, each "eyes closed" frame = 1 blink.
We also use very sensitive blendshape thresholds.
"""

import os
import time
from typing import Any, Dict, List

import numpy as np
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision


# Eye landmark indices for EAR calculation
LEFT_EYE_UPPER = [159, 160, 161, 158]
LEFT_EYE_LOWER = [145, 144, 153, 163]
LEFT_EYE_LEFT = 33
LEFT_EYE_RIGHT = 133

RIGHT_EYE_UPPER = [386, 387, 388, 385]
RIGHT_EYE_LOWER = [374, 373, 380, 390]
RIGHT_EYE_LEFT = 362
RIGHT_EYE_RIGHT = 263

# Much lower thresholds for 1fps capture
BLENDSHAPE_BLINK_THRESHOLD = 0.15    # Was 0.3 — now catches partial blinks
EAR_BLINK_THRESHOLD = 0.21           # Was 0.18 — slightly higher catches more
EAR_RELATIVE_DROP = 0.18             # Was 0.25 — 18% drop from baseline = blink
EAR_HISTORY_SIZE = 8

MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "face_landmarker.task")


class BlinkDetector:
    def __init__(self) -> None:
        base_options = mp_python.BaseOptions(model_asset_path=MODEL_PATH)
        options = vision.FaceLandmarkerOptions(
            base_options=base_options,
            output_face_blendshapes=True,
            output_facial_transformation_matrixes=False,
            num_faces=1,
            min_face_detection_confidence=0.4,
            min_face_presence_confidence=0.4,
            min_tracking_confidence=0.4,
            running_mode=vision.RunningMode.IMAGE,
        )
        self.landmarker = vision.FaceLandmarker.create_from_options(options)

        self.blink_count: int = 0
        self.start_time: float = time.time()
        self.ear_history: List[float] = []
        self.last_blink_time: float = 0.0
        self.min_blink_gap: float = 0.3  # Minimum 300ms between counted blinks
        self.blink_timestamps: List[float] = []  # Sliding window for accurate rate
        self.BLINK_WINDOW: float = 60.0  # 60-second window for blinks/min

    def _calculate_ear(self, landmarks: Any, upper: List[int], lower: List[int], left: int, right: int) -> float:
        """Calculate Eye Aspect Ratio."""
        left_pt = np.array([landmarks[left].x, landmarks[left].y])
        right_pt = np.array([landmarks[right].x, landmarks[right].y])
        horizontal = float(np.linalg.norm(left_pt - right_pt))

        if horizontal < 0.001:
            return 0.3

        vertical_sum = 0.0
        count = min(len(upper), len(lower))
        for i in range(count):
            u = np.array([landmarks[upper[i]].x, landmarks[upper[i]].y])
            l = np.array([landmarks[lower[i]].x, landmarks[lower[i]].y])
            vertical_sum += float(np.linalg.norm(u - l))

        return (vertical_sum / count) / horizontal

    def detect(self, frame: np.ndarray) -> Dict[str, Any]:
        """Detect blinks from a video frame."""
        try:
            rgb_frame = frame[:, :, ::-1].copy()
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb_frame)
            result = self.landmarker.detect(mp_image)

            if not result.face_landmarks:
                return {
                    "blink_count": self.blink_count,
                    "blink_rate": self._blink_rate(),
                    "ear_value": 0.0,
                    "face_detected": False,
                    "landmarks": None,
                    "frame_width": frame.shape[1],
                    "frame_height": frame.shape[0],
                }

            landmarks = result.face_landmarks[0]

            # Calculate EAR
            left_ear = self._calculate_ear(landmarks, LEFT_EYE_UPPER, LEFT_EYE_LOWER, LEFT_EYE_LEFT, LEFT_EYE_RIGHT)
            right_ear = self._calculate_ear(landmarks, RIGHT_EYE_UPPER, RIGHT_EYE_LOWER, RIGHT_EYE_LEFT, RIGHT_EYE_RIGHT)
            avg_ear = (left_ear + right_ear) / 2.0

            # === PRIMARY: Blendshape-based detection (most reliable) ===
            blink_detected = False
            blink_score = 0.0

            if result.face_blendshapes:
                blendshapes = result.face_blendshapes[0]
                left_blink = 0.0
                right_blink = 0.0
                for bs in blendshapes:
                    if bs.category_name == "eyeBlinkLeft":
                        left_blink = bs.score
                    elif bs.category_name == "eyeBlinkRight":
                        right_blink = bs.score

                blink_score = max(left_blink, right_blink)
                if blink_score > BLENDSHAPE_BLINK_THRESHOLD:
                    blink_detected = True

            # === SECONDARY: EAR-based detection ===
            # Absolute threshold
            if avg_ear < EAR_BLINK_THRESHOLD:
                blink_detected = True

            # Relative drop from baseline
            if len(self.ear_history) >= 3:
                baseline = sum(self.ear_history[-5:]) / len(self.ear_history[-5:])
                if baseline > 0 and avg_ear < baseline * (1.0 - EAR_RELATIVE_DROP):
                    blink_detected = True

            # Count the blink (with minimum gap to avoid double-counting)
            now = time.time()
            if blink_detected and (now - self.last_blink_time) > self.min_blink_gap:
                self.blink_count += 1
                self.last_blink_time = now
                self.blink_timestamps.append(now)

            # Update EAR history only when eyes are open
            if not blink_detected:
                self.ear_history.append(avg_ear)
                if len(self.ear_history) > EAR_HISTORY_SIZE:
                    self.ear_history = self.ear_history[-EAR_HISTORY_SIZE:]

            return {
                "blink_count": self.blink_count,
                "blink_rate": self._blink_rate(),
                "ear_value": float(round(avg_ear, 4)),
                "face_detected": True,
                "landmarks": landmarks,
                "frame_width": frame.shape[1],
                "frame_height": frame.shape[0],
            }

        except Exception as e:
            print(f"Blink detection error: {e}")
            return {
                "blink_count": self.blink_count,
                "blink_rate": self._blink_rate(),
                "ear_value": 0.0,
                "face_detected": False,
                "landmarks": None,
                "frame_width": frame.shape[1] if frame is not None else 0,
                "frame_height": frame.shape[0] if frame is not None else 0,
            }

    def _blink_rate(self) -> float:
        """Blinks per minute using a 60-second sliding window."""
        now = time.time()
        # Prune timestamps older than the window
        self.blink_timestamps = [t for t in self.blink_timestamps if now - t <= self.BLINK_WINDOW]
        
        elapsed = now - self.start_time
        if elapsed < 1:
            return 0.0
        
        count_in_window = len(self.blink_timestamps)
        
        # FIX: To ensure blink rate starts from 0 and scales up accurately,
        # we assume a minimum window of 60 seconds for the calculation.
        # This means the rate equals the raw blink count until 1 minute has passed.
        calc_window = max(elapsed, 60.0)
        
        return round((count_in_window / calc_window) * 60.0, 1)

    def reset(self) -> None:
        self.blink_count = 0
        self.start_time = time.time()
        self.ear_history = []
        self.last_blink_time = 0.0
        self.blink_timestamps = []
