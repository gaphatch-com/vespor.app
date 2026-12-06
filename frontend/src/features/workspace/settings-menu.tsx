"use client"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { useTheme } from "next-themes"
import { SignOutButton } from "@clerk/nextjs"
import {
  ArrowUpRight,
  CircleHelp,
  LogOut,
  Monitor,
  Moon,
  Settings,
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
  // Where the popup opens: beside the trigger, in viewport coordinates, so a
  // scrolling sidebar on short screens cannot clip it.
  const [anchor, setAnchor] = useState<{ left: number; bottom: number } | null>(
    null
  )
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
        aria-label="Settings"
        aria-expanded={open}
        aria-controls="workspace-settings-popup"
        onClick={() => {
          if (open) return setAnchor(null)
          const box = trigger.current!.getBoundingClientRect()
          // Beside the trigger on desktop, above it in the narrow drawer.
          setAnchor(
            window.matchMedia("(max-width: 760px)").matches
              ? {
                  left: Math.max(
                    8,
                    Math.min(box.left, window.innerWidth - 220 - 8)
                  ),
                  bottom: window.innerHeight - box.top + 8,
                }
              : {
                  left: box.right + 14,
                  bottom: window.innerHeight - box.bottom,
                }
          )
        }}
      >
        <Settings size={18} />
        <span>Settings</span>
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
            {!preview && (
              <>
                <hr className="dw-popup-sep" />
                <SignOutButton redirectUrl="/sign-in">
                  <button>
                    <LogOut size={16} />
                    Log out
                  </button>
                </SignOutButton>
              </>
            )}
          </div>,
          root.current!.closest(".dw-app")!
        )}
    </div>
  )
}
