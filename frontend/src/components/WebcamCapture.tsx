"use client";

import React, { useCallback, useRef, useEffect, useState } from "react";
import Webcam from "react-webcam";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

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

interface ActivityData {
  mouse_events: number;
  key_events: number;
  scroll_events: number;
  click_events: number;
  is_tab_active: boolean;
  idle_seconds: number;
}

interface WebcamCaptureProps {
  onAnalysis: (result: AnalysisResult) => void;
  isActive: boolean;
  compact?: boolean;
  activityData?: ActivityData | null;
}

export default function WebcamCapture({
  onAnalysis,
  isActive,
  compact = false,
  activityData = null,
}: WebcamCaptureProps) {
  const webcamRef = useRef<Webcam>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activityRef = useRef<ActivityData | null>(null);

  // Keep activity data ref in sync
  useEffect(() => {
    activityRef.current = activityData || null;
  }, [activityData]);

  const captureAndAnalyze = useCallback(async () => {
    if (!webcamRef.current || isProcessing) return;

    const imageSrc = webcamRef.current.getScreenshot({ width: 640, height: 480 });
    if (!imageSrc) return;

    setIsProcessing(true);
    try {
      const payload: Record<string, unknown> = {
        frame: imageSrc,
      };

      // Include activity data if available
      if (activityRef.current) {
        payload.activity_data = activityRef.current;
      } else {
        payload.activity_level = 0;
      }

      const response = await axios.post(`${API_URL}/analyze`, payload);
      setFaceDetected(response.data.face_detected);
      setError(null);
      onAnalysis(response.data);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Analysis failed";
      setError(errorMsg);
      console.error("Analysis error:", err);
    } finally {
      setIsProcessing(false);
    }
  }, [onAnalysis, isProcessing]);

  useEffect(() => {
    if (isActive) {
      intervalRef.current = setInterval(captureAndAnalyze, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive, captureAndAnalyze]);

  const videoConstraints = {
    width: compact ? 320 : 640,
    height: compact ? 240 : 480,
    facingMode: "user",
  };

  return (
    <div className={`relative ${compact ? "w-full" : "w-full max-w-[640px]"}`}>
      <div className="relative rounded-xl overflow-hidden border border-[var(--border-primary)]">
        <Webcam
          ref={webcamRef}
          audio={false}
          screenshotFormat="image/jpeg"
          screenshotQuality={0.92}
          videoConstraints={videoConstraints}
          className="w-full h-auto rounded-xl"
          mirrored={true}
        />

        {/* Status overlay */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          {isActive && (
            <div className="flex items-center gap-2 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1.5">
              <div
                className={`w-2 h-2 rounded-full ${
                  isProcessing ? "bg-amber-400 animate-pulse" : "bg-emerald-400"
                }`}
              />
              <span className="text-xs text-white/80 font-medium">
                {isProcessing ? "Processing" : "Live"}
              </span>
            </div>
          )}
        </div>

        {/* Face detection */}
        <div className="absolute top-3 right-3">
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium backdrop-blur-sm ${
              faceDetected
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                : "bg-red-500/20 text-red-300 border border-red-500/30"
            }`}
          >
            <div className={`w-1.5 h-1.5 rounded-full ${faceDetected ? "bg-emerald-400" : "bg-red-400"}`} />
            <span>{faceDetected ? "Detected" : "No Face"}</span>
          </div>
        </div>

        {error && (
          <div className="absolute bottom-3 left-3 right-3">
            <div className="bg-red-500/20 backdrop-blur-sm border border-red-500/30 rounded-lg px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
