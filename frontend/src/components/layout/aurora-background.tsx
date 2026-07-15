// Fixed ambient "Control Room" backdrop: a deep instrument field — faint graph
// grid, two slow phosphor glows, a drifting scanline, and fine noise. Purely
// decorative (aria-hidden); all motion is CSS and reduced-motion-gated.
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 bg-background" />

      {/* Graph-paper field, faded at the edges */}
      <div className="absolute inset-0 grid-field opacity-70" />

      {/* Phosphor glows — teal + electric blue, slow float */}
      <div
        className="animate-vespor-float absolute rounded-full blur-3xl"
        style={{
          top: "-12%",
          left: "-8%",
          width: 560,
          height: 560,
          background:
            "radial-gradient(circle at 30% 30%, hsl(var(--primary) / 0.12), transparent 62%)",
        }}
      />
      <div
        className="animate-vespor-float absolute rounded-full blur-3xl"
        style={{
          bottom: "-16%",
          right: "-10%",
          width: 520,
          height: 520,
          background:
            "radial-gradient(circle at 30% 30%, hsl(var(--secondary) / 0.1), transparent 62%)",
          animationDelay: "-8s",
        }}
      />

      {/* Global scanline wash + a single drifting sweep */}
      <div className="absolute inset-0 scanlines opacity-60" />
      <div
        className="cr-scan absolute inset-x-0 h-24 opacity-40"
        style={{
          background:
            "linear-gradient(to bottom, transparent, hsl(var(--primary) / 0.05), transparent)",
        }}
      />

      <div className="absolute inset-0 vespor-noise mix-blend-overlay" />
    </div>
  )
}
