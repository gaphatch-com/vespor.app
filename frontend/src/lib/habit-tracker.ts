// The habit tracker's arithmetic — streaks, weekly quotas, and "is this due
// today" — kept separate from any Prisma/route concerns so it can be unit
// reasoned about (and eventually tested) on its own, the same split
// bunk-calculator.ts uses for attendance.
//
// A HabitLog ROW is "done" for its date. There is no boolean to flip, only
// rows to create/delete — same materialization idiom as AttendanceRecord.
// Absence of a row is simply "not done", never inferred as a miss for a day
// that has not happened yet.
//
// THE CADENCE RULES, in one place:
//
//   DAILY          — due every day.
//   WEEKDAYS       — due only on the DayOfWeek values in `daysOfWeek`; a day
//                    it was never scheduled on neither extends nor breaks a
//                    streak.
//   TIMES_PER_WEEK — due any day, up to `timesPerWeek` times in a Mon–Sun
//                    week. Once the week's quota is met the habit is no
//                    longer "outstanding" for the remaining days of that
//                    week, even though every day was a candidate.

export type HabitFrequency = "DAILY" | "WEEKDAYS" | "TIMES_PER_WEEK"
export type DayOfWeek = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN"

/** Structural shape — satisfied by a Prisma Habit row and by the JSON the API returns. */
export type HabitLike = {
  frequencyType: HabitFrequency
  daysOfWeek: DayOfWeek[]
  timesPerWeek: number | null
}

const WEEK_ORDER: DayOfWeek[] = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]

/** JS getDay(): 0 = Sunday … 6 = Saturday. Rotated so Monday is index 0, to
 *  match the DayOfWeek enum's declared order and a Mon–Sun week. */
export function dayOfWeekFor(date: Date): DayOfWeek {
  return WEEK_ORDER[(date.getDay() + 6) % 7]
}

/** Local YYYY-MM-DD — the key HabitLog rows are grouped/compared by. */
export function dateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

/** Midnight Monday of the week containing `date`. */
export function startOfWeek(date: Date): Date {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

/** Whether the habit's cadence would ever put it on this calendar day, before
 *  considering the weekly quota. DAILY and TIMES_PER_WEEK are both "every day
 *  is a candidate" — they differ only in when they stop being outstanding. */
export function isScheduledOn(habit: HabitLike, date: Date): boolean {
  if (habit.frequencyType === "WEEKDAYS") {
    return habit.daysOfWeek.includes(dayOfWeekFor(date))
  }
  return true
}

/** How many of the 7 days in the week starting `weekStart` are logged. */
export function weeklyCount(
  loggedDateKeys: Set<string>,
  weekStart: Date
): number {
  let count = 0
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    if (loggedDateKeys.has(dateKey(d))) count++
  }
  return count
}

/** Is this habit something the student still owes on `date`, given what's
 *  already been logged? This is the single source of truth for "today's
 *  undone habits" — used by the Habits tab and by the daily digest alike. */
export function isOutstandingOn(
  habit: HabitLike,
  date: Date,
  loggedDateKeys: Set<string>
): boolean {
  if (loggedDateKeys.has(dateKey(date))) return false // already done

  if (habit.frequencyType === "WEEKDAYS" && !isScheduledOn(habit, date)) {
    return false
  }

  if (habit.frequencyType === "TIMES_PER_WEEK") {
    const target = habit.timesPerWeek ?? 0
    if (target <= 0) return false
    if (weeklyCount(loggedDateKeys, startOfWeek(date)) >= target) return false
  }

  return true
}

export type StreakResult = {
  /** Consecutive scheduled hits ending at (or just before) `today`. */
  current: number
  /** Longest such run within the lookback window. */
  best: number
}

/** Walks back from `today` over scheduled days only — a WEEKDAYS habit's
 *  streak survives the weekends it was never due on. `today` not yet logged
 *  does not break the streak; it just hasn't happened yet. */
