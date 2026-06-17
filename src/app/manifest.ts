import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Versant Mastery AI",
    short_name: "Versant",
    description:
      "AI-powered English speaking coach for Pearson Versant test preparation. Works offline, no paid APIs.",
    id: "/",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0b1120",
    theme_color: "#6366f1",
    lang: "en",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Daily Plan", url: "/plan" },
      { name: "Mock Test", url: "/mock-test" },
      { name: "Vocabulary", url: "/vocabulary" },
    ],
  };
}
