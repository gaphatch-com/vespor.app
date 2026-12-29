"use client"
import { Fragment, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { needsOnboarding } from "@/features/onboarding/draft"
import { WingBrandMark } from "@/components/brand/mascot"
import { useUser } from "@clerk/nextjs"
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  GraduationCap,
  LayoutDashboard,
  Leaf,
  Timer,
} from "lucide-react"
import { useWorkspace } from "./use-workspace"
import type { Entity, Page } from "./model"
import { AddDialog } from "./components"
import { FilesView, MarksView, SubjectsView, TasksView } from "./academic-views"
import { NotesView } from "./notes-view"
import { CalendarView, type CalendarMode } from "./calendar-view"
import { CalendarSubmenu } from "./calendar-submenu"
import { SideRail } from "./side-rail"
import { FocusView, LifeView } from "./daily-views"
import { SettingsDialog } from "./settings-dialog"
import { WorkspaceSearch } from "./workspace-search"
import { WorkspaceHeader } from "./workspace-header"
import { WorkspaceSkeleton } from "./workspace-skeleton"
import { TodayView } from "./today-view"
import { SettingsMenu } from "./settings-menu"
import { MobileNav } from "./mobile-nav"
import { SubjectShell, inSubjectsGroup } from "./subject-tabs"
import "./workspace.css"
import { useGoogleCalendar } from "./use-google-calendar"
import { filesAndAiEnabled } from "@/lib/beta-scope"
const groups = [
  {
    label: "YOUR DAY",
    items: [
      { name: "Today", label: "Home", icon: LayoutDashboard },
      { name: "Calendar", label: "Schedule", icon: CalendarDays },
    ],
  },
  {
    label: "YOUR SEMESTER",
    items: [{ name: "Subjects", icon: BookOpen }],
  },
  {
    label: "MAKE ROOM FOR YOU",
    items: [
      { name: "Focus", icon: Timer },
      { name: "Life Track", icon: Leaf },
    ],
  },
] as const
export function DailyWorkspace({
  hasClerk,
  preview = false,
}: {
  hasClerk: boolean
  preview?: boolean
}) {
  return hasClerk ? (
    preview ? (
      <PersonalizedPreview />
    ) : (
      <AccountWorkspace />
    )
  ) : (
    <WorkspaceScreen preview name="Nisham" />
  )
}
function PersonalizedPreview() {
  const { isLoaded, user } = useUser()
  if (!isLoaded) return <WorkspaceSkeleton standalone />
  return (
    <WorkspaceScreen preview name={user?.firstName || user?.fullName || ""} />
  )
}

function AccountWorkspace() {
  const { isLoaded, isSignedIn, user } = useUser()
  if (!isLoaded) return <WorkspaceSkeleton standalone />
  if (!isSignedIn)
    return (
      <div className="mint mint-auto dw-login-required">
        <h1>Your day starts here.</h1>
        <p>Sign in to open your student workspace.</p>
        <Link className="dw-button" href="/sign-in">
          Sign in <ArrowRight size={17} />
        </Link>
      </div>
    )
  return (
    <WorkspaceScreen
      key={user.id}
      preview={false}
      name={user.firstName || user.fullName || ""}
      email={user.primaryEmailAddress?.emailAddress}
    />
  )
}
const PAGES: Page[] = [
  "Today",
  "Calendar",
  "Plan",
  "Subjects",
  "Tasks",
  "Notes",
  "Files",
  "Marks",
  "Focus",
  "Life Track",
  "Settings",
]

