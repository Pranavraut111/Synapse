# Synapse — Understanding You Without Asking

<p align="center">
  <strong>A real-time AI-powered cognitive monitoring system that passively infers your mental state by observing behavioral and facial signals — without requiring any explicit input.</strong>
</p>

---

## 🧠 What is Synapse?

Synapse is a **cognitive awareness layer** that continuously monitors a user's facial expressions, eye blink patterns, and computer activity (mouse, keyboard, tab switching) to infer their cognitive state — whether they're **focused**, **confused**, **fatigued**, or **distracted**.

The system:
- Analyzes **7 facial emotions** in real-time using ML models
- Tracks **eye blink rate** via MediaPipe's facial landmarks
- Monitors **mouse movements, keystrokes, clicks, and scroll events**
- Detects **browser tab switching** to identify attention shifts
- Fuses all these signals using **weighted signal fusion** to determine cognitive state
- Generates **AI-powered recommendations** using Groq (LLaMA 3.1)
- Provides a **distraction alert** (5→1 countdown) when sustained distraction is detected
- Includes a **built-in code editor** (CodePen-style) so the user can work while being monitored

---

## 🔬 The Problem We're Solving

Current digital systems have **zero awareness** of the user's mental state.

| Scenario | Problem |
|----------|---------|
| A developer struggling with a bug | The IDE doesn't know they're frustrated |
| A student confused by a concept | The learning platform doesn't adapt |
| A worker becoming fatigued | The system doesn't suggest a break |

**Synapse builds a cognitive awareness layer** that continuously monitors signals and provides actionable insights, creating an environment that adapts to the user's mental condition.

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Frontend (Next.js)                │
│                                                     │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────┐ │
│  │   Webcam     │  │  Code Editor │  │  Activity   │ │
│  │   Capture    │  │  (HTML/CSS/  │  │  Monitor    │ │
│  │   (PiP)      │  │   JS + Live  │  │ (Mouse/Key/ │ │
│  │              │  │   Preview)   │  │  Scroll/Tab)│ │
│  └──────┬───────┘  └──────┬───────┘  └──────┬──────┘ │
│         │                 │                 │        │
│         │    Every 1s: POST /analyze        │        │
│         └──────────────┬────────────────────┘        │
│                        ▼                             │
│  ┌────────────────────────────────────────────────┐  │
│  │    Dashboard: Cognitive Meters, Timeline,       │  │
│  │    Emotion Radar, AI Recommendations,           │  │
│  │    Session Log, Distraction Alert (5→1)         │  │
│  └────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────┘
                             │ HTTP API
                             ▼
┌─────────────────────────────────────────────────────┐
│                   Backend (FastAPI)                  │
│                                                     │
│  ┌──────────────┐  ┌──────────────┐                 │
│  │  Emotion      │  │  Blink       │                 │
│  │  Detector     │  │  Detector    │                 │
│  │  (FER)        │  │  (MediaPipe) │                 │
│  └──────┬────────┘  └──────┬───────┘                 │
│         │                  │                         │
│         ▼                  ▼                         │
│  ┌──────────────────────────────────┐               │
│  │    Cognitive Engine              │               │
│  │    (Weighted Signal Fusion)      │               │
│  │    Emotion 30% + Activity 30%   │               │
│  │    + Blinks 20% + Browser 20%   │               │
│  └──────────────┬───────────────────┘               │
│                 │                                    │
│                 ▼                                    │
│  ┌──────────────┐  ┌──────────────┐                 │
│  │  AI Engine    │  │  Memory      │                 │
│  │  (Groq/       │  │  (Hindsight) │                 │
│  │   LLaMA 3.1)  │  │              │                 │
│  └──────────────┘  └──────────────┘                 │
└─────────────────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 15 + React 18 + TypeScript | Dashboard, code editor, webcam capture |
| **Styling** | CSS Variables + Custom Design System | Dark/light theme, glassmorphism, responsive |
| **Charts** | Recharts | Cognitive timeline, emotion radar |
| **Webcam** | react-webcam | Browser camera access |
| **Backend** | FastAPI (Python) | REST API server |
| **Emotion Detection** | FER (Facial Expression Recognition) | 7-class emotion classification (happy, sad, angry, surprise, neutral, fear, disgust) |
| **Blink Detection** | MediaPipe FaceLandmarker | Eye blink counting via facial landmark blendshapes |
| **Cognitive Inference** | Custom Weighted Signal Fusion | Multi-signal cognitive state determination |
| **AI Recommendations** | Groq API (LLaMA 3.1 8B Instant) | Natural language cognitive recommendations |
| **Memory** | Hindsight Memory Store | Session event storage and pattern analysis |
| **Image Processing** | OpenCV, Pillow, NumPy | Frame preprocessing, CLAHE enhancement |

