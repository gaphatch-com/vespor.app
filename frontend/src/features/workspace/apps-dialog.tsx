"use client"
import { CalendarDays } from "lucide-react"
import { Modal } from "./components"

/** Third-party connections. UI only: no connection backend exists yet. */
export function AppsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Connect apps" onClose={onClose}>
      <ul className="cal-apps">
        <li>
          <CalendarDays size={28} aria-hidden="true" />
          <div>
            <h3>Google Calendar</h3>
            <p>See your Google events on this calendar, read-only.</p>
          </div>
          <button type="button" disabled>
            Coming soon
          </button>
        </li>
      </ul>
    </Modal>
  )
}
