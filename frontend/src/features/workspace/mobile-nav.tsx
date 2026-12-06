"use client"
import { useEffect, useState } from "react"
import {
  BookOpen,
  CalendarDays,
  Ellipsis,
  GraduationCap,
  LayoutDashboard,
  Leaf,
  ListTodo,
  NotebookPen,
  SlidersHorizontal,
  Timer,
  type LucideIcon,
} from "lucide-react"
import type { Page } from "./model"
import "./mobile-nav.css"

const TABS: { name: Page; icon: LucideIcon }[] = [
  { name: "Today", icon: LayoutDashboard },
  { name: "Plan", icon: CalendarDays },
  { name: "Tasks", icon: ListTodo },
  { name: "Notes", icon: NotebookPen },
]
const MORE: { name: Page; icon: LucideIcon }[] = [
  { name: "Subjects", icon: BookOpen },
  { name: "Marks", icon: GraduationCap },
  { name: "Focus", icon: Timer },
  { name: "Life Track", icon: Leaf },
  { name: "Settings", icon: SlidersHorizontal },
]

/** Phone navigation: a bottom tab bar, with the rest of the pages under More. */
export function MobileNav({
  page,
  openTasks,
  navigate,
  onSettings,
}: {
  page: Page
  openTasks: number
  navigate: (p: Page) => boolean
  onSettings: () => void
}) {
  const [more, setMore] = useState(false)
  useEffect(() => {
    if (!more) return
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMore(false)
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [more])
  const inMore = MORE.some((m) => m.name === page)
  function go(p: Page) {
    if (p === "Settings") {
      setMore(false)
      onSettings()
    } else if (navigate(p)) setMore(false)
  }
  return (
    <>
      {more && (
        <>
          <button
            className="dw-more-backdrop"
            aria-label="Close menu"
            onClick={() => setMore(false)}
          />
          <div className="dw-more-sheet" id="workspace-more" role="menu">
            {MORE.map(({ name, icon: Icon }) => (
              <button
                key={name}
                role="menuitem"
                className={page === name ? "active" : ""}
                aria-current={page === name ? "page" : undefined}
                onClick={() => go(name)}
              >
                <Icon size={20} aria-hidden="true" />
                {name}
              </button>
            ))}
          </div>
        </>
      )}
      <nav className="dw-tabbar" aria-label="Workspace tabs">
        {TABS.map(({ name, icon: Icon }) => (
          <button
            key={name}
            className={page === name && !more ? "active" : ""}
            aria-current={page === name ? "page" : undefined}
            onClick={() => go(name)}
          >
            <span className="dw-tab-icon">
              <Icon size={21} aria-hidden="true" />
              {name === "Tasks" && openTasks > 0 && <small>{openTasks}</small>}
            </span>
            {name}
          </button>
        ))}
        <button
          className={more || inMore ? "active" : ""}
          aria-expanded={more}
          aria-controls="workspace-more"
          onClick={() => setMore(!more)}
        >
          <span className="dw-tab-icon">
            <Ellipsis size={21} aria-hidden="true" />
          </span>
          More
        </button>
      </nav>
    </>
  )
}
