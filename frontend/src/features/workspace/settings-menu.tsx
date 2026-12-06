"use client"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { useTheme } from "next-themes"
import { SignOutButton } from "@clerk/nextjs"
import {
  ArrowUpRight,
  ChevronUp,
  CircleHelp,
  LogOut,
  Monitor,
  Moon,
  SlidersHorizontal,
  Sun,
} from "lucide-react"

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
]

/** Light / Dark / System, icons only; the names stay as labels. */
export function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  return (
    <div className="dw-theme-switch" role="group" aria-label="Theme">
      {THEMES.map((t) => (
        <button
          key={t.value}
          aria-pressed={theme === t.value}
          aria-label={t.label}
          title={t.label}
          onClick={() => setTheme(t.value)}
        >
          <t.icon size={16} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

export function SettingsMenu({
  name,
  email,
  preview,
  active,
  onSettings,
}: {
  name: string
  email?: string
  preview: boolean
  active: boolean
  onSettings: () => void
}) {
  // Where the popup opens: above the trigger, in viewport coordinates, so a
  // scrolling sidebar on short screens cannot clip it.
  const [anchor, setAnchor] = useState<{
    left: number
    bottom: number
    width: number
  } | null>(null)
  const open = anchor !== null
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    function key(e: KeyboardEvent) {
      if (e.key !== "Escape") return
      setAnchor(null)
      trigger.current?.focus()
    }
    function outside(e: PointerEvent) {
      const target = e.target as Node
      if (!root.current?.contains(target) && !popup.current?.contains(target))
        setAnchor(null)
    }
    window.addEventListener("keydown", key)
    window.addEventListener("pointerdown", outside)
    return () => {
      window.removeEventListener("keydown", key)
      window.removeEventListener("pointerdown", outside)
    }
  }, [open])
  return (
    <div className="dw-settings-menu" ref={root}>
      <button
        ref={trigger}
        className={`dw-settings-trigger ${active ? "active" : ""}`}
        aria-label={`${name || "Account"} menu`}
        aria-expanded={open}
        aria-controls="workspace-settings-popup"
        onClick={() => {
          if (open) return setAnchor(null)
          const box = trigger.current!.getBoundingClientRect()
          // Above the trigger, kept inside the viewport.
          setAnchor({
            left: Math.max(8, Math.min(box.left, window.innerWidth - 220 - 8)),
            bottom: window.innerHeight - box.top + 8,
            width: Math.max(box.width, 220),
          })
        }}
      >
        <span className="dw-avatar" aria-hidden="true">
          {(name || "?").charAt(0).toUpperCase()}
        </span>
        <span>{name || "Account"}</span>
        <ChevronUp
          className="dw-trigger-chevron"
          size={15}
          aria-hidden="true"
        />
      </button>
      {anchor &&
        createPortal(
          <div
            ref={popup}
            className="dw-settings-popup"
            id="workspace-settings-popup"
            style={
              {
                "--popup-left": `${anchor.left}px`,
                "--popup-bottom": `${anchor.bottom}px`,
                "--popup-width": `${anchor.width}px`,
              } as CSSProperties
            }
          >
            <div className="dw-popup-head">
              {preview ? `${name} · Local preview` : email || name}
            </div>
            <ThemeSwitch />
            <button
              autoFocus
              onClick={() => {
                setAnchor(null)
                onSettings()
              }}
            >
              <SlidersHorizontal size={16} />
              Settings
            </button>
            <Link
              href="mailto:hello@vespor.app"
              onClick={() => setAnchor(null)}
            >
              <CircleHelp size={16} />
              Help &amp; feedback
              <ArrowUpRight className="dw-popup-end" size={15} />
            </Link>
            <hr className="dw-popup-sep" />
            {preview ? (
              // The local preview has no session to end; leave for sign-in.
              <Link href="/sign-in" onClick={() => setAnchor(null)}>
                <LogOut size={16} />
                Log out
              </Link>
            ) : (
              <SignOutButton redirectUrl="/sign-in">
                <button>
                  <LogOut size={16} />
                  Log out
                </button>
              </SignOutButton>
            )}
          </div>,
          root.current!.closest(".dw-app")!
        )}
    </div>
  )
}
