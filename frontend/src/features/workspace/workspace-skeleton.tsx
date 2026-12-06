import "./workspace-skeleton.css"

export function WorkspaceSkeleton({
  standalone = false,
}: {
  standalone?: boolean
}) {
  return (
    <div
      className={`mint mint-auto dw-workspace-skeleton ${standalone ? "dw-sk-standalone" : ""}`}
      role="status"
      aria-label="Loading workspace data"
      aria-busy="true"
    >
      <span className="dw-sr-only">
        Loading your classes, tasks and study activity
      </span>
      <div className="dw-sk-content" aria-hidden="true">
        <div className="dw-sk-column">
          <div className="dw-sk-next">
            <i />
            <i />
          </div>
          <div className="dw-sk-tiles">
            {[0, 1, 2, 3].map((n) => (
              <i key={n} />
            ))}
          </div>
          {[0, 1].map((card) => (
            <div className="dw-sk-list" key={card}>
              <i />
              {[0, 1, 2].map((n) => (
                <div key={n}>
                  <b />
                  <i />
                  <i />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="dw-sk-column">
          {["progress", "upcoming", "timer"].map((card) => (
            <div className="dw-sk-timer" key={card}>
              <i />
              <i />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
