import Link from "next/link"
import { type ReactNode } from "react"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-surface p-6">
      <Link href="/" className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-xl font-extrabold text-primary-foreground shadow-lg">
          S
        </div>
        <span className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          Scholr
        </span>
      </Link>
      {children}
    </main>
  )
}
