import { create } from "zustand"
import { persist } from "zustand/middleware"

interface AppState {
  /** Mobile slide-over sheet (transient, never persisted). */
  sidebarOpen: boolean
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  /** Desktop rail visibility (persisted user preference). */
  sidebarHidden: boolean
  toggleSidebarHidden: () => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      sidebarOpen: false,
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      sidebarHidden: false,
      toggleSidebarHidden: () =>
        set((state) => ({ sidebarHidden: !state.sidebarHidden })),
    }),
    {
      name: "vespor-app-ui",
      // Only the desktop preference persists; the mobile sheet is transient.
      partialize: (state) => ({ sidebarHidden: state.sidebarHidden }),
      // Rehydrate manually after mount (AppShell) so SSR and the first client
      // render agree and React doesn't warn about a hydration mismatch.
      skipHydration: true,
    }
  )
)
