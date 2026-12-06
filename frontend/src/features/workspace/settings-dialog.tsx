"use client"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { SignOutButton } from "@clerk/nextjs"
import {
  Database,
  GraduationCap,
  Palette,
  Search,
  User,
  X,
  type LucideIcon,
} from "lucide-react"
import { DeleteAccountRow } from "./delete-account-row"
import { ThemeSwitch } from "./settings-menu"
import "./settings-dialog.css"

type Tab = "Account" | "Appearance" | "Data" | "Academic"
const TABS: { name: Tab; icon: LucideIcon }[] = [
  { name: "Account", icon: User },
  { name: "Appearance", icon: Palette },
  { name: "Data", icon: Database },
  { name: "Academic", icon: GraduationCap },
]

function Row({
  title,
  children,
  end,
}: {
  title: string
  children?: ReactNode
  end?: ReactNode
}) {
  return (
    <div className="sd-row">
      <div>
        <h3>{title}</h3>
        {children && <p>{children}</p>}
      </div>
      {end}
    </div>
  )
}

/** Settings as one large dialog: a tab list on the left, the tab on the right. */
export function SettingsDialog({
  name,
  email,
  preview,
  onClose,
}: {
  name: string
  email?: string
  preview: boolean
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [tab, setTab] = useState<Tab>("Account")
  const [query, setQuery] = useState("")
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  const tabs = TABS.filter((t) =>
    t.name.toLowerCase().includes(query.trim().toLowerCase())
  )
  return (
    <dialog
      ref={ref}
      className="sd"
      aria-label="Settings"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <header className="sd-head">
        <h2>Settings</h2>
        <button
          className="sd-close"
          aria-label="Close settings"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </header>
      <div className="sd-body">
        <aside className="sd-side">
          <label className="sd-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search"
              aria-label="Search settings"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <nav aria-label="Settings sections">
            {tabs.map(({ name: label, icon: Icon }) => (
              <button
                key={label}
                className={tab === label ? "active" : ""}
                aria-current={tab === label ? "page" : undefined}
                onClick={() => setTab(label)}
              >
                <Icon size={17} aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>
        </aside>
        <section className="sd-main">
          {tab === "Account" && (
            <>
              <h3 className="sd-title">Profile</h3>
              <Row
                title="Name"
                end={<span className="sd-value">{name || "Student"}</span>}
              />
              <Row
                title="Email"
                end={
                  <span className="sd-value">
                    {preview ? "Local preview" : email || "—"}
                  </span>
                }
              />
              {!preview && (
                <>
                  <h3 className="sd-title">Session</h3>
                  <Row
                    title="Log out"
                    end={
                      <SignOutButton redirectUrl="/sign-in">
                        <button className="sd-button">Log out</button>
                      </SignOutButton>
                    }
                  />
                  <DeleteAccountRow />
                </>
              )}
            </>
          )}
          {tab === "Appearance" && (
            <>
              <h3 className="sd-title">Appearance</h3>
              <Row title="Theme" end={<ThemeSwitch />}>
                Light, dark, or follow your device.
              </Row>
            </>
          )}
          {tab === "Data" && (
            <>
              <h3 className="sd-title">Data</h3>
              <Row
                title={
                  preview ? "Device-only design preview" : "Connected account"
                }
              >
                {preview
                  ? "Sample academic data is stored separately in this browser. It is not synced to a student account."
                  : "Workspace changes use the existing authenticated APIs. Failed saves are reported rather than shown as successful."}
              </Row>
              <Row title="Your data stays yours">
                {preview
                  ? "Preview file bytes last for the current tab only. Other preview records can persist in browser storage."
                  : "Private file access is checked by the server. Registration, trial entitlements and full beta release acceptance remain separate work."}
              </Row>
            </>
          )}
          {tab === "Academic" && (
            <>
              <h3 className="sd-title">Academic</h3>
              <Row title="Trial &amp; academic rules">
                No new plan limits or trial benefits are claimed by this
                interface. Confirm your institution&apos;s grading and
                attendance policies.
              </Row>
            </>
          )}
        </section>
      </div>
    </dialog>
  )
}
