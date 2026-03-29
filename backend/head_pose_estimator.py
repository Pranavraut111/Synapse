"""
Head Pose Estimator — v2 with auto-calibration
Uses MediaPipe FaceLandmarker 478 landmarks + OpenCV solvePnP.

Key fix: Auto-calibrates the first 5 frames as baseline.
This means whatever angle your laptop camera is at, looking straight
at the screen will always read as "center" (yaw≈0, pitch≈0).
"""

import math
import numpy as np
import cv2
from typing import Dict, Any, List, Optional


# 3D model points of a generic human face (standard reference)
MODEL_POINTS_3D = np.array([
    (0.0, 0.0, 0.0),         # Nose tip
    (0.0, -330.0, -65.0),    # Chin
    (-225.0, 170.0, -135.0), # Left eye left corner
    (225.0, 170.0, -135.0),  # Right eye right corner
    (-150.0, -150.0, -125.0),# Left mouth corner
    (150.0, -150.0, -125.0), # Right mouth corner
], dtype=np.float64)

# MediaPipe landmark indices for 6 reference points
LANDMARK_INDICES = {
    "nose_tip": 1,
    "chin": 152,
    "left_eye_left": 33,
    "right_eye_right": 263,
    "left_mouth": 61,
    "right_mouth": 291,
}

# Thresholds (applied AFTER baseline subtraction)
YAW_THRESHOLD = 15.0        # degrees left/right from baseline
PITCH_THRESHOLD = 15.0       # degrees up/down from baseline
LOOKING_AWAY_THRESHOLD = 18.0 # strong look-away


