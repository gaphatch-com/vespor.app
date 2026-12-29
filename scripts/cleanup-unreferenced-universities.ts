/**
 * Issue #157 / DEC-037 — dry-run (default) cleanup of University rows that
 * nothing references.
 *
 * The original 65 seeded colleges are still in prod. Deleting a row that a
 * profile / community file / forum post / study group still points at would
 * blank those FKs (onDelete: SetNull). This script only touches rows with
 * zero dependents.
 *
 * Usage (from repo root, needs database/.env.local):
 *   npx tsx scripts/cleanup-unreferenced-universities.ts
 *   npx tsx scripts/cleanup-unreferenced-universities.ts --execute
 *
 * Does NOT run against production unless .env.local points there — and even
 * then --execute is required. Founder call still required before --execute
 * on prod.
 */

import { createPrismaClient } from "../database/client"

const EXECUTE = process.argv.includes("--execute")

async function main() {
  const prisma = createPrismaClient()
  try {
    const candidates = await prisma.university.findMany({
      where: {
        studentProfiles: { none: {} },
        communityFiles: { none: {} },
        forumPosts: { none: {} },
        studyGroups: { none: {} },
      },
      select: {
        id: true,
        name: true,
        shortName: true,
        type: true,
        createdAt: true,
      },
      orderBy: { name: "asc" },
    })

    console.log(
      `${candidates.length} unreferenced universit${
        candidates.length === 1 ? "y" : "ies"
      } found.`
    )
    for (const u of candidates) {
      console.log(
        `  - ${u.name}${u.shortName ? ` (${u.shortName})` : ""}${
          u.type ? ` [${u.type}]` : ""
        }  id=${u.id}`
      )
    }

    if (!EXECUTE) {
      console.log("\nDry run only. Re-run with --execute to delete these rows.")
      return
    }

    if (candidates.length === 0) {
      console.log("Nothing to delete.")
      return
    }

    const result = await prisma.university.deleteMany({
      where: {
        id: { in: candidates.map((u) => u.id) },
        // Re-check at deletion time: a candidate may have gained references
        // after the preview query. Never detach those students or files.
        studentProfiles: { none: {} },
        communityFiles: { none: {} },
        forumPosts: { none: {} },
        studyGroups: { none: {} },
      },
    })
    console.log(`Deleted ${result.count} row(s).`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
