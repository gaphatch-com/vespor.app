import { create } from "zustand"
import { persist } from "zustand/middleware"

interface AppState {
  /** Mobile slide-over sheet (transient, never persisted). */
  sidebarOpen: boolean
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  /**
   * Desktop rail collapsed to a 64px icon strip (persisted preference).
   * This replaced the old fully-hidden mode: a rail keeps every destination
   * one click away and the tooltips keep it self-explanatory, whereas a
   * hidden sidebar made navigation a two-step (reveal, then click) for no
   * saved space a content column actually used. Toggled from the topbar or ⌘B.
   */
  sidebarCollapsed: boolean
  toggleSidebarCollapsed: () => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      sidebarOpen: false,
      toggleSidebar: () =>
        set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      sidebarCollapsed: false,
      toggleSidebarCollapsed: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    }),
    {
      name: "vespor-app-ui",
      // Only the desktop preference persists; the mobile sheet is transient.
      // (An old `sidebarHidden` key may linger in storage from the previous
      // hide feature — zustand's merge simply ignores it.)
      partialize: (state) => ({ sidebarCollapsed: state.sidebarCollapsed }),
      // Rehydrate manually after mount (AppShell) so SSR and the first client
      // render agree and React doesn't warn about a hydration mismatch.
      skipHydration: true,
    }
  )
)
