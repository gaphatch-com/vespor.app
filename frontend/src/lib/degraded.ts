/**
 * Guarded-fetch envelope. 401/404/503 are swallowed into `fallback` (the app
 * must build and run with zero service keys), but the swallow is FLAGGED so
 * surfaces can tell "you have no tasks" apart from "the service is down".
 * Any other non-2xx still throws — that is TanStack Query's isError path.
 */
export type Degradable<T> = { data: T; degraded: boolean }

export async function fetchDegradable<T>(
  url: string,
  fallback: T,
  init?: RequestInit
): Promise<Degradable<T>> {
  const res = await fetch(url, init)
  if (res.status === 401 || res.status === 404 || res.status === 503) {
    return { data: fallback, degraded: true }
  }
  if (!res.ok) throw new Error(`Request failed (${res.status}): ${url}`)
  return { data: (await res.json()) as T, degraded: false }
}
