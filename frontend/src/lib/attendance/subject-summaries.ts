import { prisma } from "@/lib/prisma"
import { cancelOnHolidays, holidayDays } from "@/lib/attendance/holidays"
import {
  countSessions,
  marginSentence,
  summarize,
  type AttendanceSummary,
  type CountableSession,
} from "@/lib/attendance/bunk-calculator"

// Per-subject attendance for anything that reports it outside the attendance
// screens (push reminders, the widget). All counting goes through
// lib/attendance/bunk-calculator.ts; this file only assembles the inputs.

export type SubjectAttendanceInput = {
  id: string
  name: string
  minAttendancePct: number | null
  manualAttendedAdjust: number
  manualTotalAdjust: number
  attendanceSetting: { minThreshold: number } | null
}

export type SubjectSummary = {
  subjectId: string
  name: string
  summary: AttendanceSummary
  sentence: string
}

/** Same precedence the digest uses: the per-subject setting, then the
 *  subject's override, then the profile-wide rule, else no requirement. */
export function requiredPctFor(
  s: Pick<SubjectAttendanceInput, "minAttendancePct" | "attendanceSetting">,
  profileMin: number | null
): number | null {
  return (
    s.attendanceSetting?.minThreshold ??
    s.minAttendancePct ??
    profileMin ??
    null
  )
}

export function summarizeSubject(
  s: SubjectAttendanceInput,
  records: CountableSession[],
  profileMin: number | null
): SubjectSummary {
  const { attended, total } = countSessions(records, {
    attended: s.manualAttendedAdjust,
    total: s.manualTotalAdjust,
  })
  const summary = summarize(attended, total, requiredPctFor(s, profileMin))
  return {
    subjectId: s.id,
    name: s.name,
    summary,
    sentence: marginSentence(summary),
  }
}

export async function loadSubjectSummaries(
  userId: string,
  subjectIds?: string[]
): Promise<SubjectSummary[]> {
  const [subjects, profile] = await Promise.all([
    prisma.subject.findMany({
      where: { userId, ...(subjectIds ? { id: { in: subjectIds } } : {}) },
      select: {
        id: true,
        name: true,
        minAttendancePct: true,
        manualAttendedAdjust: true,
        manualTotalAdjust: true,
        attendanceSetting: { select: { minThreshold: true } },
      },
    }),
    prisma.studentProfile.findUnique({
      where: { userId },
      select: { minAttendancePct: true },
    }),
  ])
  if (subjects.length === 0) return []

  const [rows, off] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: { userId, subjectId: { in: subjects.map((s) => s.id) } },
      select: {
        subjectId: true,
        status: true,
        sessionStatus: true,
        date: true,
      },
    }),
    holidayDays(userId),
  ])
  const records = cancelOnHolidays(rows, off)
  const bySubject = new Map<string, CountableSession[]>()
  for (const r of records) {
    const list = bySubject.get(r.subjectId) ?? []
    list.push(r)
    bySubject.set(r.subjectId, list)
  }

  const profileMin = profile?.minAttendancePct ?? null
  return subjects.map((s) =>
    summarizeSubject(s, bySubject.get(s.id) ?? [], profileMin)
  )
}
