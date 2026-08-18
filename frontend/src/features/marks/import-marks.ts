import { normalizeHeader, parseCsv } from "@/features/marks/csv"
import type { GradeScale } from "@/features/marks/grade-scales"

/**
 * Marks import — parse, match and validate, but never write.
 *
 * Everything here is pure, so the preview the student approves is produced by
 * exactly the same code that produces the rows written afterwards. The commit
 * endpoint re-runs `planImport` on the raw CSV rather than trusting parsed rows
 * from the client: an importer that validates differently from what it commits
 * is how silent data corruption happens.
 */

export type AssessmentType =
  | "ASSIGNMENT"
  | "QUIZ"
  | "TEST"
  | "MIDTERM"
  | "FINAL_EXAM"
  | "LAB"
  | "PROJECT"
  | "PRESENTATION"

export type AssessmentCategory = "INTERNAL" | "EXTERNAL"

export type ImportSubject = { id: string; name: string; code: string | null }

export type ImportMode = "assessments" | "grades"

export type AssessmentRow = {
  kind: "assessment"
  subjectId: string
  subjectName: string
  title: string
  type: AssessmentType
  category: AssessmentCategory
  maxMarks: number
  marksObtained: number | null
  when: string | null
}

export type GradeRow = {
  kind: "grade"
  subjectId: string
  subjectName: string
  gradeLetter: string
  gradeValue: number
}

export type ParsedRow =
  | { line: number; ok: true; row: AssessmentRow | GradeRow }
  | { line: number; ok: false; reason: string; raw: string }

export type ImportPlan = {
  mode: ImportMode | null
  rows: ParsedRow[]
  headerError?: string
}

/** A megabyte of CSV is roughly 20,000 rows of marks. Past that it is not a
 *  student's transcript. */
export const MAX_CSV_BYTES = 1_000_000

/** The commit writes in one transaction so a failure cannot leave half an
 *  import behind, which means the row count has to stay bounded. Beyond this
 *  the student is asked to split the file — refusing is honest, and far better
 *  than a transaction that times out midway. */
export const MAX_IMPORT_ROWS = 1000

// Spreadsheet exports name the same column a dozen ways. Note that "category"
// is deliberately NOT an alias for `type`: a file whose category column comes
// before its type column would otherwise read the type out of the wrong one.
const ALIASES: Record<string, string[]> = {
  subject: [
    "subject",
    "subjectname",
    "course",
    "coursename",
    "paper",
    "subjectcode",
    "code",
  ],
  title: ["title", "assessment", "assessmentname", "name", "exam", "component"],
  type: ["type", "kind"],
  max: ["max", "maxmarks", "outof", "total", "totalmarks", "fullmarks"],
  scored: ["scored", "marks", "marksobtained", "obtained", "score", "got"],
  date: ["date", "when", "on", "examdate", "duedate"],
  grade: ["grade", "finalgrade", "letter", "gradeletter"],
  category: [
    "category",
    "part",
    "section",
    "cieseee",
    "internalexternal",
    "ie",
  ],
}

/** Institutions name the two halves a dozen ways; map the common ones. */
const CATEGORY_WORDS: Record<string, AssessmentCategory> = {
  internal: "INTERNAL",
  internals: "INTERNAL",
  cie: "INTERNAL",
  ia: "INTERNAL",
  sessional: "INTERNAL",
  continuous: "INTERNAL",
  external: "EXTERNAL",
  see: "EXTERNAL",
  endsem: "EXTERNAL",
  endsemester: "EXTERNAL",
  university: "EXTERNAL",
  board: "EXTERNAL",
  theory: "EXTERNAL",
}

const TYPE_WORDS: Record<string, AssessmentType> = {
  assignment: "ASSIGNMENT",
  hw: "ASSIGNMENT",
  homework: "ASSIGNMENT",
  quiz: "QUIZ",
  test: "TEST",
  unittest: "TEST",
  midterm: "MIDTERM",
  mid: "MIDTERM",
  midsem: "MIDTERM",
  midsemester: "MIDTERM",
  finalexam: "FINAL_EXAM",
  final: "FINAL_EXAM",
  endsem: "FINAL_EXAM",
  exam: "FINAL_EXAM",
  lab: "LAB",
  practical: "LAB",
  project: "PROJECT",
  presentation: "PRESENTATION",
  seminar: "PRESENTATION",
}

/** Exams are scheduled; coursework is due. Each row writes exactly one. */
export function isExamType(type: AssessmentType): boolean {
  return type === "MIDTERM" || type === "FINAL_EXAM" || type === "TEST"
}

function columnIndex(headers: string[], key: keyof typeof ALIASES): number {
  return headers.findIndex((h) => ALIASES[key].includes(h))
}

function matchSubject(
  value: string,
  subjects: ImportSubject[]
): ImportSubject | null {
  const v = value.trim().toLowerCase()
  if (!v) return null
  const partial = subjects.filter((s) => s.name.toLowerCase().includes(v))
  return (
    subjects.find((s) => s.name.toLowerCase() === v) ??
    subjects.find((s) => (s.code ?? "").toLowerCase() === v) ??
    // Last resort: a unique partial match. Ambiguous matches are rejected
    // rather than guessed — importing a mark against the wrong subject is
    // worse than making the student fix a name.
    (partial.length === 1 ? partial[0] : null)
  )
}

