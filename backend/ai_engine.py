"""
AI Recommendation Engine — v3
Uses Groq API (fast, reliable) for personalized cognitive recommendations.
Falls back to built-in recommendations when API unavailable.
"""

import os
import random
import json
from typing import Optional, Dict, Any, List

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

GROQ_API_KEY: Optional[str] = os.getenv("GROQ_API_KEY")


class AIEngine:
    def __init__(self) -> None:
        self.client: Any = None
        self._call_count: int = 0
        self._cached_recommendation: str = ""
        self._initialize()

    def _initialize(self) -> None:
        """Initialize Groq client."""
        if not GROQ_API_KEY:
            print("  No Groq API key set. Using fallback recommendations.")
            return

        try:
            from groq import Groq
            self.client = Groq(api_key=GROQ_API_KEY)
            print("✓ Groq AI engine initialized")
        except ImportError:
            # Try installing groq
            try:
                import subprocess
                subprocess.check_call(["pip", "install", "groq"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                from groq import Groq
                self.client = Groq(api_key=GROQ_API_KEY)
                print("✓ Groq AI engine initialized (auto-installed)")
            except Exception as e:
                print(f"  Groq init failed: {e}. Using fallback.")
        except Exception as e:
            print(f"  Groq init failed: {e}. Using fallback.")

    def generate_recommendation(
        self,
        cognitive_state: str,
        emotion: str,
        blink_rate: float,
        focus_score: float,
        confusion_score: float,
        fatigue_score: float,
        insights: Optional[Dict[str, Any]] = None,
    ) -> str:
        """Generate AI recommendation. Calls Groq every 8th request to be efficient."""
        self._call_count += 1

        # Only call API every 8th analysis to be efficient
        if self.client is None or self._call_count % 8 != 0:
            if self._cached_recommendation:
                return self._cached_recommendation
            return self._fallback_recommendation(cognitive_state, emotion, fatigue_score)

        try:
            prompt = self._build_prompt(
                cognitive_state, emotion, blink_rate,
                focus_score, confusion_score, fatigue_score, insights
            )
            response = self.client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=150,
                temperature=0.7,
            )
            result = response.choices[0].message.content.strip()
            self._cached_recommendation = result
            return result
        except Exception as e:
            print(f"Groq error: {e}")
            return self._fallback_recommendation(cognitive_state, emotion, fatigue_score)

    def _build_prompt(
        self, state: str, emotion: str, blink_rate: float,
        focus: float, confusion: float, fatigue: float,
        insights: Optional[Dict[str, Any]],
    ) -> str:
        prompt = f"""You are Synapse, a cognitive wellness AI assistant. Based on current signals, provide a brief, actionable recommendation (2-3 sentences max).

State: {state} | Emotion: {emotion} | Blinks/min: {blink_rate:.0f}
Focus: {focus:.0f}% | Confusion: {confusion:.0f}% | Fatigue: {fatigue:.0f}%
"""
        if insights and insights.get("patterns"):
            patterns = insights["patterns"][:2]
            prompt += "\nPatterns: " + "; ".join(patterns)

        prompt += "\n\nBe concise, warm, and specific. Suggest one concrete action. No emojis."
        return prompt

    def _fallback_recommendation(self, state: str, emotion: str, fatigue_score: float) -> str:
        """Built-in recommendations without API."""
        recs: Dict[str, List[str]] = {
            "focus": [
                "You're in a great flow state. Consider a short break in 10 minutes to maintain peak performance.",
                "Strong focus detected. Stay hydrated and remember the 20-20-20 rule for eye health.",
                "Excellent concentration. Use this momentum on your most important task.",
            ],
            "confusion": [
                "You seem to be working through something complex. Try breaking the problem into smaller steps.",
                "Confusion signals detected. Consider reviewing documentation or asking a colleague for a fresh perspective.",
                "You appear to be puzzling over something. Try explaining it out loud to clarify your thinking.",
            ],
            "fatigue": [
                "Signs of fatigue detected. A 5-minute break with stretching will significantly improve your next work session.",
                "Your signals suggest tiredness. Step away from the screen, hydrate, and take a few deep breaths.",
                "Fatigue building up. Consider switching to a lighter task or taking a proper break.",
            ],
            "distraction": [
                "Your attention seems divided. Try closing unnecessary tabs and focusing on one task for 10 minutes.",
                "Distraction signals detected. Set a small, achievable goal to regain momentum.",
                "Focus seems scattered. Take a deep breath, identify your top priority, and commit to it for 5 minutes.",
            ],
        }
        options = recs.get(state, recs["focus"])
        return random.choice(options)
