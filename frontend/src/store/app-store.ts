import { create } from "zustand"

/**
 * Admin-panel UI state only.
 *
 * The student app's shell no longer has any: the rail is a fixed width, so the
 * collapse preference — and the `persist` middleware that saved it, and the ⌘B
 * that toggled it — is gone. ⌘B goes back to meaning bold in the note editor.
 *
 * What remains is the admin panel's mobile sheet, which is transient and never
 * persisted. `components/admin/admin-sidebar.tsx` and `admin-topbar.tsx` are
 * the only consumers. The rebuild plan called for deleting this file outright,
 * but the admin panel sits outside every plan's scope, so it stays — trimmed.
 */
interface AppState {
  /** Mobile slide-over sheet (transient, never persisted). */
  sidebarOpen: boolean
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
}

export const useAppStore = create<AppState>()((set) => ({
  sidebarOpen: false,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}))
