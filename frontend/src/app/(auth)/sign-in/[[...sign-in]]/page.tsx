import { SignIn } from "@clerk/nextjs"
import { AuthNotConfigured } from "@/components/shared/auth-not-configured"

export default function SignInPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <AuthNotConfigured />
  }
  return <SignIn />
}
