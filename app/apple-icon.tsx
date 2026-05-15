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
          background: "#3d4a2a",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span style={{ fontSize: 72, fontWeight: 700, color: "#f5efe0", fontFamily: "serif" }}>
          KY
        </span>
      </div>
    ),
    { ...size }
  );
}