/** "" → null (absent), non-numeric → NaN (an error). The two are distinct. */
function parseNumber(value: string): number | null {
  const cleaned = value.replace(/[%\s]/g, "")
  if (cleaned === "") return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : NaN
}

function parseDate(value: string): string | null {
  const v = value.trim()
  if (!v) return null
  // Prefer DD/MM/YYYY — the format most of the world's timetables use, and the
  // one Date.parse silently reads as MM/DD.
  const dmy = v.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (dmy) {
    const [, d, m, y] = dmy
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`
  }
  const parsed = new Date(v)
  return Number.isNaN(parsed.getTime())
    ? null
    : parsed.toISOString().slice(0, 10)
}

export function planImport(
  csv: string,
  subjects: ImportSubject[],
  scale: GradeScale
): ImportPlan {
  const table = parseCsv(csv)
  if (table.length === 0) {
    return { mode: null, rows: [], headerError: "Nothing to import." }
  }

  const headers = table[0].map(normalizeHeader)
  const iSubject = columnIndex(headers, "subject")
  const iTitle = columnIndex(headers, "title")
  const iType = columnIndex(headers, "type")
  const iMax = columnIndex(headers, "max")
  const iScored = columnIndex(headers, "scored")
  const iDate = columnIndex(headers, "date")
  const iGrade = columnIndex(headers, "grade")
  const iCategory = columnIndex(headers, "category")

  if (iSubject === -1) {
    return {
      mode: null,
      rows: [],
      headerError:
        "No subject column found. The first row must name the columns — include one called “subject”.",
    }
  }

  // Grades mode when there is a grade column and no assessment columns.
  const mode: ImportMode =
    iGrade !== -1 && iTitle === -1 && iMax === -1 ? "grades" : "assessments"

  if (mode === "assessments" && iMax === -1) {
    return {
      mode: null,
      rows: [],
      headerError:
        "No marks columns found. Include “title” and “max” to import assessments, or “grade” to import final grades.",
    }
  }

  const rows: ParsedRow[] = table.slice(1).map((cells, idx) => {
    const line = idx + 2 // 1-based, and the header is line 1
    const raw = cells.join(", ")
    const cell = (i: number) => (i === -1 ? "" : (cells[i] ?? ""))

    const subject = matchSubject(cell(iSubject), subjects)
    if (!subject) {
      const name = cell(iSubject).trim()
      return {
        line,
        ok: false,
        raw,
        reason: name ? `No subject matches “${name}”` : "Subject is blank",
      }
    }

    if (mode === "grades") {
      const letter = cell(iGrade).trim()
      const entry = scale.entries.find(
        (e) => e.letter.toLowerCase() === letter.toLowerCase()
      )
      if (!entry) {
        return {
          line,
          ok: false,
          raw,
          reason: letter
            ? `“${letter}” is not a grade on the ${scale.name} scale`
            : "Grade is blank",
        }
      }
      return {
        line,
        ok: true,
        row: {
          kind: "grade",
          subjectId: subject.id,
          subjectName: subject.name,
          gradeLetter: entry.letter,
          gradeValue: entry.value,
        },
      }
    }

    const title = cell(iTitle).trim()
    if (!title) return { line, ok: false, raw, reason: "Title is blank" }

    const max = parseNumber(cell(iMax))
    if (max === null) {
      return { line, ok: false, raw, reason: "Max marks is blank" }
    }
    if (Number.isNaN(max)) {
      return { line, ok: false, raw, reason: "Max marks is not a number" }
    }
    if (max <= 0) {
      return { line, ok: false, raw, reason: "Max marks must be above 0" }
    }

    const scored = parseNumber(cell(iScored))
    if (scored !== null && Number.isNaN(scored)) {
      return { line, ok: false, raw, reason: "Marks scored is not a number" }
    }
    if (scored !== null && scored < 0) {
      return { line, ok: false, raw, reason: "Marks scored cannot be negative" }
    }
    if (scored !== null && scored > max) {
      return {
        line,
        ok: false,
        raw,
        reason: `Scored ${scored} exceeds the maximum of ${max}`,
      }
    }

    const type: AssessmentType =
      TYPE_WORDS[normalizeHeader(cell(iType))] ?? "ASSIGNMENT"

    // An explicit category column wins; otherwise infer from the type, since an
    // end-of-term exam is external almost everywhere it matters.
    const category: AssessmentCategory =
      CATEGORY_WORDS[normalizeHeader(cell(iCategory))] ??
      (type === "FINAL_EXAM" || type === "MIDTERM" ? "EXTERNAL" : "INTERNAL")

    return {
      line,
      ok: true,
      row: {
        kind: "assessment",
        subjectId: subject.id,
        subjectName: subject.name,
        title,
        type,
        category,
        maxMarks: max,
        marksObtained: scored,
        when: parseDate(cell(iDate)),
      },
    }
  })

  return { mode, rows }
}

export const SAMPLE_CSV = `subject,title,type,category,max,scored,date
ME301,Unit test 2,test,internal,50,41,12/08/2026
ME301,Entropy assignment,assignment,internal,20,17,05/08/2026
ME301,End semester,final_exam,external,100,78,20/11/2026
MA201,Mid semester,midterm,external,50,32,31/07/2026`
