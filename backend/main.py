"""
Synapse Backend — FastAPI Main Server v2
Real-time cognitive state monitoring API with activity tracking.
"""

import base64
import io
import time
import numpy as np
from PIL import Image
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, Any
from datetime import datetime

from emotion_detector import EmotionDetector
from blink_detector import BlinkDetector
from cognitive_engine import CognitiveEngine
from memory import HindsightMemory
from ai_engine import AIEngine
from activity_tracker import ActivityTracker
from head_pose_estimator import HeadPoseEstimator


# ── App Setup ──────────────────────────────────────────────
app = FastAPI(
    title="Synapse API",
    description="AI Cognitive Monitoring System — Understanding you without asking",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Initialize Modules ────────────────────────────────────
print("Initializing Synapse v2 modules...")

emotion_detector = EmotionDetector()
blink_detector = BlinkDetector()
cognitive_engine = CognitiveEngine()
memory = HindsightMemory()
ai_engine = AIEngine()
activity_tracker = ActivityTracker()
head_pose_estimator = HeadPoseEstimator()

print("All modules initialized. Synapse v2 is ready.")


# ── Request/Response Models ───────────────────────────────
class ActivityData(BaseModel):
    mouse_events: int = 0
    key_events: int = 0
    scroll_events: int = 0
    click_events: int = 0
    is_tab_active: bool = True
    idle_seconds: float = 0.0


class AnalyzeRequest(BaseModel):
    frame: str  # base64-encoded image
    activity_level: Optional[float] = 50.0
    activity_data: Optional[ActivityData] = None


class AnalyzeResponse(BaseModel):
    emotion: str
    emotion_scores: Dict[str, float]
    blink_rate: float
    blink_count: int
    cognitive_state: str
    focus_score: float
    confusion_score: float
    fatigue_score: float
    distraction_score: float
    confidence: float
    recommendation: str
    face_detected: bool
    timestamp: str
    num_faces: int
    activity_score: float
    is_idle: bool
    gaze_direction: str = "center"
    head_yaw: float = 0.0
    head_pitch: float = 0.0
    is_looking_away: bool = False


# ── Helper Functions ──────────────────────────────────────
def decode_frame(base64_str: str) -> np.ndarray:
    """Decode a base64 image string to a numpy array (BGR)."""
    if "," in base64_str:
        base64_str = base64_str.split(",")[1]

    img_bytes = base64.b64decode(base64_str)
    img = Image.open(io.BytesIO(img_bytes))
    img_array = np.array(img)

    # Convert RGB to BGR for OpenCV compatibility
    if len(img_array.shape) == 3 and img_array.shape[2] == 3:
        img_array = img_array[:, :, ::-1].copy()
    elif len(img_array.shape) == 3 and img_array.shape[2] == 4:
        img_array = img_array[:, :, :3][:, :, ::-1].copy()

    return img_array


# ── API Endpoints ─────────────────────────────────────────
@app.get("/")
async def root():
    return {
        "service": "Synapse API",
        "status": "running",
        "version": "2.0.0",
    }


@app.get("/health")
async def health():
    return {"status": "healthy", "uptime": time.time()}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_frame(request: AnalyzeRequest):
    """
    Analyze a webcam frame + activity signals for cognitive state.
    """
    try:
        # 1. Decode frame
        frame = decode_frame(request.frame)

        # 2. Detect emotions (DeepFace or FER)
        emotion_result = emotion_detector.detect(frame)

        # 3. Detect blinks (also returns MediaPipe landmarks)
        blink_result = blink_detector.detect(frame)

        # 4. Head pose estimation (reuse landmarks from blink detector)
        head_pose_result = head_pose_estimator._default_result()
        if blink_result.get("landmarks") is not None:
            head_pose_result = head_pose_estimator.estimate(
                landmarks=blink_result["landmarks"],
                frame_width=blink_result["frame_width"],
                frame_height=blink_result["frame_height"],
            )

        # 5. Process activity data
        activity_result: Dict[str, Any] = {"activity_score": 50.0, "is_idle": False, "tab_active": True}
        if request.activity_data:
            activity_result = activity_tracker.process(request.activity_data.model_dump())
        elif request.activity_level is not None:
            activity_result = {
                "activity_score": request.activity_level,
                "is_idle": request.activity_level < 10.0,
                "tab_active": True,
            }

        # 6. Infer cognitive state (weighted signal fusion with gaze)
        cognitive_result = cognitive_engine.infer(
            emotion=emotion_result["dominant_emotion"],
            emotion_scores=emotion_result["scores"],
            blink_rate=blink_result["blink_rate"],
            activity_score=activity_result.get("activity_score", 50.0),
            is_tab_active=activity_result.get("tab_active", True),
            is_idle=activity_result.get("is_idle", False),
            gaze_direction=head_pose_result.get("gaze_direction", "center"),
            is_looking_away=head_pose_result.get("is_looking_away", False),
            away_duration=head_pose_result.get("away_duration", 0),
        )

        # 6. Store event in Hindsight memory
        memory.store_event({
            "state": cognitive_result["state"],
            "emotion": emotion_result["dominant_emotion"],
            "blink_rate": blink_result["blink_rate"],
            "focus_score": cognitive_result["focus_score"],
            "confusion_score": cognitive_result["confusion_score"],
            "fatigue_score": cognitive_result["fatigue_score"],
            "activity_score": activity_result.get("activity_score", 50.0),
        })

        # 7. Generate AI recommendation
        insights = memory.get_insights()
        recommendation = ai_engine.generate_recommendation(
            cognitive_state=cognitive_result["state"],
            emotion=emotion_result["dominant_emotion"],
            blink_rate=blink_result["blink_rate"],
            focus_score=cognitive_result["focus_score"],
            confusion_score=cognitive_result["confusion_score"],
            fatigue_score=cognitive_result["fatigue_score"],
            insights=insights,
        )

        return AnalyzeResponse(
            emotion=emotion_result["dominant_emotion"],
            emotion_scores=emotion_result["scores"],
            blink_rate=blink_result["blink_rate"],
            blink_count=blink_result["blink_count"],
            cognitive_state=cognitive_result["state"],
            focus_score=cognitive_result["focus_score"],
            confusion_score=cognitive_result["confusion_score"],
            fatigue_score=cognitive_result["fatigue_score"],
            distraction_score=cognitive_result["distraction_score"],
            confidence=cognitive_result["confidence"],
            recommendation=recommendation,
            face_detected=emotion_result["face_detected"] and blink_result["face_detected"],
            timestamp=datetime.now().isoformat(),
            num_faces=emotion_result.get("num_faces", 1),
            activity_score=activity_result.get("activity_score", 50.0),
            is_idle=activity_result.get("is_idle", False),
            gaze_direction=head_pose_result.get("gaze_direction", "center"),
            head_yaw=head_pose_result.get("yaw", 0.0),
            head_pitch=head_pose_result.get("pitch", 0.0),
            is_looking_away=head_pose_result.get("is_looking_away", False),
        )

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Analysis error: {str(e)}")


@app.get("/history")
async def get_history():
    """Get session cognitive timeline."""
    return {
        "timeline": memory.get_session_timeline(),
        "cognitive_history": cognitive_engine.get_timeline(),
    }


@app.get("/insights")
async def get_insights():
    """Get Hindsight memory insights."""
    return memory.get_insights()


@app.get("/activity")
async def get_activity():
    """Get current activity stats."""
    return activity_tracker.get_stats()


@app.post("/reset")
async def reset_session():
    """Reset all session data."""
    blink_detector.reset()
    cognitive_engine.reset()
    memory.reset_session()
    activity_tracker.reset()
    return {"status": "reset", "message": "Session data cleared."}


# ── Run Server ────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
