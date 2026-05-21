import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 512,
          height: 512,
          background: "#2F3A28",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 0,
        }}
      >
        <span style={{ fontSize: 72, lineHeight: 1, marginBottom: -16 }}>🌿</span>
        <span style={{ fontSize: 196, fontWeight: 800, color: "#F7F5ED", fontFamily: "serif", lineHeight: 1, letterSpacing: -8 }}>
          KY
        </span>
        <span style={{ fontSize: 44, fontWeight: 600, color: "#6E9A3A", fontFamily: "sans-serif", letterSpacing: 14, marginTop: 8 }}>
          FARMS
        </span>
      </div>
    ),
    { ...size }
  );
}
