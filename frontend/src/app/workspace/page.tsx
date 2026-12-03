import type { Metadata } from "next"
import { DailyWorkspace } from "@/features/workspace/workspace"
export const metadata: Metadata = {
  title: "Daily Workspace",
  description:
    "Your classes, tasks, focus and college life in one daily workspace.",
  robots: { index: false, follow: false },
}
export default function WorkspacePage() {
  return (
    <DailyWorkspace
      hasClerk={Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)}
    />
  )
}
