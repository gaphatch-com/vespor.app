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
      className={cn(
        "rounded-[28px] border border-m-line/80 bg-m-surface p-6 shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_12px_32px_-18px_rgba(18,38,30,0.18)] sm:p-7",
        className
      )}
      {...props}
    />
  )
}

/** Frosted glass: for cards floating over the backdrop or a phone. */
export function GlassCard({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-[24px] border border-white/70 bg-white/90 shadow-[0_18px_40px_-20px_rgba(18,38,30,0.35)]",
        className
      )}
      {...props}
    />
  )
}

/** The flowing Mint gradient for accent text. Apply it to the element that
 *  holds the glyphs: background-clip:text can't reach into transformed
 *  (animated) children, so animated words take the class themselves. */
export const GRADIENT_TEXT =
  "bg-gradient-to-r from-[#13a06c] via-[#289a8a] via-60% to-[#2a95c4] bg-[length:200%_auto] bg-clip-text text-transparent animate-[gradient-pan_8s_ease-in-out_infinite] motion-reduce:animate-none"

/** Mint gradient text for one accent phrase per heading. */
export function GradientText({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn(GRADIENT_TEXT, className)} {...props} />
}

/** Soft drifting colour blobs behind a section. Decorative. */
export function Backdrop({ className, fade = false }: { className?: string; fade?: boolean }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
      {/* Soft glows drawn as radial gradients, not blurred circles: a 90px
          blur on a drifting shape forces a full repaint every frame, and
          halved the page's frame rate. A gradient moves on the GPU for free. */}
      <div className="absolute -left-[20%] -top-[35%] h-[90%] w-[75%] bg-[radial-gradient(closest-side,rgb(var(--m-mint)/0.32),transparent)] will-change-transform animate-[blob-drift_18s_ease-in-out_infinite] motion-reduce:animate-none" />
      <div className="absolute -right-[20%] -top-[5%] h-[85%] w-[65%] bg-[radial-gradient(closest-side,rgb(var(--m-sky)/0.4),transparent)] will-change-transform animate-[blob-drift_22s_ease-in-out_infinite_reverse] motion-reduce:animate-none" />
      <div className="absolute bottom-[-35%] left-[20%] h-[80%] w-[60%] bg-[radial-gradient(closest-side,rgb(var(--m-butter)/0.38),transparent)] will-change-transform animate-[blob-drift_26s_ease-in-out_infinite] motion-reduce:animate-none" />
      {/* `fade`: blend into the page at the bottom, so a full-width section's
          glow doesn't end in a hard line where the next section starts. A
          static overlay, not a mask, so the drifting glows stay cheap. */}
      {fade && <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-m-bg" />}
    </div>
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
  const classes = cn(
    pill,
    "bg-gradient-to-b from-[#45d39b] to-m-mint text-m-on-mint shadow-[0_10px_24px_-10px_rgb(var(--m-mint))] hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-12px_rgb(var(--m-mint))]",
    className
  )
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
      className={cn(
        pill,
        "border border-m-line bg-white/90 text-m-ink shadow-sm hover:-translate-y-0.5 hover:border-m-mint",
        className
      )}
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
