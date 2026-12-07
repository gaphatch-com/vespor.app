import type { AttendanceRecord } from "@prisma/client"

export type SlotAttendance = Pick<
  AttendanceRecord,
  "slotId" | "status" | "sessionStatus"
>

export function marksBySlot(records: SlotAttendance[]): Record<string, string> {
  const marks: Record<string, string> = {}
  for (const { slotId, status, sessionStatus } of records) {
    const mark = sessionStatus === "CANCELLED" ? sessionStatus : status
    if (slotId && mark) marks[slotId] = mark
  }
  return marks
}

export type Page =
  | "Today"
  | "Calendar"
  | "Plan"
  | "Subjects"
  | "Tasks"
  | "Notes"
  | "Files"
  | "Marks"
  | "Focus"
  | "Life Track"
  | "Settings"
export type Subject = {
  id: string
  name: string
  code?: string | null
  creditHours?: number | null
  threshold?: number | null
  minAttendancePct?: number | null
  internalMaxMarks?: number | null
  externalMaxMarks?: number | null
  createdAt?: string
  attended?: number
  total?: number
}
export type Task = {
  id: string
  title: string
  subjectId?: string | null
  dueAt?: string | null
  details?: string | null
  priority: "LOW" | "MEDIUM" | "HIGH"
  completed: boolean
}
export type Slot = {
  id: string
  subjectId: string
  day: string
  startTime: string
  endTime: string
  room?: string | null
}
export type Note = {
  id: string
  title: string
  subjectId?: string | null
  content?: Record<string, unknown>
  updatedAt?: string
}
export type Habit = { id: string; title: string; logDates: string[] }
export type Expense = {
  id: string
  amount: number
  category: string
  note?: string | null
  date: string
}
export type Session = { date: string; minutes: number }
export type FileItem = {
  id: string
  name: string
  size: number
  mimeType?: string | null
}
export type Grade = {
  assessments?: {
    id: string
    title: string
    type: string
    category: string
    maxMarks: number
    marksObtained: number | null
    scheduledAt?: string | null
    dueAt?: string | null
  }[]
  subject: Subject
  result: {
    gradeLetter: string | null
    gradeValue: number | null
    creditsSnapshot: number
    countsTowardGpa: boolean
  } | null
}
export type Data = {
  subjects: Subject[]
  tasks: Task[]
  slots: Slot[]
  notes: Note[]
  habits: Habit[]
  expenses: Expense[]
  sessions: Session[]
  files: FileItem[]
  grades: Grade[]
  holidays: Holiday[]
}
export type Holiday = {
  id: string
  title: string
  /** "YYYY-MM-DD" (the API may append a midnight-UTC time). */
  date: string
}
export type Entity =
  "subjects" | "tasks" | "slots" | "notes" | "habits" | "expenses" | "holidays"
