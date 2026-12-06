import { Search } from "lucide-react"
import { HeaderStatus } from "./header-status"
import type { Task } from "./model"

export function WorkspaceHeader({
  name,
  showGreeting,
  tasks,
  onSearch,
  onTasks,
}: {
  name: string
  showGreeting: boolean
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
    </header>
  )
}
