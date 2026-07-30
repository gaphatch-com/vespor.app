import { redirect } from "next/navigation"

// /digest merged into Today (spec §2.1). The in-app briefing renders as the
// Briefing section of /dashboard (components/dashboard/briefing.tsx); the
// email/text/push renders in lib/digest-render.ts are untouched. Delivery
// prefs live in Settings. URL kept — this is a redirect, not a rename.
export default function DigestPage() {
  redirect("/dashboard")
}
