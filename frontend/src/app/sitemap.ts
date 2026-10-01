import type { MetadataRoute } from "next"
import { FULL_SITE_PATHS, SITE_MODE } from "@/features/marketing/marketing"

const BASE = "https://vespor.app"

// Public pages only. Redirected routes (/news, /about, /landing, the retired
// web app) and the launch-gate page are left out.
const PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/features", priority: 0.9 },
  { path: "/pricing", priority: 0.8 },
  { path: "/faq", priority: 0.7 },
  { path: "/waitlist", priority: 0.7 },
  { path: "/support", priority: 0.5 },
  { path: "/contact", priority: 0.4 },
  { path: "/privacy", priority: 0.2 },
  { path: "/terms", priority: 0.2 },
  { path: "/refund", priority: 0.2 },
]

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.filter(({ path }) => SITE_MODE === "full" || !FULL_SITE_PATHS.includes(path)).map(({ path, priority }) => ({
    url: `${BASE}${path}`,
    changeFrequency: "monthly",
    priority,
  }))
}
