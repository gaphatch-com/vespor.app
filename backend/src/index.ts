// Scholr Backend — Express API server (scaffold).
// Owner: Nisham. The team migrates API routes here from the Next.js app incrementally.
// For now the Next.js frontend keeps its API routes, so the app still works during the move.

import express from "express"
// import { prisma } from "@vespor/database"   // ← shared DB client, ready when you need it

const app = express()
app.use(express.json())

// Health check — confirms the backend is running
app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "scholr-backend" })
})

// Example (uncomment when you wire the DB):
// app.get("/api/subjects", async (_req, res) => {
//   const subjects = await prisma.subject.findMany()
//   res.json(subjects)
// })

const port = Number(process.env.PORT ?? 4000)
app.listen(port, () => {
  console.log(`Scholr backend running on http://localhost:${port}`)
})
