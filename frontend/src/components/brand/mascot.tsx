import { cn } from "@/lib/utils"

export type MascotPose = "waving" | "thinking" | "celebrating"

/** Open-book V: two angular folded pages meeting at the spine. Kept under the
 * existing export so every public brand placement shares the same mark. */
export function Mascot({
  size = 120,
  label,
  className,
}: {
  pose?: MascotPose
  size?: number
  label?: string
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d="M14 20 49 32 60 86 39 65z" fill="rgb(var(--m-mint))" />
      <path d="m106 20-35 12-11 54 21-21z" fill="rgb(var(--m-mint))" />
      <path d="m25 29 19 7 10 35-11-11z" fill="rgb(var(--m-bg))" />
      <path d="m95 29-19 7-10 35 11-11z" fill="rgb(var(--m-bg))" />
    </svg>
  )
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Mascot size={34} />
      <span className="vespor-wordmark text-[28px] text-m-ink">Vespor</span>
    </span>
  )
}
