"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import CognitiveMeter from "@/components/CognitiveMeter";
import InsightsPanel from "@/components/InsightsPanel";
import ActivityMonitor from "@/components/ActivityMonitor";
import DistractionAlert from "@/components/DistractionAlert";
import { useAuth } from "@/lib/AuthContext";

const WebcamCapture = dynamic(() => import("@/components/WebcamCapture"), { ssr: false });
const TimelineChart = dynamic(() => import("@/components/TimelineChart"), { ssr: false });
const EmotionRadar = dynamic(() => import("@/components/EmotionRadar"), { ssr: false });
const CodeWorkspace = dynamic(() => import("@/components/CodeWorkspace"), { ssr: false });

interface ActivityData {
  mouse_events: number;
  key_events: number;
  scroll_events: number;
  click_events: number;
  is_tab_active: boolean;
  idle_seconds: number;
  cursor_distance: number;
}

interface AnalysisResult {
  emotion: string;
  emotion_scores: Record<string, number>;
  blink_rate: number;
  blink_count: number;
  cognitive_state: string;
  focus_score: number;
  confusion_score: number;
  fatigue_score: number;
  distraction_score: number;
  confidence: number;
  recommendation: string;
  face_detected: boolean;
  timestamp: string;
  num_faces: number;
  activity_score: number;
  is_idle: boolean;
  gaze_direction: string;
  head_yaw: number;
  head_pitch: number;
  is_looking_away: boolean;
}

