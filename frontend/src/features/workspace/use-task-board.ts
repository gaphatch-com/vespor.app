import { useEffect, useRef, useState } from "react"
import { emptyStore, type ListStore } from "./task-lists"
import { api } from "./use-workspace"

const KEY = "vespor-task-lists"

/**
 * Task lists, kept on the account. The preview has no account, so it uses the
 * browser. Nothing is saved until the account's copy has loaded, so a failed
 * load cannot overwrite it.
 */
export function useTaskBoard(preview: boolean) {
  const [store, setStore] = useState<ListStore>(() => {
    if (!preview) return emptyStore
    try {
      return { ...emptyStore, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }
    } catch {
      return emptyStore
    }
  })
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    preview ? "ready" : "loading"
  )
  /** What the server already has, to skip saving it straight back. */
  const synced = useRef(store)

  useEffect(() => {
    if (preview) return
    let live = true
    api<{ data: Partial<ListStore> | null }>("task-board")
      .then(({ data }) => {
        if (!live) return
        const next = { ...emptyStore, ...data }
        synced.current = next
        setStore(next)
        setStatus("ready")
      })
      .catch(() => live && setStatus("failed"))
    return () => {
      live = false
    }
  }, [preview])

  useEffect(() => {
    if (preview) {
      localStorage.setItem(KEY, JSON.stringify(store))
      return
    }
    if (status !== "ready" || store === synced.current) return
    const save = () => {
      synced.current = store
      api("task-board", "PUT", store).catch(() => setStatus("failed"))
    }
    const timer = setTimeout(save, 600)
    return () => {
      clearTimeout(timer)
      // Leaving the page before the delay ends still saves.
      if (synced.current !== store) save()
    }
  }, [store, preview, status])

  return [store, setStore, status] as const
}
