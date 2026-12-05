"use client"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { needsOnboarding } from "@/features/onboarding/draft"
import { WingBrandMark } from "@/components/brand/mascot"
import { useUser } from "@clerk/nextjs"
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  Folder,
  GraduationCap,
  LayoutDashboard,
  Leaf,
  ListTodo,
  NotebookPen,
  Settings,
  Timer,
} from "lucide-react"
import { useWorkspace } from "./use-workspace"
import type { Entity, Page } from "./model"
import { AddDialog } from "./components"
import {
  FilesView,
  MarksView,
  PlanView,
  SubjectsView,
  TasksView,
} from "./academic-views"
import { NotesView } from "./notes-view"
import { FocusView, LifeView, SettingsView } from "./daily-views"
import { WorkspaceSearch } from "./workspace-search"
import { WorkspaceHeader } from "./workspace-header"
import { WorkspaceSkeleton } from "./workspace-skeleton"
import { TodayView } from "./today-view"
import "./workspace.css"
import { filesAndAiEnabled } from "@/lib/beta-scope"
const groups = [
  {
    label: "YOUR DAY",
    items: [
      { name: "Today", icon: LayoutDashboard },
      { name: "Plan", icon: CalendarDays },
      { name: "Tasks", icon: ListTodo },
    ],
  },
  {
    label: "YOUR SEMESTER",
    items: [
      { name: "Subjects", icon: BookOpen },
      { name: "Notes", icon: NotebookPen },
      { name: "Files", icon: Folder },
      { name: "Marks", icon: GraduationCap },
    ],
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
    <WorkspaceScreen preview name="Student" />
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
      <div className="mint dw-login-required">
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
    />
  )
}
function WorkspaceScreen({
  preview,
  name,
}: {
  preview: boolean
  name: string
}) {
  const w = useWorkspace(preview)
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
  const [add, setAdd] = useState<Entity | null>(null)
  const [search, setSearch] = useState("")
  const [menu, setMenu] = useState(false)
  const [navExpanded, setNavExpanded] = useState(false)
  const [noteDirty, setNoteDirty] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const contentRef = useRef<HTMLElement>(null)
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === "Escape") {
        setSearch("")
        setMenu(false)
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
    setSearch("")
    setMenu(false)
    contentRef.current?.scrollTo({ top: 0 })
    return true
  }
  const openTasks = w.data.tasks.filter((t) => !t.completed).length
  return (
    <div
      className={`mint dw-app dw-workspace-v3 ${navExpanded ? "dw-nav-expanded" : ""}`}
    >
      <a className="dw-skip" href="#workspace-main">
        Skip to workspace
      </a>
      {menu && (
        <button
          className="dw-nav-backdrop"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={`dw-sidebar ${menu ? "is-open" : ""}`}>
        <button
          type="button"
          className="dw-brand"
          onClick={() => setNavExpanded(!navExpanded)}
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
              {group.items
                .filter(({ name }) => name !== "Files" || filesAndAiEnabled())
                .map(({ name: label, icon: Icon }) => (
                  <button
                    key={label}
                    aria-label={label}
                    onClick={() => navigate(label)}
                    className={page === label ? "active" : ""}
                    aria-current={page === label ? "page" : undefined}
                  >
                    <Icon size={18} />
                    <span>{label}</span>
                    {label === "Tasks" && openTasks > 0 && (
                      <small>{openTasks}</small>
                    )}
                    {label === page && <span className="dw-active-dot" />}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <div className="dw-sidebar-bottom">
          <button
            className={page === "Settings" ? "active" : ""}
            onClick={() => navigate("Settings")}
          >
            <Settings size={18} />
            Settings
          </button>
          <Link href="mailto:hello@vespor.app">
            <CircleHelp size={18} />
            Help &amp; feedback
            <ArrowUpRight size={13} />
          </Link>
          <button className="dw-profile" onClick={() => navigate("Settings")}>
            <span className="dw-avatar">{name.charAt(0)}</span>
            <span>
              <strong>{name}</strong>
              <small>{preview ? "Local preview" : "Student account"}</small>
            </span>
            <ChevronRight size={15} />
          </button>
        </div>
      </aside>
      <div className="dw-body">
        <WorkspaceHeader
          name={name}
          page={page}
          menu={menu}
          tasks={w.data.tasks}
          onMenu={() => setMenu(!menu)}
          onHome={() => navigate("Today")}
          onAdd={() => setAdd("tasks")}
          onSearch={() => setSearchOpen(true)}
          onTasks={() => navigate("Tasks")}
        />
        <main id="workspace-main" className="dw-main" ref={contentRef}>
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
              {page === "Plan" && <PlanView w={w} add={setAdd} />}
              {page === "Subjects" && (
                <SubjectsView
                  w={w}
                  add={setAdd}
                  search={search}
                  onNavigate={navigate}
                />
              )}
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
              {page === "Files" && filesAndAiEnabled() && <FilesView w={w} />}
              {page === "Marks" && <MarksView w={w} />}
              {page === "Focus" && <FocusView w={w} />}
              {page === "Life Track" && <LifeView w={w} add={setAdd} />}
              {page === "Settings" && <SettingsView w={w} />}
            </>
          )}
        </main>
      </div>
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
