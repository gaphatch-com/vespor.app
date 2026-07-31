import { redirect } from "next/navigation"

// /planner merged into Today (spec §2.1). Its due-today/overdue ranking now
// lives in components/dashboard/today-tasks.tsx; WeaknessRadar died with the
// dead masteryScore metric (spec §9). URL kept — this is a redirect, not a
// rename.
export default function PlannerPage() {
  redirect("/dashboard")
}
