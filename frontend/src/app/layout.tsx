import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/AuthContext";

export const metadata: Metadata = {
  title: "Synapse — Understanding You Without Asking",
  description:
    "AI-powered cognitive monitoring system that passively infers your mental state and provides personalized recommendations.",
  keywords: "cognitive monitoring, AI, focus, fatigue detection, mental state",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Space+Grotesk:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body data-theme="dark">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
