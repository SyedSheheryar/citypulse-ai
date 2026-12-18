import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0b2e2b",
        }}
      >
        <svg width="150" height="150" viewBox="0 0 64 64">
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
      </div>
    ),
    { ...size }
  );
}
