import { Menu, Search, X } from "lucide-react"
import { HeaderStatus } from "./header-status"
import type { Task } from "./model"

export function WorkspaceHeader({
  name,
  menu,
  tasks,
  onMenu,
  onSearch,
  onTasks,
}: {
  name: string
  menu: boolean
  tasks: Task[]
  onMenu: () => void
  onSearch: () => void
  onTasks: () => void
}) {
  const now = new Date()
  const hour = now.getHours()
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
  return (
    <header className="dw-topbar">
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
      <button
        className="dw-mobile-menu dw-icon"
        aria-label="Open navigation"
        onClick={onMenu}
      >
        {menu ? <X size={20} /> : <Menu size={20} />}
      </button>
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
