#!/usr/bin/env node
// backend/ is the server without the website: the API routes the apps use and
// the code behind them, copied unchanged from frontend/src. Until the website
// is deleted (VAS-138) both exist, so frontend/ stays the place to edit.
//
//   npm run backend:sync    copy the routes below and everything they import
//   npm run backend:check   fail if a copy is missing, stale or left over (CI)
//
// Files listed in OWN belong to backend/ alone and are never touched.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const FROM = path.join(ROOT, "frontend/src")
const TO = path.join(ROOT, "backend/src")

export const ROUTES = `
user/me onboarding/complete grade-scales notification-prefs push-tokens universities
subjects subjects/[id] subject-results/[subjectId] marks assessments assessments/[id]
attendance attendance/[id] attendance/day attendance/summary attendance/unmarked attendance/settings
class-slots class-slots/[id] holidays holidays/[id] schedule schedule/[id] schedule/generate
tasks tasks/[id] habits habits/[id] habits/[id]/log/[date] study-sessions widget/today search digest
flashcards flashcards/[id] flashcards/review flashcards/[id]/review quiz/[id] quiz/[id]/submit
ai/explain ai/flashcards/generate ai/quiz/generate ai/study-plan ai/usage ai/ocr ai/transcribe
pyq/generate pyq/papers pyq/papers/[id] community community/[id]/download
notes notes/[id] files files/[id] files/[id]/download
cron/digest cron/reminders webhooks/clerk
`
  .trim()
  .split(/\s+/)

const EXTRA = [
  "instrumentation.ts",
  "lib/beta-scope.ts",
  "lib/auth/launch-gate-clerk.ts",
  "lib/auth/dev-bypass.ts",
]

const OWN = [
  "middleware.ts",
  "middleware.test.ts",
  "app/api/health/",
  "app/(pages)/",
  "app/layout.tsx",
  "app/globals.css",
]
const owned = (f) =>
  OWN.some((o) => (o.endsWith("/") ? f.startsWith(o) : f === o))

const IMPORT =
  /(?:from\s+|import\s*\(\s*|import\s+|mock\(\s*)["']((?:@\/|\.)[^"']+)["']/g

function resolveImport(file, spec) {
  const base = spec.startsWith("@/")
    ? path.join(FROM, spec.slice(2))
    : path.resolve(FROM, path.dirname(file), spec)
  for (const end of ["", ".ts", ".tsx", "/index.ts", ".json"]) {
    const full = base + end
    if (
      existsSync(full) &&
      !full.endsWith(path.basename(base) + "/") &&
      /\.\w+$/.test(full)
    ) {
      return path.relative(FROM, full)
    }
  }
  return null
}

const importsOf = (file) =>
  [...readFileSync(path.join(FROM, file), "utf8").matchAll(IMPORT)].map((m) =>
    resolveImport(file, m[1])
  )

function walk(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]
  )
}

export function neededFiles() {
  const files = new Set()
  const visit = (file) => {
    if (files.has(file)) return
    files.add(file)
    for (const dep of importsOf(file)) {
      if (!dep) throw new Error(`Unresolved import in ${file}`)
      visit(dep)
    }
  }
  for (const r of ROUTES) visit(`app/api/${r}/route.ts`)
  EXTRA.forEach(visit)
  // Tests come along when everything they touch does.
  const tests = walk(FROM)
    .map((f) => path.relative(FROM, f))
    .filter((f) => f.endsWith(".test.ts"))
  const kept = tests.filter((t) => importsOf(t).every((d) => d && files.has(d)))
  return { files: [...files, ...kept].sort(), tests: kept.length }
}

function main() {
  const check = process.argv.includes("--check")
  const { files, tests } = neededFiles()
  const wanted = new Set(files)
  const problems = []
  for (const f of files) {
    const source = readFileSync(path.join(FROM, f))
    const target = path.join(TO, f)
    if (existsSync(target) && readFileSync(target).equals(source)) continue
    problems.push(`${existsSync(target) ? "differs" : "missing"}: ${f}`)
    if (!check) {
      mkdirSync(path.dirname(target), { recursive: true })
      writeFileSync(target, source)
    }
  }
  for (const full of walk(TO)) {
    const f = path.relative(TO, full)
    if (wanted.has(f) || owned(f)) continue
    problems.push(`left over: ${f}`)
    if (!check) rmSync(full)
  }
  if (check && problems.length > 0) {
    console.error(
      `backend/ is out of step with frontend/ (${problems.length}):\n  ${problems.slice(0, 20).join("\n  ")}\nRun: npm run backend:sync`
    )
    process.exit(1)
  }
  console.log(
    `backend/: ${ROUTES.length} routes, ${files.length} files, ${tests} test files${check ? ", in step" : `, ${problems.length} updated`}`
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
