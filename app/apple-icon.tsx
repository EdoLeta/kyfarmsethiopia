import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          background: "#2F3A28",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 0,
        }}
      >
        <span style={{ fontSize: 26, lineHeight: 1, marginBottom: -6 }}>🌿</span>
        <span style={{ fontSize: 68, fontWeight: 800, color: "#F7F5ED", fontFamily: "serif", lineHeight: 1, letterSpacing: -3 }}>
          KY
        </span>
        <span style={{ fontSize: 16, fontWeight: 600, color: "#6E9A3A", fontFamily: "sans-serif", letterSpacing: 5, marginTop: 4 }}>
          FARMS
        </span>
      </div>
    ),
    { ...size }
  );
}
