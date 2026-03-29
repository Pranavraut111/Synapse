"use client";

import React from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

interface TimelineChartProps {
  history: Array<{ focus: number; confusion: number; fatigue: number; state: string }>;
}

export default function TimelineChart({ history }: TimelineChartProps) {
  const recent = history.slice(-30);
  const labels = recent.map((_, i) => `${(recent.length - i)}s`);

  const data = {
    labels,
    datasets: [
      {
        label: "Focus",
        data: recent.map((h) => h.focus),
        borderColor: "rgba(34, 211, 167, 0.8)",
        backgroundColor: "rgba(34, 211, 167, 0.08)",
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 4,
      },
      {
        label: "Confusion",
        data: recent.map((h) => h.confusion),
        borderColor: "rgba(245, 158, 11, 0.8)",
        backgroundColor: "rgba(245, 158, 11, 0.05)",
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 4,
      },
      {
        label: "Fatigue",
        data: recent.map((h) => h.fatigue),
        borderColor: "rgba(239, 68, 68, 0.8)",
        backgroundColor: "rgba(239, 68, 68, 0.05)",
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      intersect: false,
      mode: "index" as const,
    },
    scales: {
      x: {
        grid: { color: "rgba(148, 152, 173, 0.06)" },
        ticks: { color: "rgba(148, 152, 173, 0.5)", font: { size: 10 } },
        border: { display: false },
      },
      y: {
        min: 0,
        max: 100,
        grid: { color: "rgba(148, 152, 173, 0.06)" },
        ticks: {
          color: "rgba(148, 152, 173, 0.5)",
          font: { size: 10 },
          callback: (value: string | number) => `${value}%`,
          stepSize: 25,
        },
        border: { display: false },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(11, 13, 20, 0.9)",
        titleColor: "#f0f1f5",
        bodyColor: "#9498ad",
        borderColor: "rgba(255,255,255,0.1)",
        borderWidth: 1,
        padding: 8,
        callbacks: {
          label: (ctx: { dataset: { label?: string }; raw: unknown }) =>
            `${ctx.dataset.label}: ${Number(ctx.raw).toFixed(1)}%`,
        },
      },
    },
  };

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
          Cognitive Timeline
        </h3>
        <div className="flex items-center gap-3">
          {[
            { label: "Focus", color: "rgba(34,211,167,0.8)" },
            { label: "Confusion", color: "rgba(245,158,11,0.8)" },
            { label: "Fatigue", color: "rgba(239,68,68,0.8)" },
          ].map((l) => (
            <div key={l.label} className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full" style={{ background: l.color }} />
              <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>{l.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="h-[200px]">
        <Line data={data} options={options} />
      </div>
    </div>
  );
}
