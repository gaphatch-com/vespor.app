import { notFound } from "next/navigation"
import { DailyWorkspace } from "@/features/workspace/workspace"
import { webBetaEnabled } from "@/lib/auth/web-beta"

export const metadata = {
  title: "Workspace preview",
  robots: { index: false, follow: false },
}

export default function WorkspacePreviewPage() {
  if (!webBetaEnabled()) notFound()
  return (
    <DailyWorkspace
      preview
      hasClerk={Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)}
    />
  )
}
