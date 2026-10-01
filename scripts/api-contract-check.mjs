#!/usr/bin/env node
// Fails when docs/api/v1-contract.md lists an endpoint or method that no longer
// exists under frontend/src/app/api. Detects missing routes and methods, not
// request or response body drift (those live in each route's Zod schema).
//
// Usage: node scripts/api-contract-check.mjs [--root <dir>] [--contract <file>]

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const args = process.argv.slice(2)
const opt = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(opt("--root", path.join(here, "..")))
const contract = path.resolve(
  opt("--contract", path.join(root, "docs/api/v1-contract.md"))
)
const apiDir = path.join(root, "frontend/src/app/api")

const ROW = /^\|\s*(GET|POST|PUT|PATCH|DELETE)\s*\|\s*(\/api\/[^\s|]+)\s*\|/

if (!existsSync(contract)) {
  console.error(`Contract not found: ${contract}`)
  process.exit(1)
}

const endpoints = []
for (const line of readFileSync(contract, "utf8").split("\n")) {
  const m = ROW.exec(line)
  if (m) endpoints.push({ method: m[1], route: m[2] })
}
if (endpoints.length === 0) {
  console.error("No endpoints parsed from the contract; is the table intact?")
  process.exit(1)
}

const routeDir = (route) =>
  route.replace(/^\/api\//, "").replace(/\{([^}]+)\}/g, "[$1]")

const problems = []
const seen = new Set()
for (const { method, route } of endpoints) {
  const id = `${method} ${route}`
  if (seen.has(id)) {
    problems.push(`Duplicate row: ${id}`)
    continue
  }
  seen.add(id)

  const file = path.join(apiDir, routeDir(route), "route.ts")
  if (!existsSync(file)) {
    problems.push(`${id}: no route file at ${path.relative(root, file)}`)
    continue
  }
  const src = readFileSync(file, "utf8")
  const exported = new RegExp(
    `export\\s+(?:async\\s+)?function\\s+${method}\\b|export\\s+const\\s+${method}\\b`
  )
  if (!exported.test(src)) {
    problems.push(`${id}: ${path.relative(root, file)} does not export ${method}`)
  }
}

// Informational: routes that exist but are not in the contract.
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name)
    return statSync(full).isDirectory()
      ? walk(full)
      : name === "route.ts"
        ? [full]
        : []
  })
}
const listedDirs = new Set(
  endpoints.map((e) => path.join(apiDir, routeDir(e.route)))
)
const unlisted = existsSync(apiDir)
  ? walk(apiDir).filter((f) => !listedDirs.has(path.dirname(f))).length
  : 0

if (problems.length > 0) {
  console.error(`API contract check FAILED (${problems.length} problem(s)):`)
  for (const p of problems) console.error(`  - ${p}`)
  process.exit(1)
}
console.log(
  `API contract OK: ${endpoints.length} endpoints verified. ${unlisted} route file(s) are not in the v1 contract (deferred or web-only).`
)
