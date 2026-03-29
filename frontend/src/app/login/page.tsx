"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  auth,
  googleProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
} from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";

export default function LoginPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  // Redirect if already logged in
  useEffect(() => {
    if (!authLoading && user) {
      router.push("/dashboard");
    }
  }, [user, authLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      router.push("/dashboard");
    } catch (err: any) {
      const msg = err?.message || "Something went wrong";
      setError(
        msg.includes("user-not-found") ? "No account found with this email" :
        msg.includes("wrong-password") ? "Incorrect password" :
        msg.includes("email-already-in-use") ? "Email already registered" :
        msg.includes("weak-password") ? "Password must be at least 6 characters" :
        msg.includes("invalid-email") ? "Invalid email address" :
        msg.replace("Firebase: ", "").replace(/\(auth\/.*\)/, "")
      );
    }
    setLoading(false);
  };

  const handleGoogle = async () => {
    setError("");
    try {
      await signInWithPopup(auth, googleProvider);
      router.push("/dashboard");
    } catch (err: any) {
      if (!err?.message?.includes("popup-closed")) {
        setError("Google sign-in failed");
      }
    }
  };

  if (authLoading || user) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--c-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "var(--c-muted)", fontSize: 13 }}>Loading...</div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--c-bg)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Background glow */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        background: "radial-gradient(ellipse at 30% 50%, rgba(60,80,160,0.12) 0%, transparent 60%), radial-gradient(ellipse at 70% 30%, rgba(50,120,140,0.08) 0%, transparent 50%)",
      }} />

      <div style={{
        position: "relative", zIndex: 1,
        width: "100%", maxWidth: 420, padding: "0 24px",
      }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <a href="/" style={{ textDecoration: "none" }}>
            <span style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 14, fontWeight: 500,
              letterSpacing: "0.22em", textTransform: "uppercase" as const,
              color: "var(--c-text)",
            }}>
              Synapse
            </span>
          </a>
          <p style={{ fontSize: 13, color: "var(--c-muted2)", marginTop: 8 }}>
            {isSignUp ? "Create your neural account" : "Sign in to your neural interface"}
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: "var(--c-surface)",
          border: "1px solid var(--c-border)",
          borderRadius: 6,
          padding: "36px 32px",
          position: "relative",
          overflow: "hidden",
        }}>
          {/* Top gradient line */}
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: 1,
            background: "linear-gradient(to right, transparent, rgba(140,170,220,0.3), transparent)",
          }} />

          {/* Google button */}
          <button onClick={handleGoogle} style={{
            width: "100%", padding: "12px 16px",
            background: "transparent",
            border: "1px solid var(--c-border)",
            borderRadius: 4, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
            color: "var(--c-text)", fontSize: 13, fontWeight: 500,
            fontFamily: "'Space Grotesk', sans-serif",
            transition: "all 0.2s ease",
            marginBottom: 24,
          }}
          onMouseOver={(e) => (e.currentTarget.style.borderColor = "var(--c-border-h)")}
          onMouseOut={(e) => (e.currentTarget.style.borderColor = "var(--c-border)")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </button>

          {/* Divider */}
          <div style={{
            display: "flex", alignItems: "center", gap: 16, marginBottom: 24,
          }}>
            <div style={{ flex: 1, height: 1, background: "var(--c-border)" }} />
            <span style={{ fontSize: 10, color: "var(--c-muted2)", letterSpacing: "0.1em", textTransform: "uppercase" as const }}>or</span>
            <div style={{ flex: 1, height: 1, background: "var(--c-border)" }} />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={{ display: "block", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase" as const, color: "var(--c-muted2)", marginBottom: 8 }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: "100%", padding: "10px 14px",
                  background: "var(--c-surface2)",
                  border: "1px solid var(--c-border)",
                  borderRadius: 4, color: "var(--c-text)",
                  fontSize: 13, fontFamily: "'Inter', sans-serif",
                  outline: "none", transition: "border-color 0.2s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "rgba(140,170,220,0.4)")}
                onBlur={(e) => (e.target.style.borderColor = "var(--c-border)")}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase" as const, color: "var(--c-muted2)", marginBottom: 8 }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                style={{
                  width: "100%", padding: "10px 14px",
                  background: "var(--c-surface2)",
                  border: "1px solid var(--c-border)",
                  borderRadius: 4, color: "var(--c-text)",
                  fontSize: 13, fontFamily: "'Inter', sans-serif",
                  outline: "none", transition: "border-color 0.2s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "rgba(140,170,220,0.4)")}
                onBlur={(e) => (e.target.style.borderColor = "var(--c-border)")}
              />
            </div>

            {error && (
              <div style={{
                padding: "8px 12px", borderRadius: 4,
                background: "var(--c-red-s)",
                border: "1px solid rgba(230,90,90,0.2)",
                color: "var(--c-red)", fontSize: 12,
              }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary" style={{
              width: "100%", padding: "12px", marginTop: 4,
              opacity: loading ? 0.6 : 1,
            }}>
              {loading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
            </button>
          </form>

          {/* Toggle */}
          <div style={{ textAlign: "center", marginTop: 24, fontSize: 12, color: "var(--c-muted)" }}>
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              onClick={() => { setIsSignUp(!isSignUp); setError(""); }}
              style={{
                background: "none", border: "none", cursor: "pointer",
                color: "var(--c-accent)", fontSize: 12, fontWeight: 500,
                textDecoration: "underline", textUnderlineOffset: 3,
              }}
            >
              {isSignUp ? "Sign In" : "Create One"}
            </button>
          </div>
        </div>

        {/* Back to landing */}
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <a href="/" style={{
            fontSize: 11, color: "var(--c-muted2)",
            textDecoration: "none", letterSpacing: "0.06em",
          }}>
            ← Back to Synapse
          </a>
        </div>
      </div>
    </div>
  );
}
