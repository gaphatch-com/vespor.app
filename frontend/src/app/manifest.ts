import type { MetadataRoute } from "next"

// PWA manifest — makes Vespor installable on desktop, Android, and iOS/iPad.
// Next.js serves this at /manifest.webmanifest and auto-links it.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vespor — Your Academic Second Brain",
    short_name: "Vespor",
    description:
      "Notes, attendance with a bunk calculator, AI study tools, and a Telegram bot — all in one place.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f7fb",
    theme_color: "#3525cd",
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  }
}
