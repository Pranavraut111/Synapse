"use client";

import React, { useState, useCallback } from "react";
import dynamic from "next/dynamic";

const WebcamCapture = dynamic(() => import("@/components/WebcamCapture"), { ssr: false });

interface AnalysisResult {
  emotion: string;
  emotion_scores: Record<string, number>;
  cognitive_state: string;
  focus_score: number;
  confusion_score: number;
  fatigue_score: number;
  distraction_score: number;
  confidence: number;
  blink_rate: number;
  blink_count: number;
  recommendation: string;
  face_detected: boolean;
  timestamp: string;
  num_faces: number;
  activity_score: number;
  is_idle: boolean;
}

const stateColors: Record<string, string> = {
  focus: "var(--accent-focus)",
  confusion: "var(--accent-confusion)",
  fatigue: "var(--accent-fatigue)",
  distracted: "var(--accent-distraction)",
};

const stateLabels: Record<string, string> = {
  focus: "Focused",
  confusion: "Confused",
  fatigue: "Fatigued",
  distracted: "Distracted",
};

export default function CompanionPage() {
  const [isActive, setIsActive] = useState(true);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleAnalysis = useCallback((data: AnalysisResult) => {
    setResult(data);
  }, []);

  const currentState = result?.cognitive_state || "focus";

  return (
    <div className="min-h-screen flex flex-col items-center p-4" style={{ background: "var(--bg-primary)" }}>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-6 h-6 rounded-md bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
          <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z" />
          </svg>
        </div>
        <h1 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>Synapse Companion</h1>
        <button
          onClick={() => setIsActive(!isActive)}
          className={`ml-3 text-xs px-3 py-1 rounded-full ${
            isActive
              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
              : "bg-red-500/15 text-red-400 border border-red-500/25"
          }`}
        >
          {isActive ? "Active" : "Paused"}
        </button>
      </div>

      <div className="w-full max-w-sm">
        <WebcamCapture onAnalysis={handleAnalysis} isActive={isActive} compact />
      </div>

      {result && (
        <div className="w-full max-w-sm mt-4 space-y-3">
          <div className="glass-card p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`state-indicator ${currentState}`} style={{ width: 12, height: 12 }} />
              <div>
                <div className="text-sm font-bold" style={{ color: stateColors[currentState] }}>
                  {stateLabels[currentState] || "Focused"}
                </div>
                <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {result.emotion} · {result.blink_rate.toFixed(0)} bpm
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold tabular-nums" style={{ color: stateColors[currentState] }}>
                {result.focus_score.toFixed(0)}%
              </div>
              <div className="text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>Focus</div>
            </div>
          </div>

          <div className="glass-card p-3 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {result.recommendation}
          </div>
        </div>
      )}
    </div>
  );
}
