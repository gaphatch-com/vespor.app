import Link from "next/link"
import type { ComponentProps, ReactNode } from "react"
import { ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { getPrimaryCta } from "@/features/marketing/marketing"

// Building blocks for the Mint public site. Everything reads the m-* colors
// from the `.mint` scope; text on mint always uses on-mint (never white).

export function Container({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6", className)} {...props} />
}

export function Section({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("py-16 sm:py-24", className)} {...props} />
}

export function Eyebrow({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn("text-sm font-extrabold tracking-wide text-m-mint-deep", className)}
      {...props}
    />
  )
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "center",
  id,
}: {
  eyebrow?: string
  title: ReactNode
  lead?: ReactNode
  align?: "center" | "left"
  id?: string
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2
        id={id}
        className="mt-2 text-3xl font-black tracking-tight text-m-ink text-balance sm:text-4xl"
      >
        {title}
      </h2>
      {lead && <p className="mt-4 text-lg text-m-ink-muted text-pretty">{lead}</p>}
    </div>
  )
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-3xl border border-m-line bg-m-surface p-6 sm:p-7", className)}
      {...props}
    />
  )
}

const pill =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-extrabold transition-transform active:scale-[0.97] motion-reduce:transform-none"

/** The site's one call to action, from the launch-stage config. */
export function PrimaryCta({ className, label }: { className?: string; label?: string }) {
  const cta = getPrimaryCta()
  const content = (
    <>
      {label ?? cta.label}
      <ArrowRight className="h-4 w-4" aria-hidden />
    </>
  )
  const classes = cn(pill, "bg-m-mint text-m-on-mint hover:brightness-105", className)
  if (cta.external) {
    return (
      <a href={cta.href} className={classes} rel="noopener noreferrer">
        {content}
      </a>
    )
  }
  return (
    <Link href={cta.href} className={classes}>
      {content}
    </Link>
  )
}

export function SecondaryLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(pill, "border-2 border-m-line bg-m-surface text-m-ink hover:border-m-mint", className)}
      {...props}
    />
  )
}

export function Chip({
  tone = "mint",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: "mint" | "butter" | "coral" | "neutral" }) {
  const tones = {
    mint: "bg-m-mint/15 text-m-mint-deep",
    butter: "bg-m-butter text-m-on-butter",
    coral: "bg-m-coral-tint text-m-coral",
    neutral: "bg-m-line text-m-ink",
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold",
        tones[tone],
        className
      )}
      {...props}
    />
  )
}
