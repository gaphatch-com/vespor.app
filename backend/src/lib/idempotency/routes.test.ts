import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

// The native apps queue these creates in an outbox and retry them after a
// timeout. Without an Idempotency-Key a slow success followed by a retry makes
// a duplicate, so every POST the outbox can send must go through
// withIdempotency. Keep this list in step with docs/api/v1-contract.md.
const QUEUED_CREATES: [route: string, scope: string][] = [
  ["tasks", "tasks:create"],
  ["attendance", "attendance:mark"],
  ["class-slots", "class-slots:create"],
  ["schedule", "schedule:create"],
  ["habits", "habits:create"],
  ["assessments", "assessments:create"],
  ["study-sessions", "study-sessions:create"],
]

describe("outbox-queued POST routes", () => {
  it.each(QUEUED_CREATES)(
    "%s wraps its POST in withIdempotency",
    (route, scope) => {
      const source = readFileSync(
        join(__dirname, "..", "..", "app", "api", route, "route.ts"),
        "utf8"
      )
      expect(source).toContain(`withIdempotency(req, userId, "${scope}"`)
    }
  )
})
