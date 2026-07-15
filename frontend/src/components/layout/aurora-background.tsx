// Fixed page backdrop. Deliberately almost nothing: the flat surface token
// plus a whisper of tint at the very top of the viewport. Craft lives in the
// content, not the wallpaper. Purely decorative (aria-hidden).
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 bg-surface" />
      <div
        className="absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "linear-gradient(to bottom, hsl(var(--primary) / 0.045), transparent)",
        }}
      />
    </div>
  )
}
