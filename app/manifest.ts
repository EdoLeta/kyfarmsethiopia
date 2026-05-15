import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KY Farms",
    short_name: "KY Farms",
    description: "Farm management for KY Farms",
    start_url: "/",
    display: "standalone",
    background_color: "#f5efe0",
    theme_color: "#3d4a2a",
    orientation: "portrait",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