---

## 📁 Project Structure

```
synapse/
├── backend/
│   ├── main.py                 # FastAPI server — core API endpoints
│   ├── emotion_detector.py     # FER-based emotion classification
│   ├── blink_detector.py       # MediaPipe blendshape blink counter
│   ├── cognitive_engine.py     # Weighted signal fusion engine
│   ├── ai_engine.py            # Groq AI recommendation generator
│   ├── activity_tracker.py     # Mouse/keyboard/scroll activity scoring
│   ├── memory.py               # Hindsight session memory
│   ├── face_landmarker.task    # MediaPipe model weights
│   └── .env                    # API keys (GROQ_API_KEY, etc.)
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx        # Main workspace page (editor + monitoring)
│   │   │   └── globals.css     # Design system (CSS variables, themes)
│   │   ├── components/
│   │   │   ├── WebcamCapture.tsx      # Camera capture + API integration
│   │   │   ├── CodeWorkspace.tsx      # CodePen-style HTML/CSS/JS editor
│   │   │   ├── CognitiveMeter.tsx     # Focus/Confusion/Fatigue/Distraction bars
│   │   │   ├── DistractionAlert.tsx   # 5→1 countdown refocus overlay
│   │   │   ├── TimelineChart.tsx      # Real-time cognitive state timeline
│   │   │   ├── EmotionRadar.tsx       # Spider chart of emotion distribution
│   │   │   ├── InsightsPanel.tsx      # AI recommendations + session insights
│   │   │   ├── ActivityMonitor.tsx    # Invisible global event listener
│   │   │   ├── ThemeToggle.tsx        # Dark/light mode switcher
│   │   │   └── CompanionWindow.tsx    # Floating companion window
│   │   └── ...
│   └── package.json
└── README.md
```

---

## 🔍 How Each Module Works

### 1. Emotion Detection (`emotion_detector.py`)

**Technology**: FER (Facial Expression Recognition) library with OpenCV Haar cascade

**How it works**:
1. Receives a webcam frame (base64-encoded JPEG)
2. Applies **CLAHE contrast enhancement** on the LAB colorspace for better face visibility
3. Applies **Gaussian blur** to reduce noise
4. Runs FER's `detect_emotions()` which returns confidence scores for 7 emotions
5. If CLAHE-enhanced frame fails, falls back to the raw frame
6. For multiple faces, selects the **largest face** (closest to camera)
7. Applies **Exponential Moving Average (EMA)** smoothing (α=0.45) for stable, jitter-free output

**Output**: `{ dominant_emotion: "happy", scores: {happy: 0.72, neutral: 0.15, ...}, face_detected: true }`

---

### 2. Blink Detection (`blink_detector.py`)

**Technology**: MediaPipe FaceLandmarker with enabled blendshapes

**How it works**:
1. Converts BGR frame to RGB and wraps it as a MediaPipe Image
2. Runs FaceLandmarker to get 478 facial landmarks + blendshapes
3. **Primary method**: Checks `eyeBlinkLeft` and `eyeBlinkRight` blendshape scores — if either > 0.15, a blink is detected
4. **Secondary method**: Calculates **Eye Aspect Ratio (EAR)** using 4 vertical + 2 horizontal landmark points per eye. If EAR < 0.21 or drops 18% from baseline → blink detected
5. Uses **time-based deduplication** (300ms minimum gap) to avoid double-counting
6. Calculates **blinks per minute** from total count and session elapsed time

**Why this matters**: Normal blink rate is 15-20/min. Very low rates may indicate drowsiness or intense staring. Very high rates (>25/min) indicate fatigue. These signals feed into the cognitive engine.

---

