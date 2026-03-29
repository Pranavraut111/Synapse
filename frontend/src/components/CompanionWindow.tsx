"use client";

import React, { useState, useRef } from "react";
import dynamic from "next/dynamic";

const WebcamCapture = dynamic(() => import("@/components/WebcamCapture"), { ssr: false });

interface ActivityData {
  mouse_events: number;
  key_events: number;
  scroll_events: number;
  click_events: number;
  is_tab_active: boolean;
  idle_seconds: number;
}

interface CompanionWindowProps {
  isActive: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onAnalysis: (result: any) => void;
  latestState: string;
  latestFocusScore: number;
  activityData?: ActivityData | null;
}

export default function CompanionWindow({
  isActive,
  onAnalysis,
  latestState,
  latestFocusScore,
  activityData = null,
}: CompanionWindowProps) {
  const [position, setPosition] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const offsetRef = useRef({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    offsetRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - offsetRef.current.x,
      y: e.clientY - offsetRef.current.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const stateColors: Record<string, string> = {
    focus: "var(--accent-focus)",
    confusion: "var(--accent-confusion)",
    fatigue: "var(--accent-fatigue)",
    distracted: "var(--accent-distraction)",
  };

  return (
    <div
      className="fixed z-50 glass-card overflow-hidden"
      style={{
        left: position.x,
        top: position.y,
        width: 280,
        boxShadow: "var(--shadow-lg)",
      }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Drag handle */}
      <div
        className="flex items-center justify-between px-3 py-2 cursor-move select-none"
        style={{ background: "var(--bg-elevated)", borderBottom: "1px solid var(--border-primary)" }}
        onMouseDown={handleMouseDown}
      >
        <span className="text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
          Synapse Companion
        </span>
        <div className="flex items-center gap-2">
          <div className={`state-indicator ${latestState}`} />
          <span className="text-[10px] font-medium uppercase" style={{ color: stateColors[latestState] || "var(--text-muted)" }}>
            {latestState}
          </span>
        </div>
      </div>

      {/* Webcam */}
      <div className="p-2">
        <WebcamCapture
          onAnalysis={onAnalysis}
          isActive={isActive}
          compact={true}
          activityData={activityData}
        />
      </div>

      {/* Quick stats */}
      <div className="px-3 pb-3 flex items-center gap-2">
        <div className="flex-1 h-1  rounded-full overflow-hidden" style={{ background: "var(--bg-elevated)" }}>
          <div
            className="h-full rounded-full progress-bar"
            style={{
              width: `${Math.min(100, latestFocusScore)}%`,
              background: stateColors[latestState] || "var(--accent-focus)",
            }}
          />
        </div>
        <span className="text-[10px] font-bold tabular-nums" style={{ color: stateColors[latestState] }}>
          {latestFocusScore.toFixed(0)}%
        </span>
      </div>
    </div>
  );
}