class HeadPoseEstimator:
    def __init__(self) -> None:
        self.gaze_history: List[str] = []
        self.consecutive_away: int = 0
        self.last_yaw: float = 0.0
        self.last_pitch: float = 0.0
        self.last_roll: float = 0.0
        # Auto-calibration
        self._calibration_frames: List[Dict[str, float]] = []
        self._baseline_yaw: float = 0.0
        self._baseline_pitch: float = 0.0
        self._calibrated: bool = False
        self._frame_count: int = 0

    def _compute_raw_angles(
        self, landmarks: Any, frame_width: int, frame_height: int,
    ) -> Optional[Dict[str, float]]:
        """Compute raw pitch/yaw/roll from landmarks using solvePnP."""
        # Extract 6 2D image points from MediaPipe landmarks
        image_points = np.array([
            (landmarks[LANDMARK_INDICES["nose_tip"]].x * frame_width,
             landmarks[LANDMARK_INDICES["nose_tip"]].y * frame_height),
            (landmarks[LANDMARK_INDICES["chin"]].x * frame_width,
             landmarks[LANDMARK_INDICES["chin"]].y * frame_height),
            (landmarks[LANDMARK_INDICES["left_eye_left"]].x * frame_width,
             landmarks[LANDMARK_INDICES["left_eye_left"]].y * frame_height),
            (landmarks[LANDMARK_INDICES["right_eye_right"]].x * frame_width,
             landmarks[LANDMARK_INDICES["right_eye_right"]].y * frame_height),
            (landmarks[LANDMARK_INDICES["left_mouth"]].x * frame_width,
             landmarks[LANDMARK_INDICES["left_mouth"]].y * frame_height),
            (landmarks[LANDMARK_INDICES["right_mouth"]].x * frame_width,
             landmarks[LANDMARK_INDICES["right_mouth"]].y * frame_height),
        ], dtype=np.float64)

        # Camera matrix (pinhole approximation)
        focal_length = frame_width
        center = (frame_width / 2, frame_height / 2)
        camera_matrix = np.array([
            [focal_length, 0, center[0]],
            [0, focal_length, center[1]],
            [0, 0, 1],
        ], dtype=np.float64)

        dist_coeffs = np.zeros((4, 1))

        success, rotation_vec, translation_vec = cv2.solvePnP(
            MODEL_POINTS_3D,
            image_points,
            camera_matrix,
            dist_coeffs,
            flags=cv2.SOLVEPNP_ITERATIVE,
        )

        if not success:
            return None

        # Rodrigues → rotation matrix → euler angles
        rotation_mat, _ = cv2.Rodrigues(rotation_vec)
        sy = math.sqrt(rotation_mat[0, 0] ** 2 + rotation_mat[1, 0] ** 2)

        if sy > 1e-6:
            pitch = math.atan2(rotation_mat[2, 1], rotation_mat[2, 2])
            yaw = math.atan2(-rotation_mat[2, 0], sy)
            roll = math.atan2(rotation_mat[1, 0], rotation_mat[0, 0])
        else:
            pitch = math.atan2(-rotation_mat[1, 2], rotation_mat[1, 1])
            yaw = math.atan2(-rotation_mat[2, 0], sy)
            roll = 0.0

        return {
            "pitch": math.degrees(pitch),
            "yaw": math.degrees(yaw),
            "roll": math.degrees(roll),
        }

    def estimate(
        self, landmarks: Any, frame_width: int, frame_height: int,
    ) -> Dict[str, Any]:
        """Estimate head pose with auto-calibration."""
        try:
            self._frame_count += 1
            raw = self._compute_raw_angles(landmarks, frame_width, frame_height)
            if raw is None:
                return self._default_result()

            # --- Auto-calibration: first 3 frames establish baseline (nearly instant) ---
            if not self._calibrated:
                self._calibration_frames.append(raw)
                if len(self._calibration_frames) >= 3:
                    # Average all 3 frames
                    self._baseline_yaw = sum(f["yaw"] for f in self._calibration_frames) / len(self._calibration_frames)
                    self._baseline_pitch = sum(f["pitch"] for f in self._calibration_frames) / len(self._calibration_frames)
                    self._calibrated = True
                    print(f"[HeadPose] Calibrated — baseline yaw={self._baseline_yaw:.1f}°, pitch={self._baseline_pitch:.1f}°")
                # During calibration, assume center
                return self._default_result()

            # --- Subtract baseline to normalize ---
            yaw = raw["yaw"] - self._baseline_yaw
            pitch = raw["pitch"] - self._baseline_pitch
            roll = raw["roll"]

            # EMA smoothing (lower = smoother, less jitter)
            alpha = 0.3
            self.last_yaw = alpha * yaw + (1 - alpha) * self.last_yaw
            self.last_pitch = alpha * pitch + (1 - alpha) * self.last_pitch
            self.last_roll = alpha * roll + (1 - alpha) * self.last_roll

            yaw = self.last_yaw
            pitch = self.last_pitch
            roll = self.last_roll

            # Determine gaze direction (relative to baseline)
            gaze = "center"
            if yaw < -YAW_THRESHOLD:
                gaze = "looking_right"
            elif yaw > YAW_THRESHOLD:
                gaze = "looking_left"
            elif pitch < -PITCH_THRESHOLD:
                gaze = "looking_up"
            elif pitch > PITCH_THRESHOLD:
                gaze = "looking_down"

            # Track consecutive "looking away"
            is_away = abs(yaw) > LOOKING_AWAY_THRESHOLD or abs(pitch) > LOOKING_AWAY_THRESHOLD
            if is_away:
                self.consecutive_away += 1
            else:
                self.consecutive_away = 0

            self.gaze_history.append(gaze)
            if len(self.gaze_history) > 30:
                self.gaze_history = self.gaze_history[-30:]

            return {
                "yaw": round(yaw, 1),
                "pitch": round(pitch, 1),
                "roll": round(roll, 1),
                "gaze_direction": gaze,
                "is_looking_away": is_away,
                "away_duration": self.consecutive_away,
            }

        except Exception as e:
            print(f"Head pose estimation error: {e}")
            return self._default_result()

    def _default_result(self) -> Dict[str, Any]:
        return {
            "yaw": 0.0,
            "pitch": 0.0,
            "roll": 0.0,
            "gaze_direction": "center",
            "is_looking_away": False,
            "away_duration": 0,
        }

    def reset(self) -> None:
        self.gaze_history = []
        self.consecutive_away = 0
        self.last_yaw = 0.0
        self.last_pitch = 0.0
        self.last_roll = 0.0
        self._calibration_frames = []
        self._baseline_yaw = 0.0
        self._baseline_pitch = 0.0
        self._calibrated = False
        self._frame_count = 0