### 3. Cognitive Engine (`cognitive_engine.py`)

**Technology**: Custom adaptive weighted signal fusion with EMA temporal smoothing

**How it works**:
This is the core intelligence — it takes ALL signals and determines what cognitive state the user is in.

**Input signals and weights**:
| Signal | Weight | What it measures |
|--------|--------|-----------------|
| Emotion | 30% | Facial expression valence |
| Activity | 30% | Mouse/keyboard engagement level |
| Blinks | 20% | Eye fatigue/attention patterns |
| Browser | 20% | Tab visibility (focus vs. away) |

**Emotion → Cognitive state mapping** (key insight):
- `neutral face + active engagement` → **Focus** (you're working and calm)
- `neutral face + idle/no activity` → **Distraction** (you're staring but not doing anything)
- `surprise + fear + anger` → **Confusion** (struggling with something)
- `sad + disgust + idle neutral` → **Fatigue** (low energy)
- `mixed weak signals + low activity` → **Distraction** (attention scattered)

**Activity signal logic**:
- Activity score > 60% → Focus (0.8)
- Activity score > 30% → Moderate focus (0.5)
- Activity score 10-30% → Low focus, rising distraction
- Activity score < 10% → Distraction (0.7), Fatigue (0.3)

**Temporal smoothing**: All scores pass through EMA (α=0.4) for stable transitions — prevents the state from flickering between values.

**Output**: `{ state: "focus", focus_score: 42.3, confusion_score: 8.1, fatigue_score: 22.5, distraction_score: 27.1 }`

---

### 4. Activity Tracking (`activity_tracker.py` + `ActivityMonitor.tsx`)

**Frontend** (`ActivityMonitor.tsx`):
- Invisible React component that attaches global event listeners
- Tracks: `mousemove` (throttled to 100ms), `keydown`, `scroll`, `click`
- Monitors `document.visibilityState` for tab switching
- Reports counts every 1 second to the parent component
- Calculates idle time from last activity timestamp

**Backend** (`activity_tracker.py`):
- Receives raw event counts from frontend
- Computes a normalized **activity score** (0-100):
  - Mouse movements: weight 0.3
  - Keystrokes: weight 0.35 (typing is a strong engagement signal)
  - Clicks: weight 0.2
  - Scrolls: weight 0.15
- Detects **idle state** when idle_seconds > 10
- EMA smoothing for stable scoring

---

### 5. AI Recommendation Engine (`ai_engine.py`)

**Technology**: Groq API with LLaMA 3.1 8B Instant model

**How it works**:
1. Receives current cognitive state, emotion, blink rate, and all scores
2. Calls Groq API every **8th analysis frame** (efficiency — avoids rate limits)
3. Sends a structured prompt with all current metrics
4. Receives a 2-3 sentence personalized recommendation
5. **Caches** the last recommendation for frames between API calls
6. If API is unavailable, uses **built-in fallback recommendations** categorized by state (focus, confusion, fatigue, distraction)

**Example prompt sent to LLaMA**:
```
State: fatigue | Emotion: sad | Blinks/min: 28
Focus: 22% | Confusion: 8% | Fatigue: 52%
Be concise, warm, and specific. Suggest one concrete action.
```

**Example response**: "Signs of fatigue detected. A 5-minute break with stretching will significantly improve your next work session."

---

### 6. Distraction Alert (`DistractionAlert.tsx`)

**How it works**:
1. Monitors the cognitive state on every analysis frame
2. Counts consecutive frames where state = "distracted" or "fatigue"
3. After **15 consecutive seconds**, triggers a full-screen overlay
4. Shows a **5→4→3→2→1 countdown** with color transitions:
   - 5-4: Red (#ff4757) — "You seem distracted"
   - 3-2: Yellow (#f5a623) — "Time to refocus"
   - 1: Green (#00d4aa) — "Let's go!"
5. Auto-dismisses after countdown, resetting the distraction streak
6. User can also click "I'm focused now" to dismiss early

---

### 7. Code Workspace (`CodeWorkspace.tsx`)

**How it works**:
- Three code editor panels: **HTML**, **CSS**, **JavaScript**
- Each panel is a styled `<textarea>` with monospace font
- Code changes render in a **sandboxed iframe** (live preview)
- Tracks **words per minute (WPM)** from keystroke frequency
- All keystrokes feed into `ActivityMonitor` for cognitive scoring
- Preview can be toggled on/off

---

### 8. Memory System (`memory.py`)

**Technology**: Hindsight Memory Store (JSON-based)

**How it works**:
- Stores every analysis event with timestamps
- Computes session statistics: dominant state distribution, average scores
- Identifies patterns: "Focus peaked after breaks", "Fatigue increased over last 10 minutes"
- Provides `get_insights()` API for the AI engine to use as context

---

## 🔄 Data Flow (One Analysis Cycle)

```
1. Webcam captures frame (every 1 second)
2. ActivityMonitor reports: mouse_events=12, key_events=8, clicks=2, idle=0s
3. Frame + activity data → POST /analyze

4. Backend processes:
   a. emotion_detector.detect(frame) → { emotion: "neutral", scores: {...} }
   b. blink_detector.detect(frame) → { blink_rate: 14.2, blink_count: 5 }
   c. activity_tracker.process(data) → { activity_score: 72, is_idle: false }
   d. cognitive_engine.infer(all signals) → { state: "focus", focus_score: 48.2, ... }
   e. memory.store_event(...)
   f. ai_engine.generate_recommendation(...) → "Great concentration! Consider..."

5. Response sent to frontend
6. Dashboard updates: meters, timeline, radar, recommendation
7. If state = "distracted" for 15s → DistractionAlert triggers
```

---

## ⚙️ Setup & Running

### Prerequisites
- Python 3.10+ with pip
- Node.js 18+ with npm
- A webcam

### Backend Setup
```bash
cd synapse/backend
python -m venv venv
source venv/bin/activate        # macOS/Linux
pip install -r requirements.txt

# Create .env file
echo "GROQ_API_KEY=your_groq_api_key_here" > .env

# Run
python main.py
# Server starts at http://localhost:8000
```

### Frontend Setup
```bash
cd synapse/frontend
npm install
npm run dev
# App starts at http://localhost:3000
```

### Open `http://localhost:3000` → Click "Start Monitoring" → Allow camera → Start coding!

---

## 🎯 Key Design Decisions

1. **FER over DeepFace**: DeepFace downloads large model weights (~500MB) that frequently corrupt. FER uses OpenCV's Haar cascade — lighter, faster, more reliable.

2. **Neutral ≠ Focus**: Most emotion detectors return "neutral" 80% of the time. We don't map neutral directly to focus — instead, **focus requires active engagement** (keyboard/mouse activity). Neutral face + idle = distraction.

3. **Activity weight = 30%**: Typing and mouse movements are the strongest signals for whether someone is actually working. Higher weight than emotion because webcam-based emotion detection has inherent noise.

4. **EMA smoothing everywhere**: Raw signal values are noisy. Every module (emotion, blinks, cognitive scores) uses Exponential Moving Average to prevent flickering state transitions.

5. **Groq over Gemini**: Gemini's free tier has strict rate limits (429 errors). Groq provides fast inference with generous limits via LLaMA 3.1.

6. **1fps capture rate**: Higher frame rates waste CPU without improving accuracy. At 1fps, we get enough temporal resolution while keeping the system lightweight.

---

## 📊 Cognitive State Definitions

| State | Description | Signals |
|-------|------------|---------|
| **Focus** | User is actively engaged and working | High activity + neutral/happy face + normal blinks + tab active |
| **Confusion** | User is struggling or uncertain | Surprise/fear/anger + moderate activity + slightly elevated blinks |
| **Fatigue** | User is tired or losing energy | Sad face + low activity + high blink rate (>25/min) + idle periods |
| **Distraction** | User's attention is elsewhere | Low activity + neutral face + tab switching + mixed weak signals |

---

## 🧪 ML Models Used

| Model | Task | Input | Output |
|-------|------|-------|--------|
| **FER (CNN)** | Emotion classification | BGR frame | 7-class probabilities |
| **MediaPipe FaceLandmarker** | Face detection + blink | RGB frame | 478 landmarks + blendshapes |
| **LLaMA 3.1 8B** | Recommendation generation | Cognitive metrics text | Natural language advice |

---

