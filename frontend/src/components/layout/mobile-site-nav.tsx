"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"
import { PrimaryCta } from "@/features/marketing/components/ui"

export function MobileSiteNav({
  links,
}: {
  links: { href: string; label: string }[]
}) {
  const ref = useRef<HTMLDetailsElement>(null)
  const pathname = usePathname()
  useEffect(() => {
    if (ref.current) ref.current.open = false
  }, [pathname])
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (
        ref.current?.open &&
        event.target instanceof Node &&
        !ref.current.contains(event.target)
      )
        ref.current.open = false
    }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [])
  return (
    <details
      ref={ref}
      className="group relative md:hidden"
      onKeyDown={(event) => {
        if (event.key === "Escape" && ref.current?.open) {
          ref.current.open = false
          ref.current.querySelector("summary")?.focus()
          event.stopPropagation()
        }
      }}
    >
      <summary
        className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-lg text-m-ink hover:bg-m-line [&::-webkit-details-marker]:hidden"
        aria-label="Menu"
      >
        <span className="flex w-5 flex-col gap-1.5" aria-hidden="true">
          <span className="h-0.5 rounded-full bg-current" />
          <span className="h-0.5 rounded-full bg-current" />
        </span>
      </summary>
      <nav
        aria-label="Mobile"
        className="absolute right-0 top-12 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-m-line bg-m-surface p-2 shadow-lg"
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest("a") &&
            ref.current
          )
            ref.current.open = false
        }}
      >
        {links
          .filter(({ href }) => href !== "/waitlist")
          .map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className="block rounded-lg px-4 py-3 text-base font-medium text-m-ink hover:bg-m-line"
            >
              {link.label}
            </Link>
          ))}
        <PrimaryCta className="mt-2 w-full" />
      </nav>
    </details>
  )
}
