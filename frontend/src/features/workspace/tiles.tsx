import type { LucideIcon } from "lucide-react"
import "./today-view.css"

export type Tile = {
  label: string
  value: string
  icon: LucideIcon
  tone: "mint" | "butter" | "sky" | "coral"
  fill?: number
}

export function Tiles({ items }: { items: Tile[] }) {
  return (
    <ul className="td-tiles">
      {items.map((tile) => (
        <li key={tile.label} className={`td-tone-${tile.tone}`}>
          <span className="td-tile-icon">
            <tile.icon size={18} aria-hidden="true" />
          </span>
          <strong>{tile.value}</strong>
          <span>{tile.label}</span>
          {tile.fill !== undefined && (
            <span className="td-bar" aria-hidden="true">
              <i style={{ width: `${Math.min(100, tile.fill)}%` }} />
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}
