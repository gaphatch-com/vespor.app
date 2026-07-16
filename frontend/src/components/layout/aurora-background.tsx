// Fixed page backdrop: the flat surface token plus one soft warm ember bloom
// at the top of the viewport — the theme's single ambient element. Static,
// purely decorative (aria-hidden), reduced-motion safe by construction.
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 bg-surface" />
      <div
        className="absolute inset-x-0 top-[-20%] h-[560px]"
        style={{
          background:
            "radial-gradient(ellipse 60% 55% at 50% 0%, hsl(16 75% 46% / 0.10), transparent 70%)",
        }}
      />
    </div>
  )
}
