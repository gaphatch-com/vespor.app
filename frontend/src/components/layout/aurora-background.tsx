// Fixed ambient background: base color + animated gradient blobs, mesh, grid,
// spotlight, and a subtle noise texture. Purely decorative (aria-hidden).
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 bg-background" />
      <div className="absolute inset-0 scholr-spotlight" />
      <div className="absolute inset-0 scholr-grid-bg" />

      {/* Floating gradient blobs */}
      <div
        className="animate-scholr-float absolute rounded-full blur-3xl"
        style={{
          top: "-10%",
          left: "-8%",
          width: 520,
          height: 520,
          background:
            "radial-gradient(circle at 30% 30%, hsl(247 72% 60% / 0.35), transparent 60%)",
          animationDelay: "0s",
        }}
      />
      <div
        className="animate-scholr-float absolute rounded-full blur-3xl"
        style={{
          top: "28%",
          right: "-10%",
          width: 460,
          height: 460,
          background:
            "radial-gradient(circle at 30% 30%, hsl(268 72% 66% / 0.28), transparent 60%)",
          animationDelay: "-6s",
        }}
      />
      <div
        className="animate-scholr-float absolute rounded-full blur-3xl"
        style={{
          left: "30%",
          bottom: "-15%",
          width: 600,
          height: 600,
          background:
            "radial-gradient(circle at 30% 30%, hsl(161 60% 46% / 0.18), transparent 60%)",
          animationDelay: "-12s",
        }}
      />

      <div className="animate-scholr-drift absolute inset-0 scholr-mesh-bg opacity-70" />
      <div className="absolute inset-0 scholr-noise mix-blend-overlay" />
    </div>
  )
}
