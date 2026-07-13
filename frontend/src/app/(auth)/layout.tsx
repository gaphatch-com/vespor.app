import Link from "next/link"
import { type ReactNode } from "react"
import { Logo } from "@/components/brand/logo"
import { FloatingParticles } from "@/components/auth/floating-particles"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-6">
      <FloatingParticles />
      <Link href="/" className="flex items-center gap-3 relative z-10">
        <Logo size={44} textClassName="text-2xl" />
      </Link>
      {children}
    </main>
  )
}
