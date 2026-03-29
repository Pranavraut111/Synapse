"""
Hindsight Memory System
Stores cognitive events and generates pattern-based insights over time.
"""

import json
import os
import time
from datetime import datetime
from collections import Counter


MEMORY_DIR = os.path.join(os.path.dirname(__file__), "memory_store")


class HindsightMemory:
    def __init__(self, user_id: str = "default"):
        self.user_id = user_id
        self.memory_file = os.path.join(MEMORY_DIR, f"{user_id}_memory.json")
        self.session_events = []
        self.session_start = time.time()
        os.makedirs(MEMORY_DIR, exist_ok=True)

    def store_event(self, event: dict):
        """Store a cognitive event with timestamp."""
        entry = {
            "timestamp": datetime.now().isoformat(),
            "epoch": time.time(),
            "state": event.get("state", "unknown"),
            "emotion": event.get("emotion", "neutral"),
            "blink_rate": event.get("blink_rate", 0),
            "focus_score": event.get("focus_score", 0),
            "confusion_score": event.get("confusion_score", 0),
            "fatigue_score": event.get("fatigue_score", 0),
        }
        self.session_events.append(entry)

        # Persist to disk every 10 events
        if len(self.session_events) % 10 == 0:
            self._persist()

    def _persist(self):
        """Save events to JSON file."""
        existing = self._load_all()
        existing.extend(self.session_events[-10:])

        with open(self.memory_file, "w") as f:
            json.dump(existing, f, indent=2)

    def _load_all(self) -> list:
        """Load all historical events."""
        if not os.path.exists(self.memory_file):
            return []
        try:
            with open(self.memory_file, "r") as f:
                return json.load(f)
        except (json.JSONDecodeError, IOError):
            return []

    def get_session_history(self) -> list:
        """Return current session events."""
        return self.session_events

    def get_session_timeline(self) -> list:
        """Return a simplified timeline for the dashboard."""
        timeline = []
        for event in self.session_events:
            timeline.append({
                "time": event["timestamp"],
                "state": event["state"],
                "focus": event["focus_score"],
                "confusion": event["confusion_score"],
                "fatigue": event["fatigue_score"],
            })
        return timeline

    def get_insights(self) -> dict:
        """Generate pattern-based insights from memory."""
        all_events = self._load_all() + self.session_events

        if len(all_events) < 5:
            return {
                "patterns": [],
                "summary": "Not enough data yet. Keep the session running to generate insights.",
                "session_duration_minutes": round((time.time() - self.session_start) / 60, 1),
                "total_events": len(all_events),
            }

        # Analyze state distribution
        states = [e["state"] for e in all_events]
        state_counts = Counter(states)
        total = len(states)

        # Find dominant state
        dominant = state_counts.most_common(1)[0]

        # Calculate average scores
        avg_focus = sum(e.get("focus_score", 0) for e in all_events) / total
        avg_confusion = sum(e.get("confusion_score", 0) for e in all_events) / total
        avg_fatigue = sum(e.get("fatigue_score", 0) for e in all_events) / total

        # Detect patterns
        patterns = []

        # Pattern: Fatigue trend
        recent = all_events[-10:]
        recent_fatigue = sum(1 for e in recent if e["state"] == "fatigue")
        if recent_fatigue >= 4:
            session_min = round((time.time() - self.session_start) / 60, 1)
            patterns.append(
                f"Fatigue detected frequently in recent readings. You've been working for {session_min} minutes. Consider a break."
            )

        # Pattern: Confusion spikes
        recent_confusion = sum(1 for e in recent if e["state"] == "confusion")
        if recent_confusion >= 3:
            patterns.append(
                "Multiple confusion episodes detected. You may benefit from reviewing documentation or asking for help."
            )

        # Pattern: Strong focus
        recent_focus = sum(1 for e in recent if e["state"] == "focus")
        if recent_focus >= 7:
            patterns.append(
                "You're in a strong focus zone! Minimize distractions to maintain this flow state."
            )

        # Pattern: Average blink rate
        avg_blink = sum(e.get("blink_rate", 0) for e in all_events) / total
        if avg_blink > 22:
            patterns.append(
                f"Your average blink rate is {avg_blink:.0f}/min, which is higher than normal. This could indicate eye strain or fatigue."
            )

        return {
            "patterns": patterns,
            "summary": f"Dominant state: {dominant[0]} ({round(dominant[1]/total*100)}% of session). Avg focus: {avg_focus:.0f}%, Avg fatigue: {avg_fatigue:.0f}%.",
            "session_duration_minutes": round((time.time() - self.session_start) / 60, 1),
            "total_events": len(all_events),
            "state_distribution": {k: round(v / total * 100, 1) for k, v in state_counts.items()},
            "averages": {
                "focus": round(avg_focus, 1),
                "confusion": round(avg_confusion, 1),
                "fatigue": round(avg_fatigue, 1),
                "blink_rate": round(avg_blink, 1),
            },
        }

    def reset_session(self):
        """Reset current session data."""
        # Persist any remaining events before reset
        if self.session_events:
            self._persist()
        self.session_events = []
        self.session_start = time.time()
