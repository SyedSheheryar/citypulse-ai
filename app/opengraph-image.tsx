import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "CITYPULSE AI — Smart City & Infrastructure Management, Sahiwal";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0b2e2b",
          fontFamily: "sans-serif",
        }}
      >
        <svg width="220" height="220" viewBox="0 0 64 64">
          <rect x="2" y="2" width="60" height="60" rx="14" fill="#0f766e" />
          <path
            d="M32 11c-8.8 0-16 7-16 15.7C16 38 32 53 32 53s16-15 16-26.3C48 18 40.8 11 32 11z"
            fill="#ffffff"
          />
          <polyline
            points="20.5,28 26,28 29.2,21 34.2,35 37.2,28 43.5,28"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div
          style={{
            display: "flex",
            marginTop: 36,
            fontSize: 92,
            fontWeight: 800,
            letterSpacing: 2,
            color: "#ffffff",
          }}
        >
          CITYPULSE&nbsp;<span style={{ color: "#f59e0b" }}>AI</span>
        </div>
        <div
          style={{
            marginTop: 18,
            fontSize: 34,
            letterSpacing: 6,
            color: "#99f6e4",
          }}
        >
          SMART CITY INFRASTRUCTURE
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            width: "100%",
            height: 16,
            background: "#f59e0b",
          }}
        />
      </div>
    ),
    { ...size }
  );
}
