"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    window.location.href = "/sy/index.html";
  }, []);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#000",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}>
      <div style={{
        color: "rgba(232,237,245,0.3)",
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: 10,
        letterSpacing: "0.3em",
        textTransform: "uppercase" as const,
      }}>
        Loading Experience...
      </div>
    </div>
  );
}
