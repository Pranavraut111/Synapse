"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface InsightsData {
  patterns: string[];
  summary: string;
  session_duration_minutes: number;
  total_events: number;
  state_distribution?: Record<string, number>;
  averages?: {
    focus: number;
    confusion: number;
    fatigue: number;
    blink_rate: number;
  };
}

interface InsightsPanelProps {
  recommendation: string;
  currentState: string;
  isActive: boolean;
}

const stateColors: Record<string, string> = {
  focus: "var(--accent-focus)",
  confusion: "var(--accent-confusion)",
  fatigue: "var(--accent-fatigue)",
  distracted: "var(--accent-distraction)",
};

export default function InsightsPanel({ recommendation, currentState, isActive }: InsightsPanelProps) {
  const [insights, setInsights] = useState<InsightsData | null>(null);

  useEffect(() => {
    if (!isActive) return;

    const fetchInsights = async () => {
      try {
        const res = await axios.get(`${API_URL}/insights`);
        setInsights(res.data);
      } catch (err) {
        console.error("Failed to fetch insights:", err);
      }
    };

    fetchInsights();
    const interval = setInterval(fetchInsights, 10000);
    return () => clearInterval(interval);
  }, [isActive]);

  return (
    <div className="space-y-4">
      {/* AI Recommendation */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <svg className="w-4 h-4" style={{ color: "var(--accent-primary)" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z" />
            <line x1="10" y1="22" x2="14" y2="22" />
          </svg>
          <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            AI Recommendation
          </h3>
        </div>
        <div
          className="p-3 rounded-lg text-sm leading-relaxed"
          style={{
            background: "var(--bg-elevated)",
            borderLeft: `3px solid ${stateColors[currentState] || "var(--accent-primary)"}`,
            color: "var(--text-secondary)",
          }}
        >
          {recommendation || "Start monitoring to receive AI-powered recommendations."}
        </div>
      </div>

      {/* Hindsight Insights */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <svg className="w-4 h-4" style={{ color: "var(--accent-success)" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
          </svg>
          <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            Session Insights
          </h3>
        </div>

        {insights ? (
          <div className="space-y-3">
            {/* Stats */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg p-3 text-center" style={{ background: "var(--bg-elevated)" }}>
                <div className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                  {insights.session_duration_minutes.toFixed(1)}
                </div>
                <div className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Minutes</div>
              </div>
              <div className="rounded-lg p-3 text-center" style={{ background: "var(--bg-elevated)" }}>
                <div className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                  {insights.total_events}
                </div>
                <div className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Analyses</div>
              </div>
            </div>

            {/* State distribution */}
            {insights.state_distribution && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                  Distribution
                </div>
                {Object.entries(insights.state_distribution).map(([state, pct]) => (
                  <div key={state} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: stateColors[state] || "var(--accent-primary)" }} />
                    <span className="text-xs capitalize w-16" style={{ color: "var(--text-secondary)" }}>{state}</span>
                    <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: "var(--bg-elevated)" }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: stateColors[state] || "var(--accent-primary)" }} />
                    </div>
                    <span className="text-xs font-bold w-10 text-right tabular-nums" style={{ color: stateColors[state] || "var(--accent-primary)" }}>
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Patterns */}
            {insights.patterns.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                  Patterns
                </div>
                {insights.patterns.map((pattern, i) => (
                  <div key={i} className="flex items-start gap-2 p-2 rounded-lg text-xs" style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)" }}>
                    <svg className="w-3 h-3 mt-0.5 flex-shrink-0" style={{ color: "var(--accent-confusion)" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{pattern}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="text-[11px] italic" style={{ color: "var(--text-muted)" }}>{insights.summary}</div>
          </div>
        ) : (
          <div className="text-sm text-center py-4" style={{ color: "var(--text-muted)" }}>
            {isActive ? "Collecting data..." : "Start monitoring to generate insights."}
          </div>
        )}
      </div>
    </div>
  );
}
