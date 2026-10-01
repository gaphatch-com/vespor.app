import {
  marginSentence,
  summarize,
  type AttendanceState,
} from "@/lib/attendance/bunk-calculator"

export type BunkDemoInput = { held: number; attended: number; required: number }

export type BunkDemoResult = {
  held: number
  attended: number
  percentage: number | null
  state: AttendanceState
  sentence: string
}

const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, Number.isFinite(n) ? Math.round(n) : lo))

/**
 * The home page demo runs the app's own attendance maths (summarize and
 * marginSentence from lib/attendance/bunk-calculator), so the marketing site
 * can never promise a margin the app would not show.
 */
export function bunkDemo(input: BunkDemoInput): BunkDemoResult {
  const held = clamp(input.held, 0, 500)
  const attended = clamp(input.attended, 0, held)
  const required = clamp(input.required, 1, 100)
  const s = summarize(attended, held, required)
  return {
    held,
    attended,
    percentage: s.percentage,
    state: s.state,
    sentence: marginSentence(s),
  }
}

export type SimState = { held: number; attended: number; history: boolean[] }

const HISTORY = 12

/** One more class happens: skipped, or attended. */
export function simulate(state: SimState, action: "skip" | "attend"): SimState {
  const went = action === "attend"
  return {
    held: state.held + 1,
    attended: state.attended + (went ? 1 : 0),
    history: [...state.history, went].slice(-HISTORY),
  }
}
