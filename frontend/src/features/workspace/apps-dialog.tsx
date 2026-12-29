"use client"
import { useState } from "react"
import { CalendarDays } from "lucide-react"
import { Modal } from "./components"
import { CONNECT_URL, type GoogleCalendar } from "./use-google-calendar"

/** Third-party connections. */
export function AppsDialog({
  google,
  failed,
  onClose,
}: {
  google: GoogleCalendar
  /** The last attempt to connect did not finish. */
  failed: boolean
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState("")

  async function disconnect() {
    setBusy(true)
    setFailure("")
    if (!(await google.disconnect()))
      setFailure("Couldn't disconnect. Try again.")
    setBusy(false)
  }

  return (
    <Modal title="Connect apps" onClose={onClose}>
      <ul className="cal-apps">
        <li>
          <CalendarDays size={28} aria-hidden="true" />
          <div>
            <h3>Google Calendar</h3>
            <p>
              {google.connected
                ? "Connected. Your Google events show on this calendar."
                : "See your Google events on this calendar, read-only."}
            </p>
          </div>
          {google.connected ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void disconnect()}
            >
              Disconnect
            </button>
          ) : (
            // A full page load: the route redirects to Google.
            <a className="dw-button" href={CONNECT_URL}>
              Connect
            </a>
          )}
        </li>
      </ul>
      {(failure || (failed && !google.connected)) && (
        <p role="alert">{failure || "Google Calendar was not connected."}</p>
      )}
    </Modal>
  )
}