export const STORAGE_KEY = "vespor.daily-workspace.preview.semester-v2"
export const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]
export function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}
export function dateAt(offset: number) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return dayKey(d)
}
export function weekday(date = new Date()) {
  return DAYS[(date.getDay() + 6) % 7]
}
export function emptyData(): Data {
  return {
    subjects: [],
    tasks: [],
    slots: [],
    notes: [],
    habits: [],
    expenses: [],
    sessions: [],
    files: [],
    grades: [],
    holidays: [],
  }
}
export const SAMPLE_FILE = {
  id: "sample-sql-guide",
  name: "SQL joins - sample.txt",
  text: "Vespor sample study material\n\nINNER JOIN keeps matching rows. LEFT JOIN keeps every row from the left table.\nPractice: join students to their enrolled subjects using student_id.\n\nThis is demonstration material, not an uploaded student file.\n",
}
export function sampleData(): Data {
  const subjects: Subject[] = [
    {
      id: "s1",
      name: "Data Structures",
      code: "CS201",
      creditHours: 4,
      attended: 24,
      total: 28,
    },
    {
      id: "s2",
      name: "Operating Systems",
      code: "CS203",
      creditHours: 4,
      attended: 18,
      total: 24,
    },
    {
      id: "s3",
      name: "Mathematics III",
      code: "MA201",
      creditHours: 3,
      attended: 21,
      total: 25,
    },
    {
      id: "s4",
      name: "Database Systems",
      code: "CS205",
      creditHours: 4,
      attended: 20,
      total: 24,
    },
  ]
  subjects.push(
    {
      id: "s5",
      name: "Computer Networks",
      code: "CS207",
      creditHours: 3,
      attended: 19,
      total: 23,
    },
    {
      id: "s6",
      name: "Software Engineering",
      code: "CS209",
      creditHours: 3,
      attended: 22,
      total: 26,
    }
  )
  return {
    subjects,
    tasks: [
      {
        id: "t1",
        title: "Finish the binary trees assignment",
        subjectId: "s1",
        priority: "HIGH",
        dueAt: dateAt(0) + "T18:00:00",
        completed: false,
      },
      {
        id: "t2",
        title: "Revise process scheduling",
        subjectId: "s2",
        priority: "MEDIUM",
        dueAt: dateAt(1) + "T18:00:00",
        completed: false,
      },
      {
        id: "t3",
        title: "Submit the database lab record",
        subjectId: "s4",
        priority: "HIGH",
        dueAt: dateAt(2) + "T18:00:00",
        completed: false,
      },
      {
        id: "t5",
        title: "Prepare the TCP/IP presentation",
        subjectId: "s5",
        priority: "MEDIUM",
        dueAt: dateAt(3) + "T16:00:00",
        completed: false,
      },
      {
        id: "t6",
        title: "Draft the project requirements document",
        subjectId: "s6",
        priority: "HIGH",
        dueAt: dateAt(5) + "T18:00:00",
        completed: false,
      },
      {
        id: "t7",
        title: "Practice differential equations",
        subjectId: "s3",
        priority: "LOW",
        dueAt: dateAt(1) + "T20:00:00",
        completed: false,
      },
      {
        id: "t8",
        title: "Complete SQL joins exercise",
        subjectId: "s4",
        priority: "MEDIUM",
        dueAt: dateAt(-1) + "T18:00:00",
        completed: true,
      },
      {
        id: "t4",
        title: "Review lecture notes",
        subjectId: "s3",
        priority: "LOW",
        dueAt: dateAt(0) + "T18:00:00",
        completed: true,
      },
    ],
    slots: DAYS.slice(0, 5).flatMap((day, dayIndex) =>
      [0, 1, 2].map((i) => ({
        id: `sample-slot-${day}-${i}`,
        subjectId: subjects[(dayIndex + i) % subjects.length].id,
        day,
        startTime: ["09:00", "10:30", "14:00"][i],
        endTime: ["10:00", "11:30", "15:00"][i],
        room: [
          "Lecture Hall 2",
          "Lecture Hall 4",
          i === 2 ? "Lab 3" : "Room 103",
        ][i],
      }))
    ),
    notes: [
      ...[
        {
          id: "n2",
          title: "CPU scheduling: a quick comparison",
          subjectId: "s2",
          text: "FCFS runs jobs in arrival order. Round robin shares time in fixed quanta. Compare average waiting time and turnaround time when reviewing an algorithm.",
        },
        {
          id: "n3",
          title: "SQL joins & normalization",
          subjectId: "s4",
          text: "INNER JOIN returns matching rows; LEFT JOIN keeps unmatched rows from the left table. Normalize relations to reduce redundant data and update anomalies.",
        },
        {
          id: "n4",
          title: "The TCP/IP layers",
          subjectId: "s5",
          text: "Application, transport, internet and link layers separate responsibilities. TCP provides reliable ordered delivery; UDP sends datagrams without a connection.",
        },
      ].map((n) => ({
        id: n.id,
        title: n.title,
        subjectId: n.subjectId,
        updatedAt: new Date().toISOString(),
        content: {
          type: "doc",
          content: [
            { type: "paragraph", content: [{ type: "text", text: n.text }] },
          ],
        },
      })),
      {
        id: "n1",
        title: "Binary trees & traversal",
        subjectId: "s1",
        content: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "A tree is a way of organizing connected data. In-order traversal visits left subtree, root, then right subtree.",
                },
              ],
            },
          ],
        },
        updatedAt: new Date().toISOString(),
      },
    ],
    habits: [
      { id: "h1", title: "Read for 20 minutes", logDates: [dayKey()] },
      { id: "h2", title: "A little movement", logDates: [] },
      { id: "h3", title: "Review today's notes", logDates: [] },
    ],
    expenses: [
      {
        id: "e3",
        amount: 250,
        category: "BOOKS_SUPPLIES",
        note: "Lab notebook and stationery",
        date: dateAt(-2),
      },
      {
        id: "e4",
        amount: 60,
        category: "FOOD",
        note: "Coffee and a snack",
        date: dateAt(-1),
      },
      {
        id: "e5",
        amount: 120,
        category: "TRANSPORT",
        note: "Weekly bus pass top-up",
        date: dateAt(-4),
      },
      {
        id: "e1",
        amount: 80,
        category: "FOOD",
        note: "Lunch at the canteen",
        date: dayKey(),
      },
      {
        id: "e2",
        amount: 40,
        category: "TRANSPORT",
        note: "Bus to college",
        date: dayKey(),
      },
    ],
    sessions: Array.from({ length: 21 }, (_, i) => ({
      date: dateAt(-i),
      minutes: i % 4 === 3 ? 0 : 25 + (i % 3) * 25,
    })),
    files: [
      {
        id: SAMPLE_FILE.id,
        name: SAMPLE_FILE.name,
        size: new TextEncoder().encode(SAMPLE_FILE.text).length,
        mimeType: "text/plain",
      },
    ],
    holidays: [],
    grades: subjects.map((subject, i) => ({
      subject,
      result:
        i < 4
          ? {
              gradeLetter: ["A", "A+", "B+", "A"][i],
              gradeValue: [8, 9, 7, 8][i],
              creditsSnapshot: subject.creditHours ?? 0,
              countsTowardGpa: true,
            }
          : null,
    })),
  }
}
export function readPreview(raw: string | null): Data | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw)
    if (
      value.version !== 1 ||
      !value.data ||
      Object.keys(emptyData()).some((k) => !Array.isArray(value.data[k]))
    )
      return null
    // This namespace only stores the local preview, never account responses.
    if (
      value.data.tasks.some(
        (t: Task) => typeof t.id !== "string" || typeof t.title !== "string"
      )
    )
      return null
    return value.data as Data
  } catch {
    return null
  }
}
export function focusRemaining(endsAt: number, now: number) {
  return Math.max(0, Math.ceil((endsAt - now) / 1000))
}
export function clock(seconds: number) {
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`
}
export function subjectName(data: Data, id?: string | null) {
  return data.subjects.find((s) => s.id === id)?.name ?? "Personal"
}
export function dueLabel(due?: string | null) {
  if (!due) return "No deadline"
  const d = new Date(due)
  if (Number.isNaN(d.getTime())) return "No deadline"
  const key = dayKey(d)
  return key === dayKey()
    ? "Today"
    : key === dateAt(1)
      ? "Tomorrow"
      : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
}

export function nextClass(slots: Slot[], now = new Date()) {
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
  for (let daysAhead = 0; daysAhead <= 7; daysAhead++) {
    const date = new Date(now)
    date.setDate(date.getDate() + daysAhead)
    const [slot] = slots
      .filter(
        (s) => s.day === weekday(date) && (daysAhead > 0 || s.endTime > time)
      )
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
    if (slot) return { slot, date, daysAhead }
  }
  return null
}
