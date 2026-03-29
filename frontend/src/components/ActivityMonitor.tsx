"use client";

import { useEffect, useRef, useCallback } from "react";

interface ActivityData {
  mouse_events: number;
  key_events: number;
  scroll_events: number;
  click_events: number;
  is_tab_active: boolean;
  idle_seconds: number;
  cursor_distance: number;
}

interface ActivityMonitorProps {
  isActive: boolean;
  onActivityUpdate: (data: ActivityData) => void;
}

export default function ActivityMonitor({ isActive, onActivityUpdate }: ActivityMonitorProps) {
  const countersRef = useRef({
    mouse: 0,
    keys: 0,
    scrolls: 0,
    clicks: 0,
    cursorDistance: 0,
  });
  const lastEventTimeRef = useRef(Date.now());
  const isTabActiveRef = useRef(true);
  const lastMousePos = useRef({ x: 0, y: 0 });

  const resetCounters = useCallback(() => {
    const data: ActivityData = {
      mouse_events: countersRef.current.mouse,
      key_events: countersRef.current.keys,
      scroll_events: countersRef.current.scrolls,
      click_events: countersRef.current.clicks,
      is_tab_active: isTabActiveRef.current,
      idle_seconds: (Date.now() - lastEventTimeRef.current) / 1000,
      cursor_distance: Math.round(countersRef.current.cursorDistance),
    };

    // Reset counters
    countersRef.current = { mouse: 0, keys: 0, scrolls: 0, clicks: 0, cursorDistance: 0 };

    onActivityUpdate(data);
  }, [onActivityUpdate]);

  useEffect(() => {
    if (!isActive) return;

    const onMouseMove = (e: MouseEvent) => {
      // Track distance
      const dx = e.clientX - lastMousePos.current.x;
      const dy = e.clientY - lastMousePos.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (lastMousePos.current.x !== 0 || lastMousePos.current.y !== 0) {
        countersRef.current.cursorDistance += dist;
      }
      lastMousePos.current = { x: e.clientX, y: e.clientY };
      countersRef.current.mouse++;
      lastEventTimeRef.current = Date.now();
    };
    const onKeyDown = () => {
      countersRef.current.keys++;
      lastEventTimeRef.current = Date.now();
    };
    const onScroll = () => {
      countersRef.current.scrolls++;
      lastEventTimeRef.current = Date.now();
    };
    const onClick = () => {
      countersRef.current.clicks++;
      lastEventTimeRef.current = Date.now();
    };
    const onVisibilityChange = () => {
      isTabActiveRef.current = document.visibilityState === "visible";
    };

    // Throttled mouse listener (every 50ms for cursor distance accuracy)
    let mouseThrottle = 0;
    const onMouseThrottled = (e: MouseEvent) => {
      const now = Date.now();
      if (now - mouseThrottle > 50) {
        mouseThrottle = now;
        onMouseMove(e);
      }
    };

    window.addEventListener("mousemove", onMouseThrottled);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Report activity every second
    const interval = setInterval(resetCounters, 1000);

    return () => {
      window.removeEventListener("mousemove", onMouseThrottled);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      clearInterval(interval);
    };
  }, [isActive, resetCounters]);

  return null; // Invisible component — just tracks events
}
