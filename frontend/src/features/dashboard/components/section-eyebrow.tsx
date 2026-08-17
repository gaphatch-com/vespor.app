/**
 * The Today screen's structural device: a mono label that states which
 * priority tier a group of panels belongs to — "Today" (needs a tap before
 * the day moves on) vs "Also today" (context, nothing urgent). Same type
 * treatment as PageHeader's eyebrow, reused here so the hero card and the
 * page's own section grouping share one vocabulary instead of inventing a
 * second one.
 */
export function SectionEyebrow({ children }: { children: string }) {
  return (
    <p className="px-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
      {children}
    </p>
  )
}
