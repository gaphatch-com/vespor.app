import { dayKey, type Session } from "./model"

export function StudyHeatmap({ sessions }: { sessions: Session[] }) {
  const days = Array.from({ length: 28 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - 27 + i)
    const key = dayKey(date)
    const minutes = sessions
      .filter((s) => s.date.slice(0, 10) === key)
      .reduce((sum, s) => sum + s.minutes, 0)
    return {
      key,
      minutes,
      level: minutes >= 90 ? 4 : minutes >= 50 ? 3 : minutes > 0 ? 2 : 0,
    }
  })
  return (
    <div className="dw-study-heatmap">
      <div
        className="dw-heatmap-bar"
        aria-label="Focused minutes over the last 28 days"
      >
        {days.map((day) => (
          <span
            key={day.key}
            className={`heat-level-${day.level}`}
            role="img"
            aria-label={`${day.key}: ${day.minutes} minutes`}
            title={`${day.key}: ${day.minutes} minutes`}
          />
        ))}
      </div>
      <footer>
        <span>
          {days.filter((day) => day.minutes > 0).length} study days ·{" "}
          {days.reduce((sum, day) => sum + day.minutes, 0)} minutes
        </span>
        <div aria-hidden="true">
          Less
          <i className="heat-level-0" />
          <i className="heat-level-2" />
          <i className="heat-level-3" />
          <i className="heat-level-4" />
          More
        </div>
      </footer>
    </div>
  )
}
