// Subtle floating particles for auth pages — academic-themed specks
// that drift upward like ink drops or paper dust in sunlight.
export function FloatingParticles() {
  const particles = Array.from({ length: 12 }, (_, i) => ({
    id: i,
    size: 2 + Math.floor(i % 3),
    left: 5 + (i * 8) % 90,
    delay: (i * 1.7) % 8,
    duration: 6 + (i % 5),
    opacity: 0.12 + (i % 4) * 0.04,
  }))

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-5 overflow-hidden">
      {particles.map((p) => (
        <span
          key={p.id}
          className="animate-vespor-particle absolute rounded-full bg-primary"
          style={{
            width: p.size,
            height: p.size,
            left: `${p.left}%`,
            bottom: "-2%",
            opacity: p.opacity,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  )
}
