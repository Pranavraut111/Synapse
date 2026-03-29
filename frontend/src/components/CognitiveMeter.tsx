"use client";

import React from "react";

interface CognitiveMeterProps {
  focusScore: number;
  confusionScore: number;
  fatigueScore: number;
  distractionScore: number;
  currentState: string;
}

const stateConfig: Record<string, { label: string; stateClass: string }> = {
  focus: { label: "Focused", stateClass: "focus" },
  confusion: { label: "Confused", stateClass: "confusion" },
  fatigue: { label: "Fatigued", stateClass: "fatigue" },
  distracted: { label: "Distracted", stateClass: "distraction" },
  distraction: { label: "Distracted", stateClass: "distraction" },
};

export default function CognitiveMeter({
  focusScore,
  confusionScore,
  fatigueScore,
  distractionScore,
  currentState,
}: CognitiveMeterProps) {
  const meters = [
    { label: "Focus", score: focusScore, fillClass: "focus", color: "var(--c-green)" },
    { label: "Confusion", score: confusionScore, fillClass: "confusion", color: "var(--c-amber)" },
    { label: "Fatigue", score: fatigueScore, fillClass: "fatigue", color: "var(--c-red)" },
    { label: "Distraction", score: distractionScore, fillClass: "distraction", color: "var(--c-violet)" },
  ];

  const info = stateConfig[currentState] || stateConfig["focus"];

  return (
    <div>
      {/* State badge */}
      <div className="flex items-center justify-between" style={{ marginBottom: 18 }}>
        <span style={{ fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--c-muted2)", fontWeight: 400 }}>
          Current State
        </span>
        <div className={`state-badge ${info.stateClass}`}>
          <div className={`state-indicator ${info.stateClass} animate-pulse-dot`} style={{ width: 5, height: 5 }} />
          <span>{info.label}</span>
        </div>
      </div>

      {/* Signal bars — SY style */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {meters.map((m) => (
          <div key={m.label}>
            <div className="flex items-center justify-between" style={{ marginBottom: 7 }}>
              <span style={{ fontSize: 12, color: "var(--c-muted)", letterSpacing: "0.04em" }}>
                {m.label}
              </span>
              <span style={{
                fontSize: 12,
                color: "var(--c-text)",
                fontWeight: 500,
                fontFamily: "'Space Grotesk', sans-serif",
              }}>
                {m.score.toFixed(0)}%
              </span>
            </div>
            <div className="signal-bar-bg">
              <div
                className={`signal-bar-fill ${m.fillClass}`}
                style={{ width: `${Math.min(100, m.score)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
