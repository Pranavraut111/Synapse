"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";

interface CodeWorkspaceProps {
  onKeystroke: () => void;
  isActive: boolean;
}

const DEFAULT_HTML = `<div class="container">
  <h1>Hello World</h1>
  <p>Start coding here...</p>
  <button id="btn">Click Me</button>
</div>`;

const DEFAULT_CSS = `.container {
  font-family: 'Inter', sans-serif;
  padding: 2rem;
  text-align: center;
}
h1 { color: #00d4aa; }
button {
  padding: 8px 24px;
  background: #00d4aa;
  border: none;
  border-radius: 8px;
  color: #fff;
  cursor: pointer;
  font-size: 14px;
}`;

const DEFAULT_JS = `document.getElementById('btn')
  ?.addEventListener('click', () => {
    alert('Hello from Synapse!');
  });`;

export default function CodeWorkspace({ onKeystroke, isActive }: CodeWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<"html" | "css" | "js">("html");
  const [html, setHtml] = useState(DEFAULT_HTML);
  const [css, setCss] = useState(DEFAULT_CSS);
  const [js, setJs] = useState(DEFAULT_JS);
  const [showPreview, setShowPreview] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const keystrokeCount = useRef(0);
  const [wpm, setWpm] = useState(0);
  const wpmIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const keystrokeTimestamps = useRef<number[]>([]);
  const WPM_WINDOW = 5000; // 5-second sliding window

  // Track WPM using sliding window (MonkeyType-style)
  useEffect(() => {
    if (!isActive) return;
    wpmIntervalRef.current = setInterval(() => {
      const now = Date.now();
      // Keep only keystrokes within the window
      keystrokeTimestamps.current = keystrokeTimestamps.current.filter(
        (t) => now - t <= WPM_WINDOW
      );
      const charsInWindow = keystrokeTimestamps.current.length;
      // Standard: 5 characters = 1 word, scale to 60 seconds
      const wordsInWindow = charsInWindow / 5;
      const windowSeconds = WPM_WINDOW / 1000;
      setWpm(Math.round((wordsInWindow / windowSeconds) * 60));
    }, 1000);
    return () => {
      if (wpmIntervalRef.current) clearInterval(wpmIntervalRef.current);
    };
  }, [isActive]);

  const handleKeyDown = useCallback(() => {
    keystrokeCount.current++;
    keystrokeTimestamps.current.push(Date.now());
    onKeystroke();
  }, [onKeystroke]);

  // Update preview
  useEffect(() => {
    if (!iframeRef.current || !showPreview) return;
    const doc = iframeRef.current.contentDocument;
    if (!doc) return;
    doc.open();
    doc.write(`<!DOCTYPE html>
<html>
<head><style>${css}</style></head>
<body>${html}<script>${js}<\/script></body>
</html>`);
    doc.close();
  }, [html, css, js, showPreview]);

  const tabs = [
    { id: "html" as const, label: "HTML", color: "#e44d26" },
    { id: "css" as const, label: "CSS", color: "#264de4" },
    { id: "js" as const, label: "JS", color: "#f7df1e" },
  ];

  const values = { html, css, js };
  const setters = {
    html: setHtml,
    css: setCss,
    js: setJs,
  };

  return (
    <div className="flex flex-col h-full">
      {/* Editor tabs */}
      <div className="flex items-center gap-0.5 px-2 pt-2" style={{ background: "var(--bg-elevated)" }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="px-4 py-2 text-xs font-semibold rounded-t-lg transition-all"
            style={{
              background: activeTab === tab.id ? "var(--bg-primary)" : "transparent",
              color: activeTab === tab.id ? tab.color : "var(--text-muted)",
              borderBottom: activeTab === tab.id ? `2px solid ${tab.color}` : "2px solid transparent",
            }}
          >
            <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ background: tab.color }} />
            {tab.label}
          </button>
        ))}
        <div className="flex-1" />
        <button
          onClick={() => setShowPreview(!showPreview)}
          className="px-3 py-1.5 text-[10px] rounded-md font-medium transition-colors"
          style={{
            background: showPreview ? "var(--accent-focus)" : "var(--bg-primary)",
            color: showPreview ? "#fff" : "var(--text-muted)",
          }}
        >
          {showPreview ? "Preview ON" : "Preview OFF"}
        </button>
        {isActive && wpm > 0 && (
          <div className="px-2 py-1 text-[10px] font-mono tabular-nums" style={{ color: "var(--accent-focus)" }}>
            {wpm} WPM
          </div>
        )}
      </div>

      {/* Editor + Preview */}
      <div className="flex-1 flex flex-col" style={{ minHeight: 0 }}>
        {/* Code editor */}
        <div className="flex-1 relative" style={{ minHeight: showPreview ? "50%" : "100%" }}>
          <textarea
            value={values[activeTab]}
            onChange={(e) => setters[activeTab](e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            className="w-full h-full resize-none p-4 font-mono text-sm leading-relaxed outline-none"
            style={{
              background: "var(--bg-primary)",
              color: "var(--text-primary)",
              border: "none",
              tabSize: 2,
              caretColor: "var(--accent-focus)",
            }}
            placeholder={`Write your ${activeTab.toUpperCase()} here...`}
          />
          <div
            className="absolute bottom-2 right-3 text-[10px] font-mono tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
            {values[activeTab].split("\n").length} lines · {values[activeTab].length} chars
          </div>
        </div>

        {/* Preview */}
        {showPreview && (
          <div
            className="border-t"
            style={{ borderColor: "var(--border-primary)", height: "40%", minHeight: 120 }}
          >
            <div
              className="px-3 py-1.5 text-[10px] font-semibold uppercase flex items-center gap-2"
              style={{ background: "var(--bg-elevated)", color: "var(--text-muted)" }}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Live Preview
            </div>
            <iframe
              ref={iframeRef}
              className="w-full border-0"
              style={{ height: "calc(100% - 28px)", background: "var(--bg-primary)" }}
              sandbox="allow-scripts"
              title="Preview"
            />
          </div>
        )}
      </div>
    </div>
  );
}
