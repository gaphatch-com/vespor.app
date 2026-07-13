import Link from "next/link"
import { type ReactNode } from "react"
import { Logo } from "@/components/brand/logo"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-surface p-6">
      <Link href="/" className="flex items-center gap-3">
        <Logo size={44} textClassName="text-2xl" />
      </Link>
      {children}
    </main>
  )
}
