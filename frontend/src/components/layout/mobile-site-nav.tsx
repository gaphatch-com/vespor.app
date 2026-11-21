"use client"

import Link from "next/link"
import { X } from "lucide-react"
import { useEffect, useRef, type ReactNode } from "react"
import { PrimaryCta } from "@/features/marketing/components/ui"

export function MobileSiteNav({
  brand,
  links,
}: {
  brand: ReactNode
  links: { href: string; label: string }[]
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const productLinks = links.filter(({ href }) => href !== "/waitlist")

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)")
    const closeOnDesktop = () => {
      if (desktop.matches) dialog.current?.close()
    }
    desktop.addEventListener("change", closeOnDesktop)
    return () => desktop.removeEventListener("change", closeOnDesktop)
  }, [])

  return (
    <div className="md:hidden">
      <button
        type="button"
        className="flex h-11 w-11 items-center justify-center text-m-ink"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <span className="flex w-5 flex-col gap-1.5" aria-hidden="true">
          <span className="h-0.5 rounded-full bg-current" />
          <span className="h-0.5 rounded-full bg-current" />
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label="Site menu"
        className="mobile-site-menu fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto bg-m-bg text-m-ink"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a")) {
            dialog.current?.close()
          }
        }}
      >
        <div className="flex min-h-full flex-col">
          <div className="flex min-h-16 items-center justify-between gap-2 border-b border-m-line">
            <Link href="/" aria-label="Vespor home">
              {brand}
            </Link>
            <button
              type="button"
              aria-label="Close menu"
              className="grid h-11 w-11 shrink-0 place-items-center"
              onClick={() => dialog.current?.close()}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          {productLinks.length > 0 && (
            <nav aria-label="Mobile" className="py-8">
              <p className="mb-3 text-sm font-semibold text-m-ink-muted">
                Product
              </p>
              {productLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex min-h-12 items-center text-2xl font-semibold"
                >
                  {label}
                </Link>
              ))}
            </nav>
          )}
          <div className="mt-auto space-y-3 pt-6">
            {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && (
              <Link
                href="/sign-in"
                className="flex min-h-12 items-center justify-center rounded-full bg-m-line font-semibold"
              >
                Sign in
              </Link>
            )}
            <div className="mobile-menu-cta">
              <PrimaryCta className="w-full rounded-full" />
            </div>
          </div>
        </div>
      </dialog>
    </div>
  )
}
