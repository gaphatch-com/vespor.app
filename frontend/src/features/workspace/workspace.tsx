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
  Check,
  ChevronRight,
  CircleHelp,
  Folder,
  GraduationCap,
  LayoutDashboard,
  Leaf,
  ListTodo,
  NotebookPen,
  Plus,
  Settings,
  Timer,
} from "lucide-react"
import { useWorkspace, type Workspace } from "./use-workspace"
import { dayKey, subjectName, weekday, type Entity, type Page } from "./model"
import { AddDialog, Empty, Go, Panel, TaskRow } from "./components"
import {
  FilesView,
  MarksView,
  PlanView,
  SubjectsView,
  TasksView,
} from "./academic-views"
import { NotesView } from "./notes-view"
import {
  FocusCard,
  FocusView,
  HabitList,
  LifeView,
  SettingsView,
} from "./daily-views"
import {
  BackgroundSettings,
  useWorkspaceBackground,
} from "./workspace-background"
import { WorkspaceSearch } from "./workspace-search"
import { WorkspaceHeader } from "./workspace-header"
import { StudyHeatmap } from "./study-heatmap"
import { WidgetStrip } from "./widget-strip"
import { WorkspaceSkeleton } from "./workspace-skeleton"
import { StudyCalendar } from "./study-calendar"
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
  const background = useWorkspaceBackground()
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
      <div
        className="dw-background-image"
        style={
          background.image
            ? { backgroundImage: `url("${background.image}")` }
            : undefined
        }
        aria-hidden="true"
      />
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
          {preview && (
            <div className="dw-preview-note">
              Explore with sample data. Preview records stay in this browser and
              are not synced to an account.
              {process.env.NEXT_PUBLIC_WEB_BETA === "true" && (
                <Link href="/sign-in">
                  Sign in instead <ArrowUpRight size={13} />
                </Link>
              )}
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
                <Today w={w} navigate={navigate} add={setAdd} />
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
              {page === "Settings" && (
                <SettingsView
                  w={w}
                  appearance={<BackgroundSettings background={background} />}
                />
              )}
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
function Today({
  w,
  navigate,
  add,
}: {
  w: Workspace
  navigate: (p: Page) => void
  add: (e: Entity) => void
}) {
  const slots = w.data.slots
    .filter((s) => s.day === weekday())
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
  const tasks = w.data.tasks.filter((t) => !t.completed)
  const weeks = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + i)
    return d
  })
  return (
    <>
      <section className="dw-welcome-band">
        <h1 className="dw-dashboard-title">Today at a glance</h1>
        <WidgetStrip data={w.data} />
      </section>
      <div className="dw-dashboard">
        <div className="dw-dashboard-main">
          <Panel
            className="dw-agenda-panel"
            title="Your agenda"
            aside={<Go onClick={() => navigate("Plan")}>View week</Go>}
          >
            <div className="dw-week-strip">
              {weeks.map((d) => (
                <button
                  key={dayKey(d)}
                  className={dayKey(d) === dayKey() ? "today" : ""}
                  onClick={() => navigate("Plan")}
                >
                  <span>
                    {d.toLocaleDateString("en-IN", { weekday: "short" })}
                  </span>
                  <strong>{d.getDate()}</strong>
                  <i />
                </button>
              ))}
            </div>
            <div className="dw-timeline">
              {slots.length ? (
                slots.map((s, i) => (
                  <div key={s.id} className="dw-timeline-item">
                    <time>
                      {s.startTime}
                      <small>{s.endTime}</small>
                    </time>
                    <div className={`dw-class-block tone-${i % 4}`}>
                      <header>
                        <span>CLASS · {s.room || "Room not added"}</span>
                        <BookOpen size={16} />
                      </header>
                      <h3>{subjectName(w.data, s.subjectId)}</h3>
                      <footer>
                        {w.marks[s.id] ? (
                          <span className="dw-marked">
                            <Check size={13} />
                            {w.marks[s.id].toLowerCase()}
                          </span>
                        ) : (
                          <span>
                            {s.endTime < new Date().toTimeString().slice(0, 5)
                              ? "How did it go?"
                              : "Your attendance, your call"}
                          </span>
                        )}
                        <div>
                          {["PRESENT", "ABSENT", "CANCELLED"].map((status) => (
                            <button
                              className={
                                w.marks[s.id] === status ? "selected" : ""
                              }
                              disabled={w.busy}
                              key={status}
                              aria-label={`Mark ${subjectName(w.data, s.subjectId)} ${status.toLowerCase()}`}
                              onClick={() => void w.mark(s, status)}
                            >
                              {status[0] + status.slice(1).toLowerCase()}
                            </button>
                          ))}
                        </div>
                      </footer>
                    </div>
                  </div>
                ))
              ) : (
                <Empty>No classes today. A little breathing room.</Empty>
              )}
            </div>
          </Panel>
          <Panel
            className="dw-home-subjects"
            title="Your subjects"
            aside={<Go onClick={() => navigate("Subjects")}>All subjects</Go>}
          >
            {w.data.subjects.length ? (
              <div className="dw-subject-shortcuts">
                {w.data.subjects.map((subject) => (
                  <button key={subject.id} onClick={() => navigate("Subjects")}>
                    <span className="dw-subject-shortcut-icon">
                      <BookOpen size={18} />
                    </span>
                    <span>
                      <strong>{subject.name}</strong>
                      <small>
                        {subject.code || "Subject"} ·{" "}
                        {subject.creditHours ?? "—"} credits
                      </small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            ) : (
              <Empty>
                No subjects yet.{" "}
                <button className="dw-link" onClick={() => add("subjects")}>
                  Add your first subject
                </button>
              </Empty>
            )}
          </Panel>
          <Panel
            className="dw-tasks-panel"
            title="Up next"
            aside={<Go onClick={() => navigate("Tasks")}>All tasks</Go>}
          >
            {tasks.length ? (
              tasks
                .slice(0, 4)
                .map((t) => <TaskRow key={t.id} task={t} w={w} />)
            ) : (
              <Empty>You&apos;re all caught up. Enjoy a little space.</Empty>
            )}
            <button className="dw-add-task" onClick={() => add("tasks")}>
              <Plus size={16} />
              Add a task
            </button>
          </Panel>
          <Panel
            className="dw-activity-panel"
            title="Study activity"
            aside={<span className="dw-muted">Last 28 days</span>}
          >
            <StudyHeatmap sessions={w.data.sessions} />
          </Panel>
        </div>
        <aside className="dw-dashboard-rail">
          <StudyCalendar w={w} />
          <FocusCard w={w} compact />
          <Panel
            className="dw-habits-panel"
            title="Daily habits"
            aside={<Leaf size={17} />}
          >
            <HabitList w={w} />
            <button className="dw-add-task" onClick={() => add("habits")}>
              <Plus size={15} />
              Add a habit
            </button>
          </Panel>
          <div className="dw-life-prompt">
            <span className="dw-eyebrow">LIFE TRACK</span>
            <h3>Keep life in balance.</h3>
            <p>Check your habits and keep track of everyday expenses.</p>
            <button onClick={() => navigate("Life Track")}>
              Open Life Track <ArrowRight size={16} />
            </button>
          </div>
          <Link href="mailto:hello@vespor.app" className="dw-feedback">
            Something on your mind?
            <br />
            <strong>
              Help shape Vespor <ArrowUpRight size={13} />
            </strong>
          </Link>
        </aside>
      </div>
    </>
  )
}
