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
          background: "#3d4a2a",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span style={{ fontSize: 200, fontWeight: 700, color: "#f5efe0", fontFamily: "serif" }}>
          KY
        </span>
      </div>
    ),
    { ...size }
  );
}
