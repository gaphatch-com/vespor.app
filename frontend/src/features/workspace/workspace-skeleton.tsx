import "./workspace-skeleton.css"

export function WorkspaceSkeleton({
  standalone = false,
}: {
  standalone?: boolean
}) {
  return (
    <div
      className={`mint dw-workspace-skeleton ${standalone ? "dw-sk-standalone" : ""}`}
      role="status"
      aria-label="Loading workspace data"
      aria-busy="true"
    >
      <span className="dw-sr-only">
        Loading your classes, tasks and study activity
      </span>
      <div className="dw-sk-heading" aria-hidden="true">
        <i />
        <i />
      </div>
      <div className="dw-sk-metrics" aria-hidden="true">
        {[0, 1, 2, 3].map((n) => (
          <div key={n}>
            <i />
            <i />
            <i />
          </div>
        ))}
      </div>
      <div className="dw-sk-content" aria-hidden="true">
        <div className="dw-sk-chart">
          <i />
          <div>
            {Array.from({ length: 28 }, (_, n) => (
              <b key={n} />
            ))}
          </div>
        </div>
        <div className="dw-sk-calendar">
          <i />
          <div>
            {Array.from({ length: 35 }, (_, n) => (
              <b key={n} />
            ))}
          </div>
        </div>
        <div className="dw-sk-list">
          <i />
          {[0, 1, 2].map((n) => (
            <div key={n}>
              <b />
              <i />
              <i />
            </div>
          ))}
        </div>
        <div className="dw-sk-list">
          <i />
          {[0, 1, 2].map((n) => (
            <div key={n}>
              <b />
              <i />
              <i />
            </div>
          ))}
        </div>
        <div className="dw-sk-timer">
          <i />
          <i />
        </div>
      </div>
    </div>
  )
}
