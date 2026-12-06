import { cn } from "@/lib/utils"

export type MascotPose = "waving" | "thinking" | "celebrating"

/** The Vespor wing. Kept under the existing export so every brand placement shares one mark. */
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
      viewBox="0 0 48 32"
      width={size}
      height={(size * 2) / 3}
      className={cn("shrink-0", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path
        fill="rgb(var(--m-mint))"
        d="M2 24C13 8 30 12 47 1 39 16 24 14 2 24ZM0 31c10-10 24-8 36-15C29 29 15 25 0 31Z"
      />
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

export function WingBrandMark() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg
        viewBox="0 0 48 32"
        width={34}
        height={24}
        className="shrink-0 text-m-mint"
        data-brand-mark="wing"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M2 24C13 8 30 12 47 1 39 16 24 14 2 24ZM0 31c10-10 24-8 36-15C29 29 15 25 0 31Z"
        />
      </svg>
      <span className="vespor-wordmark text-[28px] text-m-ink">Vespor</span>
    </span>
  )
}
