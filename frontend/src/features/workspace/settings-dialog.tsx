"use client"
import { useEffect, useRef, useState } from "react"
import {
  Bell,
  Database,
  GraduationCap,
  Palette,
  Search,
  User,
  X,
  type LucideIcon,
} from "lucide-react"
import { AccountTab, NotificationsTab, Row } from "./profile-tabs"
import { ThemeSwitch } from "./settings-menu"
import "./settings-dialog.css"

type Tab = "Account" | "Notifications" | "Appearance" | "Data" | "Academic"
const TABS: { name: Tab; icon: LucideIcon }[] = [
  { name: "Account", icon: User },
  { name: "Notifications", icon: Bell },
  { name: "Appearance", icon: Palette },
  { name: "Data", icon: Database },
  { name: "Academic", icon: GraduationCap },
]

/** Settings as one large dialog: a tab list on the left, the tab on the right. */
export function SettingsDialog({
  name,
  preview,
  onClose,
}: {
  name: string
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
          {tab === "Account" && <AccountTab name={name} preview={preview} />}
          {tab === "Notifications" && <NotificationsTab preview={preview} />}
          {tab === "Appearance" && (
            <>
              <h3 className="sd-title">Appearance</h3>
              <Row title="Theme" hint="Light, dark, or follow your device.">
                <ThemeSwitch />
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
                hint={
                  preview
                    ? "Sample academic data is stored separately in this browser. It is not synced to a student account."
                    : "Workspace changes use the existing authenticated APIs. Failed saves are reported rather than shown as successful."
                }
              />
              <Row
                title="Your data stays yours"
                hint={
                  preview
                    ? "Preview file bytes last for the current tab only. Other preview records can persist in browser storage."
                    : "Private file access is checked by the server. Registration, trial entitlements and full beta release acceptance remain separate work."
                }
              />
            </>
          )}
          {tab === "Academic" && (
            <>
              <h3 className="sd-title">Academic</h3>
              <Row
                title="Trial & academic rules"
                hint="No new plan limits or trial benefits are claimed by this interface. Confirm your institution's grading and attendance policies."
              />
            </>
          )}
        </section>
      </div>
    </dialog>
  )
}