function computeDayStreak(
  habit: HabitLike,
  loggedDateKeys: Set<string>,
  today: Date,
  historyDays: number
): StreakResult {
  let current = 0
  let broken = false
  for (let i = 0; i < historyDays; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    if (!isScheduledOn(habit, d)) continue
    const done = loggedDateKeys.has(dateKey(d))
    if (done) {
      if (!broken) current++
    } else if (i === 0) {
      continue // today: not logged yet, doesn't count as a miss
    } else {
      broken = true
    }
  }

  let best = 0
  let run = 0
  for (let i = historyDays - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    if (!isScheduledOn(habit, d)) continue
    if (loggedDateKeys.has(dateKey(d))) {
      run++
      best = Math.max(best, run)
    } else {
      run = 0
    }
  }

  return { current, best: Math.max(best, current) }
}

/** TIMES_PER_WEEK streaks count in whole weeks: a week either met quota or it
 *  didn't. The current (incomplete) week is skipped unless it has already
 *  met quota — too early in the week to call it a miss. */
function computeWeeklyStreak(
  habit: HabitLike,
  loggedDateKeys: Set<string>,
  today: Date,
  weeksBack: number
): StreakResult {
  const target = habit.timesPerWeek ?? 0
  const thisWeekStart = startOfWeek(today)

  // Oldest → newest.
  const metByWeek: boolean[] = []
  for (let w = weeksBack - 1; w >= 0; w--) {
    const ws = new Date(thisWeekStart)
    ws.setDate(ws.getDate() - w * 7)
    metByWeek.push(target > 0 && weeklyCount(loggedDateKeys, ws) >= target)
  }

  let best = 0
  let run = 0
  for (const met of metByWeek) {
    if (met) {
      run++
      best = Math.max(best, run)
    } else {
      run = 0
    }
  }

  // Newest → oldest, for the current streak.
  const chrono = [...metByWeek].reverse()
  let current = 0
  let start = 0
  if (!chrono[0]) start = 1 // this week not yet met — don't penalize, don't count either
  for (let i = start; i < chrono.length; i++) {
    if (chrono[i]) current++
    else break
  }

  return { current, best: Math.max(best, current) }
}

export function computeStreak(
  habit: HabitLike,
  loggedDateKeys: Set<string>,
  today: Date,
  historyDays = 365
): StreakResult {
  return habit.frequencyType === "TIMES_PER_WEEK"
    ? computeWeeklyStreak(habit, loggedDateKeys, today, Math.ceil(historyDays / 7))
    : computeDayStreak(habit, loggedDateKeys, today, historyDays)
}

export type HabitProgress = {
  doneToday: boolean
  outstandingToday: boolean
  weeklyCount: number
  /** Days-of-week count for WEEKDAYS, timesPerWeek for TIMES_PER_WEEK, 7 for DAILY. */
  weeklyTarget: number
  streak: StreakResult
}

/** The full picture for one habit on one day — the equivalent of
 *  bunk-calculator's summarize(). */
export function computeProgress(
  habit: HabitLike,
  loggedDateKeys: Set<string>,
  today: Date
): HabitProgress {
  const weekStart = startOfWeek(today)
  const weeklyTarget =
    habit.frequencyType === "TIMES_PER_WEEK"
      ? (habit.timesPerWeek ?? 0)
      : habit.frequencyType === "WEEKDAYS"
        ? habit.daysOfWeek.length
        : 7

  return {
    doneToday: loggedDateKeys.has(dateKey(today)),
    outstandingToday: isOutstandingOn(habit, today, loggedDateKeys),
    weeklyCount: weeklyCount(loggedDateKeys, weekStart),
    weeklyTarget,
    streak: computeStreak(habit, loggedDateKeys, today),
  }
}

const DAY_LABEL: Record<DayOfWeek, string> = {
  MON: "Mon",
  TUE: "Tue",
  WED: "Wed",
  THU: "Thu",
  FRI: "Fri",
  SAT: "Sat",
  SUN: "Sun",
}

/** Shared cadence label for the list item, the dialog preview, and digest text. */
export function frequencyLabel(habit: HabitLike): string {
  if (habit.frequencyType === "DAILY") return "Daily"
  if (habit.frequencyType === "WEEKDAYS") {
    return habit.daysOfWeek.length > 0
      ? [...habit.daysOfWeek]
          .sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b))
          .map((d) => DAY_LABEL[d])
          .join(", ")
      : "No days set"
  }
  return `${habit.timesPerWeek ?? 0}x / week`
}