export default function Dashboard() {
  const { user, loading: authLoading, logout } = useAuth();
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [latestResult, setLatestResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<
    Array<{ focus: number; confusion: number; fatigue: number; state: string }>
  >([]);
  const [sessionTime, setSessionTime] = useState(0);
  const [analysisCount, setAnalysisCount] = useState(0);
  const [activityData, setActivityData] = useState<ActivityData | null>(null);
  const [greeting, setGreeting] = useState("Welcome");

  // Set greeting on client only to avoid hydration mismatch
  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");
  }, []);

  React.useEffect(() => {
    if (!isMonitoring) return;
    const interval = setInterval(() => setSessionTime((p) => p + 1), 1000);
    return () => clearInterval(interval);
  }, [isMonitoring]);

  const handleAnalysis = useCallback((result: AnalysisResult) => {
    setLatestResult(result);
    setAnalysisCount((p) => p + 1);
    setHistory((prev) => [
      ...prev.slice(-100),
      {
        focus: result.focus_score,
        confusion: result.confusion_score,
        fatigue: result.fatigue_score,
        state: result.cognitive_state,
      },
    ]);
  }, []);

  const handleActivityUpdate = useCallback((data: ActivityData) => {
    setActivityData(data);
  }, []);

  const handleStart = async () => {
    try {
      await fetch("http://127.0.0.1:8000/reset", { method: "POST" });
    } catch (e) {
      console.error("Failed to reset backend:", e);
    }
    setIsMonitoring(true);
  };
  const handleStop = () => setIsMonitoring(false);

  const handleReset = async () => {
    try {
      await fetch("http://127.0.0.1:8000/reset", { method: "POST" });
    } catch (e) {
      console.error("Failed to reset backend:", e);
    }
    setIsMonitoring(false);
    setLatestResult(null);
    setHistory([]);
    setSessionTime(0);
    setAnalysisCount(0);
    setActivityData(null);
  };

  const handleKeystroke = useCallback(() => {}, []);

  const fmt = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  const currentState = latestResult?.cognitive_state || "focus";

  const gazeLabel = (dir: string) => {
    const labels: Record<string, string> = {
      center: "👀 At Screen",
      looking_left: "👈 Left",
      looking_right: "👉 Right",
      looking_up: "👆 Up",
      looking_down: "👇 Down",
    };
    return labels[dir] || "👀 Center";
  };

  // Draggable webcam
  const [camPos, setCamPos] = useState({ x: 0, y: 80 });
  const [isDragging, setIsDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const camInitialized = useRef(false);

  useEffect(() => {
    if (!camInitialized.current) {
      camInitialized.current = true;
      setCamPos({ x: window.innerWidth - 320, y: 80 });
    }
  }, []);

  const handleDragStart = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragOffset.current = { x: e.clientX - camPos.x, y: e.clientY - camPos.y };
  };

  useEffect(() => {
    if (!isDragging) return;
    const move = (e: MouseEvent) => setCamPos({ x: e.clientX - dragOffset.current.x, y: e.clientY - dragOffset.current.y });
    const up = () => setIsDragging(false);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
  }, [isDragging]);

  const userName = user?.displayName || user?.email?.split("@")[0] || "User";
  const userInitials = userName.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2);

  if (authLoading) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--c-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "var(--c-muted)", fontSize: 13 }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden" style={{ position: "relative", zIndex: 1 }}>
      <ActivityMonitor isActive={isMonitoring} onActivityUpdate={handleActivityUpdate} />
      <DistractionAlert cognitiveState={currentState} distractionScore={latestResult?.distraction_score || 0} isMonitoring={isMonitoring} />

      {/* ── Sidebar ──────────────────────────── */}
      <aside className="sy-sidebar">
        <div className="sy-sidebar-top">
          <span className="sy-sidebar-logo">Synapse</span>
        </div>

        <nav className="sy-sidebar-nav">
          <span className="sy-nav-label">Monitoring</span>
          <a className="sy-nav-item active">
            <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            Dashboard
          </a>
        </nav>

        <div className="sy-sidebar-bottom">
          <div className="sy-user-row">
            <div className="sy-user-avatar">{userInitials}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: "var(--c-text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{userName}</div>
              <div style={{ fontSize: 10, color: isMonitoring ? "var(--c-green)" : "var(--c-muted2)" }}>
                {isMonitoring ? "● Monitoring" : "○ Idle"}
              </div>
            </div>
            <button onClick={logout} title="Sign out" style={{
              background: "none", border: "none", cursor: "pointer", padding: 4,
              color: "var(--c-muted2)", transition: "color 0.2s",
            }}>
              <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" strokeWidth="1.5">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main ─────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Topbar */}
        <div className="sy-topbar">
          <div>
            <div className="sy-topbar-greeting">{greeting}</div>
            <div className="sy-topbar-title">
              {isMonitoring ? "Cognitive Monitoring Active" : "Welcome to Synapse"}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isMonitoring && latestResult && (
              <div className="flex items-center gap-4" style={{ fontSize: 11, color: "var(--c-muted)" }}>
                <span className="status-pill active">
                  <div style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--c-green)", animation: "pulse 2s infinite" }} />
                  {gazeLabel(latestResult.gaze_direction || "center")}
                </span>
                <span>{fmt(sessionTime)}</span>
                <span>{analysisCount} frames</span>
                <span>{latestResult.blink_rate?.toFixed(0)} blinks/min</span>
              </div>
            )}
            {!isMonitoring ? (
              <button onClick={handleStart} className="btn-primary">Start Monitoring</button>
            ) : (
              <div className="flex gap-2">
                <button onClick={handleStop} className="btn-danger" style={{ padding: "8px 20px", fontSize: 11, borderRadius: 4 }}>Stop</button>
                <button onClick={handleReset} className="btn-secondary" style={{ padding: "8px 20px", fontSize: 11, borderRadius: 4 }}>Reset</button>
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto" style={{ padding: "28px 32px" }}>
          {!isMonitoring ? (
            /* ── Landing state ──── */
            <div className="flex flex-col items-center justify-center" style={{ minHeight: "calc(100vh - 100px)" }}>
              <h2 className="sy-heading" style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: 20 }}>
                The Neural Interface
              </h2>
              <p style={{ fontSize: 14, fontWeight: 300, lineHeight: 1.8, color: "var(--c-muted)", marginBottom: 40, maxWidth: 560, textAlign: "center" }}>
                Track focus, emotions, gaze direction, and blink patterns in real-time.
                Click Start Monitoring to begin your cognitive session.
              </p>
              <button onClick={handleStart} className="btn-primary" style={{ padding: "14px 40px" }}>
                Begin Session
              </button>
            </div>
          ) : (
            /* ── Active workspace ──── */
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

              {/* KPI Row */}
              <div className="fade-in fade-in-1" style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14 }}>
                <div className="kpi-card">
                  <div className="kpi-label">Focus Score</div>
                  <div className="kpi-value">{(latestResult?.focus_score || 0).toFixed(0)}<span>%</span></div>
                  <div className={`kpi-delta ${(latestResult?.focus_score || 0) > 50 ? "up" : "down"}`}>
                    {(latestResult?.focus_score || 0) > 50 ? "↑ High focus" : "↓ Low focus"}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Session Time</div>
                  <div className="kpi-value" style={{ fontSize: 28 }}>{fmt(sessionTime)}</div>
                  <div className="kpi-delta">{analysisCount} analyses</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Blink Rate</div>
                  <div className="kpi-value">{(latestResult?.blink_rate || 0).toFixed(0)}<span>/min</span></div>
                  <div className="kpi-delta">
                    {(latestResult?.blink_rate || 0) > 15 ? "Normal range" : "Below normal"}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Head Pose</div>
                  <div className="kpi-value" style={{ fontSize: 20 }}>
                    {gazeLabel(latestResult?.gaze_direction || "center").replace(/[👀👈👉👆👇] /g, "")}
                  </div>
                  <div className="kpi-delta">
                    Yaw: {latestResult?.head_yaw?.toFixed(1) || "0"}° · Pitch: {latestResult?.head_pitch?.toFixed(1) || "0"}°
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Cursor Movement</div>
                  <div className="kpi-value">{(activityData?.cursor_distance || 0).toLocaleString()}<span>px/s</span></div>
                  <div className={`kpi-delta ${(activityData?.cursor_distance || 0) > 100 ? "up" : ""}`}>
                    {(activityData?.cursor_distance || 0) > 200 ? "Active movement" : (activityData?.cursor_distance || 0) > 50 ? "Light movement" : "Minimal"}
                  </div>
                </div>
              </div>

              {/* Two columns */}
              <div className="fade-in fade-in-2" style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 24 }}>

                {/* Left — Workspace + Timeline */}
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                  <div className="panel" style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 360 }}>
                    <div className="panel-header">
                      <div className="panel-title">Workspace — Live</div>
                      <div className="panel-tag">Monitoring</div>
                    </div>
                    <div style={{ flex: 1, minHeight: 0 }}>
                      <CodeWorkspace onKeystroke={handleKeystroke} isActive={isMonitoring} />
                    </div>
                  </div>

                  <div className="panel">
                    <div className="panel-header">
                      <div className="panel-title">Cognitive Timeline</div>
                      <div className="panel-tag">Real-time</div>
                    </div>
                    <div style={{ padding: "16px 22px" }}>
                      <div style={{ height: 220 }}>
                        <TimelineChart history={history} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right — Monitoring panels */}
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

                  {/* Signal channels + state */}
                  <div className="panel">
                    <div className="panel-header">
                      <div className="panel-title">Signal Channels</div>
                    </div>
                    <div className="panel-body">
                      <CognitiveMeter
                        focusScore={latestResult?.focus_score || 0}
                        confusionScore={latestResult?.confusion_score || 0}
                        fatigueScore={latestResult?.fatigue_score || 0}
                        distractionScore={latestResult?.distraction_score || 0}
                        currentState={currentState}
                      />
                    </div>
                  </div>

                  {/* Emotion Radar — component has its own card/header */}
                  <EmotionRadar scores={latestResult?.emotion_scores || {}} />

                  {/* AI Insights — component has its own card/header */}
                  <InsightsPanel
                    isActive={isMonitoring}
                    recommendation={latestResult?.recommendation || ""}
                    currentState={currentState}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Floating webcam window ─────────── */}
      {isMonitoring && (
        <div
          style={{
            position: "fixed",
            left: camPos.x,
            top: camPos.y,
            width: 280,
            zIndex: 9999,
            background: "var(--c-surface)",
            border: "1px solid var(--c-border-h)",
            borderRadius: 6,
            boxShadow: "0 12px 48px rgba(0,0,0,0.7)",
            overflow: "hidden",
            userSelect: isDragging ? "none" : "auto",
          }}
        >
          {/* Drag handle */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "6px 10px",
              background: "var(--c-surface2)",
              borderBottom: "1px solid var(--c-border)",
              cursor: "grab",
            }}
            onMouseDown={handleDragStart}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ display: "flex", gap: 4 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "rgba(230,90,90,0.7)" }} />
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "rgba(230,180,80,0.7)" }} />
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "rgba(100,200,150,0.7)" }} />
              </div>
              <span style={{ fontSize: 10, fontWeight: 500, color: "var(--c-muted2)", fontFamily: "'Space Grotesk', sans-serif", letterSpacing: "0.1em" }}>
                CAMERA
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <div className={`state-indicator ${currentState}`} style={{ width: 5, height: 5 }} />
              <span style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--c-muted)" }}>
                {currentState === "distraction" ? "distracted" : currentState}
              </span>
            </div>
          </div>

          {/* Webcam feed */}
          <div style={{ position: "relative" }}>
            <WebcamCapture
              onAnalysis={handleAnalysis}
              isActive={isMonitoring}
              compact={true}
              activityData={activityData}
            />
            {latestResult && (
              <div style={{
                position: "absolute",
                bottom: 0, left: 0, right: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "4px 10px",
                background: "linear-gradient(transparent, rgba(0,0,0,0.8))",
              }}>
                <span style={{ fontSize: 10, fontWeight: 600, color: latestResult.is_looking_away ? "rgba(230,90,90,0.9)" : "rgba(100,200,150,0.9)" }}>
                  {gazeLabel(latestResult.gaze_direction || "center")}
                </span>
                <span style={{ fontSize: 9, color: "rgba(255,255,255,0.5)" }}>
                  {latestResult.face_detected ? "● Detected" : "○ No face"}
                </span>
              </div>
            )}
          </div>

          {/* Yaw/Pitch bar */}
          {latestResult && (
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "5px 10px",
              background: "var(--c-surface2)",
              fontSize: 10,
              fontFamily: "'Space Grotesk', sans-serif",
            }}>
              <span style={{ color: "var(--c-muted2)" }}>
                Y: <strong style={{ color: "var(--c-text)" }}>{latestResult.head_yaw?.toFixed(1)}°</strong>
              </span>
              <span style={{ color: "var(--c-muted2)" }}>
                P: <strong style={{ color: "var(--c-text)" }}>{latestResult.head_pitch?.toFixed(1)}°</strong>
              </span>
              <span style={{ color: "var(--c-muted2)" }}>
                F: <strong style={{ color: "var(--c-green)" }}>{latestResult.focus_score?.toFixed(0)}%</strong>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
