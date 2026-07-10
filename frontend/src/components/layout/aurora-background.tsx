// Fixed ambient background: base color + animated gradient blobs, mesh, grid,
// spotlight, and a subtle noise texture. Purely decorative (aria-hidden).
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 bg-background" />
      <div className="absolute inset-0 vespor-spotlight" />
      <div className="absolute inset-0 vespor-grid-bg" />

      {/* Floating gradient blobs */}
      <div
        className="animate-vespor-float absolute rounded-full blur-3xl"
        style={{
          top: "-10%",
          left: "-8%",
          width: 520,
          height: 520,
          background:
            "radial-gradient(circle at 30% 30%, hsl(14 63% 55% / 0.28), transparent 60%)",
          animationDelay: "0s",
        }}
      />
      <div
        className="animate-vespor-float absolute rounded-full blur-3xl"
        style={{
          top: "28%",
          right: "-10%",
          width: 460,
          height: 460,
          background:
            "radial-gradient(circle at 30% 30%, hsl(30 60% 52% / 0.2), transparent 60%)",
          animationDelay: "-6s",
        }}
      />
      <div
        className="animate-vespor-float absolute rounded-full blur-3xl"
        style={{
          left: "30%",
          bottom: "-15%",
          width: 600,
          height: 600,
          background:
            "radial-gradient(circle at 30% 30%, hsl(0 0% 55% / 0.12), transparent 60%)",
          animationDelay: "-12s",
        }}
      />

      <div className="animate-vespor-drift absolute inset-0 vespor-mesh-bg opacity-70" />
      <div className="absolute inset-0 vespor-noise mix-blend-overlay" />
    </div>
  )
}
