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
          borderRadius: 112,
          background: "#3d4a2a",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width="280" height="280" viewBox="0 0 24 24" fill="none">
          <path
            d="M17 8C8 10 5.9 16.17 3.82 19.82C2.42 22.17 3.03 22.97 3.03 22.97C3.03 22.97 4.04 21.92 5.5 21C7.26 19.91 9.1 19.5 11 18.5C13 17.5 15 16 16 14C17.5 11.5 17 8 17 8Z"
            fill="#f5efe0"
          />
          <path
            d="M17 8C17 8 20 5 22 3C22 3 19 3 16 5C13 7 11 10 10 13C9 16 9.5 18.5 9.5 18.5"
            stroke="#f5efe0"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
