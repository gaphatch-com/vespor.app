const DAYS = [
  {
    day: "Mon",
    classes: [
      { time: "09:00", name: "Data Structures", room: "LH-2" },
      { time: "11:00", name: "Mathematics III", room: "LH-1" },
    ],
  },
  {
    day: "Tue",
    classes: [
      { time: "10:00", name: "Operating Systems", room: "LH-4" },
      { time: "14:00", name: "DBMS Lab", room: "Lab 2" },
    ],
  },
  {
    day: "Wed",
    classes: [
      { time: "09:00", name: "Mathematics III", room: "LH-1" },
      { time: "12:00", name: "Data Structures", room: "LH-2" },
    ],
  },
  {
    day: "Thu",
    classes: [
      { time: "09:00", name: "Data Structures", room: "LH-2" },
      { time: "10:30", name: "Operating Systems", room: "LH-4" },
    ],
  },
  {
    day: "Fri",
    classes: [
      { time: "10:00", name: "Mathematics III", room: "LH-1" },
      { time: "13:00", name: "DBMS Lab", room: "Lab 2" },
    ],
  },
]

export function TimetablePreview() {
  return (
    <div className="overflow-hidden rounded-xl border border-m-line bg-m-surface">
      <div className="flex items-center justify-between gap-4 border-b border-m-line px-5 py-5">
        <h3 className="text-lg">Weekly timetable</h3>
        <span className="text-xs text-m-ink-muted">Example week</span>
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[560px] grid-cols-5 divide-x divide-m-line">
          {DAYS.map(({ day, classes }) => (
            <div key={day} className="min-w-0 p-3">
              <p className="mb-5 text-center text-xs font-semibold text-m-ink-muted">
                {day}
              </p>
              <div className="space-y-4">
                {classes.map((item, index) => (
                  <div
                    key={item.time}
                    className={
                      index
                        ? "min-h-32 rounded-md border border-m-line bg-m-bg p-3"
                        : "min-h-32 rounded-md border border-m-mint/15 bg-m-mint/5 p-3"
                    }
                  >
                    <p className="font-mono text-[10px] text-m-mint-deep">
                      {item.time}
                    </p>
                    <p className="mt-3 text-xs font-medium leading-relaxed">
                      {item.name}
                    </p>
                    <p className="mt-2 text-[10px] text-m-ink-muted">
                      {item.room}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="border-t border-m-line px-5 py-4 text-xs text-m-ink-muted">
        Your classes, rooms and free time in one view.
      </p>
    </div>
  )
}
