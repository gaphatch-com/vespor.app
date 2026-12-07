import { useEffect, useState } from "react"
import { Search } from "lucide-react"
import { HeaderStatus } from "./header-status"
import type { Task } from "./model"

/** The current time, filled in after mount so server and browser agree. */
function HeaderClock() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    const tick = () => setNow(new Date())
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])
  if (!now) return null
  return (
    <time className="dw-header-clock" dateTime={now.toISOString()}>
      {now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
    </time>
  )
}

export function WorkspaceHeader({
  name,
  showGreeting,
  title,
  tasks,
  onSearch,
  onTasks,
}: {
  name: string
  showGreeting: boolean
  title?: string
  tasks: Task[]
  onSearch: () => void
  onTasks: () => void
}) {
  const now = new Date()
  const hour = now.getHours()
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
  return (
    <header className="dw-topbar">
      {showGreeting ? (
        <div className="dw-header-greeting">
          <small suppressHydrationWarning>
            {now.toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "short",
            })}
          </small>
          <strong suppressHydrationWarning>
            {greeting}
            {name && `, ${name}`}
          </strong>
        </div>
      ) : title ? (
        <div className="dw-header-greeting">
          <strong className="dw-header-title">{title}</strong>
        </div>
      ) : (
        <div className="dw-header-greeting" />
      )}
      <button
        className="dw-search"
        aria-label="Search workspace"
        aria-haspopup="dialog"
        onClick={onSearch}
      >
        <Search size={16} />
        <span className="dw-search-placeholder">Search…</span>
        <kbd>⌘ K</kbd>
      </button>
      <HeaderStatus tasks={tasks} onTasks={onTasks} />
      <HeaderClock />
    </header>
  )
}
