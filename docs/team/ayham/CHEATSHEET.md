# Ayham — Cheatsheet (Backend & Database)

Quick reference for APIs + Prisma. Full conventions: [`../dev/`](../dev/) and [`../../../AGENTS.md`](../../../AGENTS.md).

---

## Database commands
```bash
npm run db:generate    # regenerate Prisma client after schema change
npm run db:migrate     # create/apply a migration
npm run db:push        # push schema without a migration
npm run db:studio      # browse the data
npm run db:validate    # check schema is valid
```

## The API route pattern (every route)
```ts
// src/app/api/<thing>/route.ts
import { auth } from "@clerk/nextjs/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const { userId } = auth()
  if (!userId) return new Response("Unauthorized", { status: 401 })

  const data = await prisma.subject.findMany({
    where: { user: { clerkId: userId } },   // ALWAYS scope to the user
  })
  return Response.json(data)
}
```

## The rules
- **Always filter by the current user.** Never trust an id from the client without checking ownership (prevents IDOR/data leaks).
- Use the **`prisma.ts` singleton** — never `new PrismaClient()` per request.
- Validate input; return clear errors (`400`/`401`/`404`).
- Put shared response types in **`src/types/index.ts`** and share them with Affan **before** he builds the UI.

## My key files
`prisma/schema.prisma` · `src/lib/prisma.ts` · `src/lib/bunk-calculator.ts` · `src/app/api/**`

## Bunk calculator (M4) — the formulas
- `canBunk = floor(attended / (threshold/100) − total)` (min 0)
- `mustAttend = ceil((threshold·total − 100·attended) / (100 − threshold))` if below threshold
- Verify with pen & paper: 18 of 24 = 75%.

## Prettier
No semicolons · double quotes · 2-space indent.