function WorkspaceScreen({
  preview,
  name,
  email,
}: {
  preview: boolean
  name: string
  email?: string
}) {
  const w = useWorkspace(preview)
  const google = useGoogleCalendar()
  const router = useRouter()
  // /onboarding is still retired outside development (next.config.mjs), so
  // invited users in production must stay in the workspace.
  const sendToOnboarding =
    process.env.NODE_ENV === "development" &&
    needsOnboarding({
      preview,
      subjectsLoaded: w.subjectsLoaded,
      count: w.data.subjects.length,
    })
  useEffect(() => {
    if (sendToOnboarding) router.replace("/onboarding")
  }, [sendToOnboarding, router])
  const [page, setPage] = useState<Page>("Today")
  // A refresh reopens the page you were on.
  useEffect(() => {
    const saved = localStorage.getItem("vespor-page") as Page | null
    if (saved && PAGES.includes(saved)) setPage(saved)
  }, [])
  const [calendarMode, setCalendarMode] = useState<"calendar" | "tasks">(
    "calendar"
  )
  const [add, setAdd] = useState<Entity | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [navExpanded, setNavExpanded] = useState(false)
  const [noteDirty, setNoteDirty] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  // The sidebar reopens as you left it; first visit, wide screens start open.
  useEffect(() => {
    const saved = localStorage.getItem("vespor-nav")
    if (saved) setNavExpanded(saved === "open")
    else if (window.innerWidth >= 1200) setNavExpanded(true)
  }, [])
  function toggleNav() {
    const next = !navExpanded
    setNavExpanded(next)
    localStorage.setItem("vespor-nav", next ? "open" : "closed")
  }
  const contentRef = useRef<HTMLElement>(null)
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === "Escape") {
        setSearch("")
      }
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [])
  function navigate(p: Page) {
    if (
      p !== page &&
      noteDirty &&
      !window.confirm("Leave without saving your note?")
    )
      return false
    setPage(p)
    localStorage.setItem("vespor-page", p)
    setSearch("")
    contentRef.current?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
    return true
  }
  // The timetable is its own page so a refresh reopens it.
  const shownMode: CalendarMode = page === "Plan" ? "timetable" : calendarMode
  function showCalendar(mode: CalendarMode) {
    if (mode === "timetable") return void navigate("Plan")
    if (navigate("Calendar")) setCalendarMode(mode)
  }
  const openTasks = w.data.tasks.filter((t) => !t.completed).length
  // Subjects stays lit for every page filed under it.
  const isActive = (label: string) =>
    label === "Subjects"
      ? inSubjectsGroup(page)
      : label === page || (label === "Calendar" && page === "Plan")
  return (
    <div
      className={`mint mint-auto dw-app dw-workspace-v3 ${navExpanded ? "dw-nav-expanded" : ""}`}
    >
      <a className="dw-skip" href="#workspace-main">
        Skip to workspace
      </a>
      <aside className="dw-sidebar">
        <button
          type="button"
          className="dw-brand"
          onClick={toggleNav}
          aria-label={navExpanded ? "Close sidebar" : "Open sidebar"}
          aria-expanded={navExpanded}
          aria-controls="workspace-navigation"
        >
          <WingBrandMark />
          <span className="dw-logo-tooltip" aria-hidden="true">
            {navExpanded ? "Close sidebar" : "Open sidebar"}
          </span>
        </button>
        <div className="dw-space-switch">
          <span className="dw-space-icon">
            <GraduationCap size={20} />
          </span>
          <div>
            <strong>My workspace</strong>
            <small>Student workspace</small>
          </div>
        </div>
        <nav id="workspace-navigation" aria-label="Workspace">
          {groups.map((group) => (
            <div className="dw-nav-group" key={group.label}>
              <span className="dw-eyebrow">{group.label}</span>
              {group.items.map((item) => {
                const { name: label, icon: Icon } = item
                const shown = "label" in item ? item.label : label
                return (
                  <Fragment key={label}>
                    <button
                      aria-label={shown}
                      onClick={() =>
                        label === "Calendar"
                          ? showCalendar("calendar")
                          : navigate(label)
                      }
                      className={isActive(label) ? "active" : ""}
                      aria-current={isActive(label) ? "page" : undefined}
                    >
                      <Icon size={18} />
                      <span>{shown}</span>
                      {label === "Subjects" && openTasks > 0 && (
                        <small>{openTasks}</small>
                      )}
                      {isActive(label) && <span className="dw-active-dot" />}
                    </button>
                    {label === "Calendar" && isActive(label) && (
                      <CalendarSubmenu mode={shownMode} onMode={showCalendar} />
                    )}
                  </Fragment>
                )
              })}
            </div>
          ))}
        </nav>
        <div className="dw-sidebar-bottom">
          <SettingsMenu
            name={name}
            email={email}
            preview={preview}
            active={settingsOpen}
            onSettings={() => setSettingsOpen(true)}
          />
        </div>
      </aside>
      <div className="dw-body">
        {inSubjectsGroup(page) ||
        page === "Calendar" ||
        page === "Plan" ? null : (
          <WorkspaceHeader
            name={name}
            showGreeting={page === "Today"}
            title={page === "Focus" || page === "Life Track" ? page : undefined}
            tasks={w.data.tasks}
            onSearch={() => setSearchOpen(true)}
            onTasks={() => navigate("Tasks")}
          />
        )}
        <main id="workspace-main" className="dw-main" ref={contentRef}>
          {inSubjectsGroup(page) && page !== "Subjects" && (
            <div className="sx-corner">
              <WorkspaceHeader
                name={name}
                showGreeting={false}
                tasks={w.data.tasks}
                onSearch={() => setSearchOpen(true)}
                onTasks={() => navigate("Tasks")}
              />
            </div>
          )}
          {(w.busy || w.saved) && (
            <div className="dw-save-status" role="status">
              {w.busy ? "Saving…" : w.saved}
            </div>
          )}
          {w.error && (
            <div className="dw-inline-error" role="alert">
              <span>{w.error}</span>
              <button
                onClick={() => {
                  w.setError("")
                  void w.load()
                }}
              >
                Reload
              </button>
            </div>
          )}
          {!w.ready ? (
            <WorkspaceSkeleton />
          ) : (
            <>
              {page === "Today" && (
                <TodayView w={w} navigate={navigate} add={setAdd} />
              )}
              {inSubjectsGroup(page) && page !== "Subjects" && (
                <SubjectShell page={page} w={w} navigate={navigate}>
                  {page === "Tasks" && (
                    <TasksView w={w} add={setAdd} search={search} />
                  )}
                  {page === "Notes" && (
                    <NotesView
                      w={w}
                      add={setAdd}
                      search={search}
                      onDirtyChange={setNoteDirty}
                    />
                  )}
                  {page === "Files" && filesAndAiEnabled() && (
                    <FilesView w={w} />
                  )}
                  {page === "Marks" && <MarksView w={w} />}
                </SubjectShell>
              )}
              {page === "Subjects" && (
                <SubjectsView
                  w={w}
                  add={setAdd}
                  search={search}
                  onNavigate={navigate}
                  corner={
                    <WorkspaceHeader
                      name={name}
                      showGreeting={false}
                      tasks={w.data.tasks}
                      onSearch={() => setSearchOpen(true)}
                      onTasks={() => navigate("Tasks")}
                    />
                  }
                />
              )}
              {(page === "Calendar" || page === "Plan") && (
                <CalendarView
                  mode={shownMode}
                  onMode={showCalendar}
                  w={w}
                  google={google}
                  onNavigate={navigate}
                  corner={
                    <WorkspaceHeader
                      name={name}
                      showGreeting={false}
                      tasks={w.data.tasks}
                      onSearch={() => setSearchOpen(true)}
                      onTasks={() => navigate("Tasks")}
                    />
                  }
                />
              )}
              {page === "Focus" && <FocusView w={w} />}
              {page === "Life Track" && <LifeView w={w} add={setAdd} />}
            </>
          )}
        </main>
      </div>
      {page !== "Calendar" && page !== "Plan" && (
        <SideRail w={w} google={google} onNavigate={navigate} />
      )}
      <MobileNav
        page={page}
        openTasks={openTasks}
        navigate={navigate}
        onSettings={() => setSettingsOpen(true)}
        name={name}
        preview={preview}
      />
      {settingsOpen && (
        <SettingsDialog
          name={name}
          preview={preview}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {searchOpen && (
        <WorkspaceSearch
          data={w.data}
          ready={w.ready}
          onClose={() => setSearchOpen(false)}
          onSelect={(target, query) => {
            if (
              target === page &&
              noteDirty &&
              !window.confirm("Leave without saving your note?")
            )
              return
            if (navigate(target)) {
              setSearch(query)
              setSearchOpen(false)
            }
          }}
        />
      )}
      {add && <AddDialog kind={add} w={w} onClose={() => setAdd(null)} />}
    </div>
  )
}
