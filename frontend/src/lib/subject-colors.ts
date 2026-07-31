export type SubjectColorKey =
  | "subject-1"
  | "subject-2"
  | "subject-3"
  | "subject-4"
  | "subject-5"
  | "subject-6"

export const SUBJECT_COLOR_KEYS: SubjectColorKey[] = [
  "subject-1",
  "subject-2",
  "subject-3",
  "subject-4",
  "subject-5",
  "subject-6",
]

/** Hex values stored in Subject.color before the token migration (DEC-039). */
const LEGACY_HEX: Record<string, SubjectColorKey> = {
  "#C4501F": "subject-1",
  "#D98324": "subject-2",
  "#3E8E68": "subject-3",
  "#7C5CC4": "subject-4",
  "#C93D6B": "subject-5",
  "#3B77C2": "subject-6",
}

/**
 * Display-side migration shim. Accepts whatever the DB holds — a token key,
 * a legacy palette hex, null, or garbage — and always answers with a key.
 * DB rows are never rewritten; only NEW writes store the key.
 */
export function subjectColorKey(
  stored: string | null | undefined
): SubjectColorKey {
  if (!stored) return "subject-1"
  if (/^subject-[1-6]$/.test(stored)) return stored as SubjectColorKey
  return LEGACY_HEX[stored.toUpperCase()] ?? "subject-1"
}

/** For inline styles (SVG fills, recharts cells, style={{ background }}). */
export function subjectColorVar(stored: string | null | undefined): string {
  return `hsl(var(--${subjectColorKey(stored)}))`
}

/* Static class maps — Tailwind's scanner cannot see computed class names,
   so every consumer goes through these, never a template literal. */
export const SUBJECT_BG: Record<SubjectColorKey, string> = {
  "subject-1": "bg-subject-1",
  "subject-2": "bg-subject-2",
  "subject-3": "bg-subject-3",
  "subject-4": "bg-subject-4",
  "subject-5": "bg-subject-5",
  "subject-6": "bg-subject-6",
}

export const SUBJECT_TEXT: Record<SubjectColorKey, string> = {
  "subject-1": "text-subject-1",
  "subject-2": "text-subject-2",
  "subject-3": "text-subject-3",
  "subject-4": "text-subject-4",
  "subject-5": "text-subject-5",
  "subject-6": "text-subject-6",
}
