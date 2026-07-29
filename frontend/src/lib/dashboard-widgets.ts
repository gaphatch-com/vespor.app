// Canonical widget list for the customizable dashboard (FEAT-117). Kept as a
// plain array + string keys (not a Prisma enum) so a new widget can be added
// here without a migration — a widget with no saved DashboardWidget row
// just falls back to its default order/visibility, computed by mergeLayout.

export const DASHBOARD_WIDGET_KEYS = [
  "stats",
  "verdict",
  "todays-classes",
  "agenda",
  "subjects",
  "study-heatmap",
  "quick-actions",
] as const

export type DashboardWidgetKey = (typeof DASHBOARD_WIDGET_KEYS)[number]

export const DASHBOARD_WIDGET_LABELS: Record<DashboardWidgetKey, string> = {
  stats: "Stat tiles",
  verdict: "Attendance verdict",
  "todays-classes": "Today's classes",
  agenda: "Today's agenda",
  subjects: "Subjects",
  "study-heatmap": "Study activity heatmap",
  "quick-actions": "Quick actions",
}

export type LayoutEntry = {
  key: DashboardWidgetKey
  order: number
  visible: boolean
}

/** The layout a fresh account (or a "reset to default") gets — the same
 * order the dashboard originally shipped in. */
export const DEFAULT_LAYOUT: LayoutEntry[] = DASHBOARD_WIDGET_KEYS.map(
  (key, i) => ({ key, order: i, visible: true })
)

function isWidgetKey(value: string): value is DashboardWidgetKey {
  return (DASHBOARD_WIDGET_KEYS as readonly string[]).includes(value)
}

/**
 * Merges saved rows with the canonical key list: every known widget appears
 * exactly once, sorted by order. A widget the user has never touched (no
 * saved row — e.g. one added to the app after their layout was last saved)
 * defaults to visible, appended after everything the user did save so it
 * doesn't silently jump ahead of a layout they arranged on purpose. Unknown
 * keys in saved data (a widget since removed from the app) are dropped.
 */
export function mergeLayout(
  saved: { key: string; order: number; visible: boolean }[]
): LayoutEntry[] {
  const savedByKey = new Map(
    saved.filter((s) => isWidgetKey(s.key)).map((s) => [s.key as DashboardWidgetKey, s])
  )
  const maxSavedOrder = saved.length > 0 ? Math.max(...saved.map((s) => s.order)) : -1

  let nextOrder = maxSavedOrder + 1
  const merged: LayoutEntry[] = DASHBOARD_WIDGET_KEYS.map((key) => {
    const row = savedByKey.get(key)
    if (row) return { key, order: row.order, visible: row.visible }
    return { key, order: nextOrder++, visible: true }
  })

  return merged.sort((a, b) => a.order - b.order)
}
