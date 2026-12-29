import { describe, expect, it } from "vitest"
import {
  classIsDue,
  effectiveLead,
  localMinutes,
  parseHm,
  planReminders,
  taskIsDue,
  type PlanInput,
} from "@/lib/notifications/reminders"

// 2026-09-30 10:00 in Asia/Kolkata (UTC+5:30)
const NOW = new Date("2026-09-30T04:30:00Z")

const slot = (over: Partial<PlanInput["slots"][number]> = {}) => ({
  id: "slot1",
  startTime: "10:30",
  endTime: "11:30",
  room: null,
  subjectId: "sub1",
  subjectName: "Data Structures",
  cancelled: false,
  ...over,
})

function input(over: Partial<PlanInput> = {}): PlanInput {
  return {
    now: NOW,
    timezone: "Asia/Kolkata",
    prefs: {
      pushEnabled: true,
      taskReminders: true,
      attendanceAlerts: true,
      reminderLeadMinutes: 60,
    },
    slots: [],
    tasks: [],
    criticalSubjects: new Map(),
    ...over,
  }
}

describe("time helpers", () => {
  it("parseHm returns minutes since midnight", () => {
    expect(parseHm("00:00")).toBe(0)
    expect(parseHm("10:30")).toBe(630)
    expect(parseHm("23:59")).toBe(1439)
  })
  it("localMinutes reads the user's clock", () => {
    expect(localMinutes(NOW, "Asia/Kolkata")).toBe(600)
    expect(
      localMinutes(new Date("2026-09-30T12:00:00Z"), "America/New_York")
    ).toBe(480)
  })
  it("localMinutes handles local midnight without returning 24:xx", () => {
    expect(
      localMinutes(new Date("2026-09-29T18:35:00Z"), "Asia/Kolkata")
    ).toBe(5)
  })
  it("localMinutes falls back to UTC for an unknown timezone", () => {
    expect(localMinutes(new Date("2026-09-30T01:15:00Z"), "Nope/Zone")).toBe(75)
  })
  it("effectiveLead floors at the cron interval", () => {
    expect(effectiveLead(0)).toBe(10)
    expect(effectiveLead(5)).toBe(10)
    expect(effectiveLead(60)).toBe(60)
  })
})

describe("classIsDue", () => {
  it("is due inside the lead window and at the start minute", () => {
    expect(classIsDue(630, 600, 60)).toBe(true)
    expect(classIsDue(600, 600, 60)).toBe(true)
  })
  it("is not due beyond the lead or after the start", () => {
    expect(classIsDue(720, 600, 60)).toBe(false)
    expect(classIsDue(540, 600, 60)).toBe(false)
  })
  it("a zero lead still fires within the cron interval", () => {
    expect(classIsDue(608, 600, 0)).toBe(true)
    expect(classIsDue(615, 600, 0)).toBe(false)
  })
})

describe("taskIsDue", () => {
  it("is due when the deadline is inside the window and in the future", () => {
    expect(taskIsDue(new Date(NOW.getTime() + 30 * 60_000), NOW, 60)).toBe(true)
  })
  it("is not due when already past or too far away", () => {
    expect(taskIsDue(new Date(NOW.getTime() - 60_000), NOW, 60)).toBe(false)
    expect(taskIsDue(new Date(NOW.getTime() + 120 * 60_000), NOW, 60)).toBe(
      false
    )
  })
})

describe("planReminders", () => {
  it("plans a class reminder with copy, key and deep link", () => {
    const plan = planReminders(input({ slots: [slot({ room: "B204" })] }))
    expect(plan).toEqual([
      {
        kind: "class",
        refKey: "slot1:2026-09-30",
        title: "Data Structures at 10:30",
        body: "Starts in 30 min · B204",
        url: "vespor://today",
      },
    ])
  })
  it("omits the room when there is none", () => {
    const plan = planReminders(input({ slots: [slot()] }))
    expect(plan[0].body).toBe("Starts in 30 min")
  })
  it("skips cancelled, distant and already started classes", () => {
    const plan = planReminders(
      input({
        slots: [
          slot({ id: "a", cancelled: true }),
          slot({ id: "b", startTime: "13:00" }),
          slot({ id: "c", startTime: "09:00" }),
        ],
      })
    )
    expect(plan).toEqual([])
  })
  it("plans nothing when push is off", () => {
    const plan = planReminders(
      input({
        prefs: {
          pushEnabled: false,
          taskReminders: true,
          attendanceAlerts: true,
          reminderLeadMinutes: 60,
        },
        slots: [slot()],
      })
    )
    expect(plan).toEqual([])
  })
  it("adds one attendance alert per critical subject, even with two classes", () => {
    const plan = planReminders(
      input({
        slots: [slot(), slot({ id: "slot2", startTime: "10:45" })],
        criticalSubjects: new Map([
          [
            "sub1",
            { name: "Data Structures", percentage: 66.67, required: 75 },
          ],
        ]),
      })
    )
    expect(plan.filter((p) => p.kind === "attendance")).toEqual([
      {
        kind: "attendance",
        refKey: "sub1:2026-09-30",
        title: "Attendance alert: Data Structures",
        body: "You're at 67%, below your 75% requirement. Today's class counts.",
        url: "vespor://subject/sub1",
      },
    ])
    expect(plan.filter((p) => p.kind === "class")).toHaveLength(2)
  })
  it("respects the attendance alert preference", () => {
    const plan = planReminders(
      input({
        prefs: {
          pushEnabled: true,
          taskReminders: true,
          attendanceAlerts: false,
          reminderLeadMinutes: 60,
        },
        slots: [slot()],
        criticalSubjects: new Map([
          ["sub1", { name: "Data Structures", percentage: 60, required: 75 }],
        ]),
      })
    )
    expect(plan.map((p) => p.kind)).toEqual(["class"])
  })
  it("plans a task reminder keyed by the deadline", () => {
    const due = new Date(NOW.getTime() + 30 * 60_000)
    const plan = planReminders(
      input({
        tasks: [
          { id: "t1", title: "Lab record", dueAt: due, subjectName: "DBMS" },
        ],
      })
    )
    expect(plan).toEqual([
      {
        kind: "task",
        refKey: `t1:${due.toISOString()}`,
        title: "Lab record",
        body: "DBMS · due in 30 min",
        url: "vespor://task/t1",
      },
    ])
  })
  it("respects the task reminder preference and skips far deadlines", () => {
    const near = new Date(NOW.getTime() + 30 * 60_000)
    const far = new Date(NOW.getTime() + 6 * 3600_000)
    const off = planReminders(
      input({
        prefs: {
          pushEnabled: true,
          taskReminders: false,
          attendanceAlerts: true,
          reminderLeadMinutes: 60,
        },
        tasks: [{ id: "t1", title: "x", dueAt: near, subjectName: null }],
      })
    )
    expect(off).toEqual([])
    const farOnly = planReminders(
      input({
        tasks: [{ id: "t2", title: "y", dueAt: far, subjectName: null }],
      })
    )
    expect(farOnly).toEqual([])
  })
  it("words a task without a subject plainly", () => {
    const plan = planReminders(
      input({
        tasks: [
          {
            id: "t3",
            title: "Read ch. 4",
            dueAt: new Date(NOW.getTime() + 20 * 60_000),
            subjectName: null,
          },
        ],
      })
    )
    expect(plan[0].body).toBe("Due in 20 min")
  })
})
