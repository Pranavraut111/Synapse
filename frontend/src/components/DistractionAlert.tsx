"use client";

import React, { useState, useEffect, useRef } from "react";

interface DistractionAlertProps {
  cognitiveState: string;
  distractionScore?: number;
  isMonitoring: boolean;
  thresholdSeconds?: number;
}

export default function DistractionAlert({
  cognitiveState,
  distractionScore = 0,
  isMonitoring,
  thresholdSeconds = 25,
}: DistractionAlertProps) {
  const [showCountdown, setShowCountdown] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const countdownTimer = useRef<NodeJS.Timeout | null>(null);
  const consecutiveDistracted = useRef(0);

  useEffect(() => {
    if (!isMonitoring) {
      consecutiveDistracted.current = 0;
      setShowCountdown(false);
      return;
    }

    // Use BOTH state name AND percentage to detect distraction
    // Distraction if: state is "distraction"/"fatigue" OR distraction score > 40%
    const isDistracted =
      cognitiveState === "distraction" ||
      cognitiveState === "distracted" ||
      cognitiveState === "fatigue" ||
      distractionScore > 40;

    if (isDistracted) {
      consecutiveDistracted.current += 1;

      // After threshold seconds of distraction → trigger alert
      if (consecutiveDistracted.current >= thresholdSeconds && !showCountdown) {
        setShowCountdown(true);
        setCountdown(5);
      }
    } else {
      // Only reset if fully focused (distraction < 25%)
      if (distractionScore < 25) {
        consecutiveDistracted.current = 0;
      }
    }
  }, [cognitiveState, distractionScore, isMonitoring, thresholdSeconds, showCountdown]);

  // Countdown timer
  useEffect(() => {
    if (!showCountdown) return;

    countdownTimer.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setShowCountdown(false);
          consecutiveDistracted.current = 0;
          if (countdownTimer.current) clearInterval(countdownTimer.current);
          return 5;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (countdownTimer.current) clearInterval(countdownTimer.current);
    };
  }, [showCountdown]);

  if (!showCountdown) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{
        background: "rgba(0, 0, 0, 0.85)",
        backdropFilter: "blur(8px)",
      }}
    >
      <div className="text-center animate-fade-in-up">
        {/* Pulsing countdown */}
        <div
          className="text-[120px] font-black tabular-nums leading-none mb-6"
          style={{
            color: countdown > 3 ? "#ff4757" : countdown > 1 ? "#f5a623" : "#00d4aa",
            textShadow: `0 0 60px ${
              countdown > 3 ? "rgba(255,71,87,0.5)" : countdown > 1 ? "rgba(245,166,35,0.5)" : "rgba(0,212,170,0.5)"
            }`,
            animation: "pulse 1s ease-in-out infinite",
          }}
        >
          {countdown}
        </div>

        {/* Message */}
        <h2
          className="text-2xl font-bold mb-3"
          style={{ color: "#fff" }}
        >
          {countdown > 3
            ? "⚠️ You seem distracted"
            : countdown > 1
            ? "Time to refocus"
            : "Let's go!"}
        </h2>
        <p className="text-sm" style={{ color: "rgba(255,255,255,0.5)" }}>
          {countdown > 3
            ? "Take a deep breath and bring your attention back"
            : "You've got this — focus on your task"}
        </p>

        {/* Dismiss button */}
        <button
          onClick={() => {
            setShowCountdown(false);
            consecutiveDistracted.current = 0;
          }}
          className="mt-8 px-6 py-2 text-sm font-medium rounded-full transition-all"
          style={{
            background: "rgba(255,255,255,0.1)",
            color: "rgba(255,255,255,0.7)",
            border: "1px solid rgba(255,255,255,0.15)",
          }}
        >
          I&apos;m focused now
        </button>
      </div>
    </div>
  );
}
