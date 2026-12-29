"use client"
import { useCallback, useEffect, useState } from "react"
import type { GoogleEvent } from "@/lib/integrations/google-calendar"
import { addDays, monthGrid, startOfWeek, type CalView } from "./calendar"

const BASE = "/api/integrations/google-calendar"
export const CONNECT_URL = `${BASE}/connect`

/** The instants a view shows, as the events route wants them. */
export function visibleRange(anchor: Date, view: CalView) {
  const first =
    view === "Month"
      ? monthGrid(anchor)[0]
      : view === "Week"
        ? startOfWeek(anchor)
        : new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate())
  const days = view === "Month" ? 42 : view === "Week" ? 7 : 1
  return {
    from: first.toISOString(),
    to: addDays(first, days).toISOString(),
  }
}

/**
 * The student's Google connection, shared by the Apps window and the calendar.
 * Any failure to read the status leaves the feature hidden.
 */
export function useGoogleCalendar() {
  const [enabled, setEnabled] = useState(false)
  const [connected, setConnected] = useState(false)
  // How the trip to Google's consent screen ended. Held here, not in the side
  // rail, which remounts when the saved page is restored.
  const [result, setResult] = useState<string | null>(null)

  useEffect(() => {
    const url = new URL(window.location.href)
    const value = url.searchParams.get("google")
    if (!value) return
    url.searchParams.delete("google")
    window.history.replaceState(window.history.state, "", url)
    setResult(value)
  }, [])

  useEffect(() => {
    let live = true
    fetch(BASE)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!live || !data) return
        setEnabled(Boolean(data.enabled))
        setConnected(Boolean(data.connected))
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])

  /** False when Google did not confirm; the connection is then kept. */
  const disconnect = useCallback(async () => {
    const res = await fetch(BASE, { method: "DELETE" }).catch(() => null)
    if (!res?.ok) return false
    setConnected(false)
    return true
  }, [])

  const clearResult = useCallback(() => setResult(null), [])

  return {
    enabled,
    connected,
    setConnected,
    disconnect,
    result,
    clearResult,
  }
}

export type GoogleCalendar = ReturnType<typeof useGoogleCalendar>

/** The connected student's events in view. */
export function useGoogleEvents(
  { connected, setConnected }: GoogleCalendar,
  range: { from: string; to: string } | null
) {
  const [events, setEvents] = useState<GoogleEvent[]>([])
  const [error, setError] = useState("")
  const from = range?.from
  const to = range?.to

  useEffect(() => {
    if (!connected || !from || !to) return
    let live = true
    setError("")
    fetch(`${BASE}/events?${new URLSearchParams({ from, to })}`)
      .then(async (res) => {
        if (!res.ok) throw new Error()
        const data = await res.json()
        if (!live) return
        setConnected(Boolean(data.connected))
        setEvents(data.events)
      })
      .catch(() => {
        if (!live) return
        setEvents([])
        setError("Couldn't load your Google Calendar events.")
      })
    return () => {
      live = false
    }
  }, [connected, setConnected, from, to])

  // Nothing of Google's stays on screen after a disconnect.
  return connected ? { events, error } : { events: [], error: "" }
}
