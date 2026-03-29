"use client";

import React, { useRef, useEffect } from "react";
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
} from "chart.js";
import { Radar } from "react-chartjs-2";

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip);

interface EmotionRadarProps {
  scores: Record<string, number>;
}

export default function EmotionRadar({ scores }: EmotionRadarProps) {
  const emotions = ["happy", "sad", "angry", "surprise", "neutral", "fear", "disgust"];
  const labels = ["Happy", "Sad", "Angry", "Surprise", "Neutral", "Fear", "Disgust"];
  const values = emotions.map((e) => (scores[e] || 0) * 100);

  const dominant = emotions.reduce((a, b) => ((scores[a] || 0) > (scores[b] || 0) ? a : b), "neutral");
  const dominantLabel = labels[emotions.indexOf(dominant)] || "Neutral";

  const data = {
    labels,
    datasets: [
      {
        data: values,
        backgroundColor: "rgba(34, 211, 167, 0.12)",
        borderColor: "rgba(34, 211, 167, 0.7)",
        borderWidth: 2,
        pointBackgroundColor: "rgba(34, 211, 167, 0.9)",
        pointBorderColor: "rgba(34, 211, 167, 1)",
        pointRadius: 3,
        pointHoverRadius: 5,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: true,
    scales: {
      r: {
        beginAtZero: true,
        max: 100,
        ticks: {
          display: false,
          stepSize: 25,
        },
        grid: {
          color: "rgba(148, 152, 173, 0.1)",
        },
        angleLines: {
          color: "rgba(148, 152, 173, 0.1)",
        },
        pointLabels: {
          color: "rgba(148, 152, 173, 0.7)",
          font: { size: 11, weight: 500 as const },
        },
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
          label: (ctx: { raw: unknown }) => `${Number(ctx.raw).toFixed(1)}%`,
        },
      },
    },
  };

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
          Emotion Radar
        </h3>
        <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{
          background: "var(--bg-elevated)",
          color: "var(--accent-focus)",
        }}>
          {dominantLabel}
        </span>
      </div>
      <div className="w-full aspect-square max-w-[280px] mx-auto">
        <Radar data={data} options={options} />
      </div>
    </div>
  );
}
