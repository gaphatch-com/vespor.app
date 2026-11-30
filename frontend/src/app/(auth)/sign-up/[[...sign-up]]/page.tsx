import { notFound, redirect } from "next/navigation"
import { auth } from "@clerk/nextjs/server"
import { WorkspaceAuth } from "@/components/auth/workspace-auth"
import { webBetaEnabled } from "@/lib/auth/web-beta"
export default async function SignUpPage() {
  if (!webBetaEnabled()) notFound()
  if (process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && (await auth()).userId)
    redirect("/workspace")
  return <WorkspaceAuth mode="sign-up" />
}
