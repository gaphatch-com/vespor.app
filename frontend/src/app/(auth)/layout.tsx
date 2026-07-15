import Link from "next/link"
import { type ReactNode } from "react"
import { Logo } from "@/components/brand/logo"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-8 p-6 text-foreground">
      <div
        aria-hidden
        className="grid-field scanlines pointer-events-none fixed inset-0 opacity-70"
      />
      <Link href="/" className="relative z-10 flex items-center gap-3">
        <Logo size={44} textClassName="text-2xl" />
      </Link>
      {children}
    </main>
  )
}
