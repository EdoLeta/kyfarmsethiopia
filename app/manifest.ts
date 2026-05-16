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
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
