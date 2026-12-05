import { LayoutDashboard, Menu, Plus, Search, X } from "lucide-react"
import { HeaderStatus } from "./header-status"
import type { Page, Task } from "./model"

export function WorkspaceHeader({
  name,
  page,
  menu,
  tasks,
  onMenu,
  onHome,
  onAdd,
  onSearch,
  onTasks,
}: {
  name: string
  page: Page
  menu: boolean
  tasks: Task[]
  onMenu: () => void
  onHome: () => void
  onAdd: () => void
  onSearch: () => void
  onTasks: () => void
}) {
  return (
    <header className="dw-topbar">
      <div className="dw-header-greeting">
        <strong>{name ? `Hi ${name}` : "Welcome"}</strong>
        <small suppressHydrationWarning>
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "short",
          })}
        </small>
      </div>
      <button
        className="dw-mobile-menu dw-icon"
        aria-label="Open navigation"
        onClick={onMenu}
      >
        {menu ? <X size={20} /> : <Menu size={20} />}
      </button>
      <div className="dw-header-page-pill">
        <button onClick={onHome}>
          <LayoutDashboard size={17} />
          {page === "Today" ? "Home" : page}
        </button>
        <button onClick={onAdd}>
          <Plus size={16} />
          Add tasks
        </button>
      </div>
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
