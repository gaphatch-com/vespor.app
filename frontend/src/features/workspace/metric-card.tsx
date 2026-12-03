import type { ReactNode } from "react"

export function MetricCard({
  value,
  label,
  icon,
  tone,
}: {
  value: number
  label: string
  icon: ReactNode
  tone: "mint" | "butter" | "sky"
}) {
  return (
    <article className={`dw-metric-card metric-${tone}`}>
      <svg
        className="dw-metric-art"
        viewBox="0 0 300 220"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          className="dw-metric-paper"
          d="M62 9C93-3 137 6 180 4C226 2 276 17 289 56C301 90 293 134 280 171C267 211 222 217 178 213C134 211 89 222 49 208C13 196 1 166 5 128C8 93 11 29 62 9Z"
        />
        <path
          className="dw-metric-contour"
          d="M-25 130C42 89 79 119 77 168S144 198 152 235M-22 141C35 105 67 127 65 169S121 206 137 236M-16 154C25 127 54 137 53 171S104 213 119 237M-8 168C22 147 42 153 41 177S81 219 99 239"
        />
        <path
          className="dw-wave wave-one"
          d="M179-8C158 24 157 45 187 61S213 88 232 99S274 78 310 111V-8Z"
        />
        <path
          className="dw-wave wave-two"
          d="M192-8C172 24 171 38 199 53S229 79 246 86S282 64 310 91V-8Z"
        />
        <path
          className="dw-wave wave-three"
          d="M209-8C189 20 190 31 216 45S245 66 259 70S289 54 310 73V-8Z"
        />
      </svg>
      <span className="dw-metric-badge">{icon}</span>
      <div className="dw-metric-text">
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </article>
  )
}
