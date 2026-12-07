"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { SignOutButton } from "@clerk/nextjs"
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  CalendarDays,
  CircleHelp,
  Ellipsis,
  LayoutDashboard,
  Leaf,
  LogOut,
  SlidersHorizontal,
  Timer,
  type LucideIcon,
} from "lucide-react"
import type { Page } from "./model"
import { HELP_LINKS, ThemeSwitch } from "./settings-menu"
import { inSubjectsGroup } from "./subject-tabs"
import "./mobile-nav.css"

const TABS: { name: Page; icon: LucideIcon }[] = [
  { name: "Today", icon: LayoutDashboard },
  { name: "Calendar", icon: CalendarDays },
  { name: "Subjects", icon: BookOpen },
  { name: "Focus", icon: Timer },
  { name: "Life Track", icon: Leaf },
]

/** Phone navigation: a bottom tab bar, with the rest of the pages under More. */
export function MobileNav({
  page,
  openTasks,
  navigate,
  onSettings,
  name,
  preview,
}: {
  page: Page
  openTasks: number
  navigate: (p: Page) => boolean
  onSettings: () => void
  name: string
  preview: boolean
}) {
  const [more, setMore] = useState(false)
  const [help, setHelp] = useState(false)
  useEffect(() => {
    if (!more) return
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMore(false)
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [more])
  useEffect(() => {
    if (!more) setHelp(false)
  }, [more])
  const isOn = (p: Page) =>
    p === "Subjects"
      ? inSubjectsGroup(page)
      : p === page || (p === "Calendar" && page === "Plan")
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
            <span className="dw-sheet-handle" aria-hidden="true" />
            <div className="dw-sheet-head">
              {preview ? `${name} · Local preview` : name || "Account"}
            </div>
            <hr className="dw-sheet-sep" />
            <ThemeSwitch />
            <button role="menuitem" onClick={() => go("Settings")}>
              <SlidersHorizontal size={20} aria-hidden="true" />
              Settings
            </button>
            <button
              role="menuitem"
              aria-expanded={help}
              onClick={() => setHelp(!help)}
            >
              <CircleHelp size={20} aria-hidden="true" />
              Help
              <ChevronRight
                className={`dw-sheet-end ${help ? "open" : ""}`}
                size={18}
                aria-hidden="true"
              />
            </button>
            {help && (
              <div className="dw-sheet-sub">
                {HELP_LINKS.flat().map(({ label, href, external }) => (
                  <Link
                    key={label}
                    href={href}
                    role="menuitem"
                    target={external ? "_blank" : undefined}
                    rel={external ? "noopener noreferrer" : undefined}
                    onClick={() => setMore(false)}
                  >
                    {label}
                    {external && (
                      <ArrowUpRight className="dw-sheet-end" size={16} />
                    )}
                  </Link>
                ))}
              </div>
            )}
            <hr className="dw-sheet-sep" />
            {preview ? (
              <Link
                href="/sign-in"
                role="menuitem"
                onClick={() => setMore(false)}
              >
                <LogOut size={20} aria-hidden="true" />
                Log out
              </Link>
            ) : (
              <SignOutButton redirectUrl="/sign-in">
                <button role="menuitem">
                  <LogOut size={20} aria-hidden="true" />
                  Log out
                </button>
              </SignOutButton>
            )}
          </div>
        </>
      )}
      <nav className="dw-tabbar" aria-label="Workspace tabs">
        {TABS.map(({ name, icon: Icon }) => (
          <button
            key={name}
            className={isOn(name) && !more ? "active" : ""}
            aria-current={isOn(name) ? "page" : undefined}
            onClick={() => go(name)}
          >
            <span className="dw-tab-icon">
              <Icon size={21} aria-hidden="true" />

              {name === "Subjects" && openTasks > 0 && (
                <small>{openTasks}</small>
              )}
            </span>
            {name === "Today"
              ? "Home"
              : name === "Calendar"
                ? "Schedule"
                : name}
          </button>
        ))}
        <button
          className={more ? "active" : ""}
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
