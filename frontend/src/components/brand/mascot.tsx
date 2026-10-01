import { cn } from "@/lib/utils"

export type MascotPose = "waving" | "thinking" | "celebrating"

/**
 * Vesper, the Mint mascot: a soft mint blob with butter ears. Placeholder art
 * drawn in SVG from the design tokens; the same shape the iOS app draws.
 * Decorative by default; pass `label` when the image carries meaning.
 */
export function Mascot({
  pose = "waving",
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
      {/* ears */}
      <rect x="38" y="10" width="13" height="30" rx="6.5" transform="rotate(-18 44 25)" fill="rgb(var(--m-butter))" />
      <rect x="69" y="10" width="13" height="30" rx="6.5" transform="rotate(18 76 25)" fill="rgb(var(--m-butter))" />
      {/* body */}
      <ellipse cx="60" cy="72" rx="42" ry="36" fill="rgb(var(--m-mint))" />
      {/* face */}
      <g className="mascot-eyes">
        <circle cx="47" cy="66" r="4.5" fill="rgb(var(--m-on-mint))" />
        <circle cx="73" cy="66" r="4.5" fill="rgb(var(--m-on-mint))" />
      </g>
      <circle cx="38" cy="78" r="5" fill="rgb(var(--m-butter))" />
      <circle cx="82" cy="78" r="5" fill="rgb(var(--m-butter))" />
      {pose === "thinking" ? (
        <path d="M52 84 h16" stroke="rgb(var(--m-on-mint))" strokeWidth="3.5" strokeLinecap="round" />
      ) : (
        <path
          d="M50 80 q10 10 20 0"
          stroke="rgb(var(--m-on-mint))"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {pose === "waving" && (
        <path
          className="mascot-arm"
          d="M101 58 q9 -10 5 -22"
          stroke="rgb(var(--m-mint))"
          strokeWidth="9"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {pose === "thinking" && (
        <g fill="rgb(var(--m-ink-muted))">
          <circle cx="98" cy="30" r="3" />
          <circle cx="106" cy="20" r="4" />
          <circle cx="112" cy="8" r="5" />
        </g>
      )}
      {pose === "celebrating" && (
        <g fill="rgb(var(--m-butter))">
          <path d="M16 36 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" />
          <path d="M104 40 l2.5 5.5 5.5 2.5 -5.5 2.5 -2.5 5.5 -2.5 -5.5 -5.5 -2.5 5.5 -2.5z" />
          <path d="M96 96 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" />
        </g>
      )}
    </svg>
  )
}

/** The wordmark: a small mascot face and "Vespor". */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Mascot size={30} />
      <span className="text-xl font-black tracking-tight text-m-ink">Vespor</span>
    </span>
  )
}
