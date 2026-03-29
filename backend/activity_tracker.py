"""
Activity Tracker Module
Processes mouse, keyboard, scroll, and browser activity signals from the frontend.
Calculates real-time activity scores and detects idle/burst patterns.
"""

import time
from typing import Dict, Any, Optional, List
from collections import deque
from dataclasses import dataclass, field


@dataclass
class ActivitySnapshot:
    timestamp: float
    mouse_events: int = 0
    key_events: int = 0
    scroll_events: int = 0
    click_events: int = 0
    is_tab_active: bool = True
    idle_seconds: float = 0.0


class ActivityTracker:
    def __init__(self) -> None:
        self.history: deque = deque(maxlen=120)  # ~2 min at 1/sec
        self.start_time: float = time.time()
        self._baseline_activity: Optional[float] = None
        self._calibration_samples: List[float] = []

    def process(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Process activity data from the frontend.

        Args:
            data: {
                mouse_events: int,
                key_events: int,
                scroll_events: int,
                click_events: int,
                is_tab_active: bool,
                idle_seconds: float
            }

        Returns:
            dict with activity_score (0-100), is_idle, is_burst, tab_active
        """
        snapshot = ActivitySnapshot(
            timestamp=time.time(),
            mouse_events=data.get("mouse_events", 0),
            key_events=data.get("key_events", 0),
            scroll_events=data.get("scroll_events", 0),
            click_events=data.get("click_events", 0),
            is_tab_active=data.get("is_tab_active", True),
            idle_seconds=data.get("idle_seconds", 0.0),
        )
        self.history.append(snapshot)

        # Calculate activity score
        activity_score = self._calculate_score(snapshot)

        # Calibrate baseline (first 30 seconds)
        elapsed = time.time() - self.start_time
        if elapsed < 30.0:
            self._calibration_samples.append(activity_score)
        elif self._baseline_activity is None and self._calibration_samples:
            self._baseline_activity = sum(self._calibration_samples) / len(self._calibration_samples)

        # Detect patterns
        is_idle = snapshot.idle_seconds > 5.0 or activity_score < 10.0
        is_burst = activity_score > 80.0

        # If tab is hidden, activity is effectively zero
        if not snapshot.is_tab_active:
            activity_score = max(0.0, activity_score * 0.2)

        return {
            "activity_score": min(100.0, activity_score),
            "is_idle": is_idle,
            "is_burst": is_burst,
            "tab_active": snapshot.is_tab_active,
            "idle_seconds": snapshot.idle_seconds,
            "baseline": self._baseline_activity,
            "events_total": snapshot.mouse_events + snapshot.key_events + snapshot.scroll_events + snapshot.click_events,
        }

    def _calculate_score(self, snapshot: ActivitySnapshot) -> float:
        """
        Calculate activity score from event counts.
        Weights: keyboard > clicks > mouse > scroll
        """
        # Weight events by significance
        weighted = (
            snapshot.key_events * 3.0 +    # Typing is strong engagement
            snapshot.click_events * 2.5 +   # Clicks are intentional
            snapshot.mouse_events * 1.0 +   # Mouse = some engagement
            snapshot.scroll_events * 0.8    # Scroll = passive reading
        )

        # Normalize to 0-100 (expect ~5-30 weighted events per second)
        # Use sigmoid-like mapping for natural feel
        score = min(100.0, (weighted / 15.0) * 100.0)

        # Penalize idle time
        if snapshot.idle_seconds > 3.0:
            decay = max(0.1, 1.0 - (snapshot.idle_seconds - 3.0) / 20.0)
            score *= decay

        return max(0.0, score)

    def get_recent_average(self, seconds: int = 10) -> float:
        """Get average activity score over recent period."""
        if not self.history:
            return 50.0

        cutoff = time.time() - seconds
        recent = [s for s in self.history if s.timestamp > cutoff]
        if not recent:
            return 50.0

        scores = [self._calculate_score(s) for s in recent]
        return sum(scores) / len(scores)

    def get_stats(self) -> Dict[str, Any]:
        """Get activity statistics for the session."""
        if not self.history:
            return {
                "avg_score": 0.0,
                "total_keystrokes": 0,
                "total_clicks": 0,
                "total_mouse_events": 0,
                "idle_percentage": 0.0,
                "session_seconds": 0.0,
            }

        total_keys = sum(s.key_events for s in self.history)
        total_clicks = sum(s.click_events for s in self.history)
        total_mouse = sum(s.mouse_events for s in self.history)
        idle_count = sum(1 for s in self.history if s.idle_seconds > 5.0)

        return {
            "avg_score": self.get_recent_average(60),
            "total_keystrokes": total_keys,
            "total_clicks": total_clicks,
            "total_mouse_events": total_mouse,
            "idle_percentage": round((idle_count / len(self.history)) * 100, 1) if self.history else 0.0,
            "session_seconds": time.time() - self.start_time,
        }

    def reset(self) -> None:
        """Reset tracker state."""
        self.history.clear()
        self.start_time = time.time()
        self._baseline_activity = None
        self._calibration_samples = []
