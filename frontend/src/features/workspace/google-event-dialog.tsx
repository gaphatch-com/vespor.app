"use client"
import { AlignLeft, ExternalLink, MapPin, X } from "lucide-react"
import type { CalEvent } from "./calendar"
import { usePopover } from "./use-popover"

/** Details of a Google event. Read-only: it is edited in Google Calendar. */
export function GoogleEventDialog({
  event,
  anchor,
  onClose,
}: {
  event: CalEvent
  anchor: DOMRect
  onClose: () => void
}) {
  const ref = usePopover(anchor)
  const day = new Date(`${event.date}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
  // Google descriptions can carry HTML; show the words only.
  const note = event.description?.replace(/<[^>]*>/g, " ").trim()
  return (
    <dialog
      ref={ref}
      className="dw-dialog cal-pop"
      aria-labelledby="cal-google-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="cal-pop-body">
        <div className="cal-pop-actions">
          <button
            type="button"
            className="dw-icon"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        <div className="cal-pop-head">
          <i className="cal-pop-swatch is-google" />
          <div>
            <h2 id="cal-google-title">{event.title}</h2>
            <p>
              {day}
              {event.start ? `, ${event.start} – ${event.end}` : ", all day"}
            </p>
            <p>Google Calendar</p>
          </div>
        </div>
        <ul className="cal-pop-meta">
          {event.room && (
            <li>
              <MapPin size={18} aria-hidden="true" />
              {event.room}
            </li>
          )}
          {note && (
            <li>
              <AlignLeft size={18} aria-hidden="true" />
              <p className="cal-google-note">{note}</p>
            </li>
          )}
          {event.url && (
            <li>
              <ExternalLink size={18} aria-hidden="true" />
              <a href={event.url} target="_blank" rel="noopener noreferrer">
                Open in Google Calendar
              </a>
            </li>
          )}
        </ul>
      </div>
    </dialog>
  )
}
