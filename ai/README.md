# 🤖 ai/ — Shared AI Logic

**Owner:** Nisham · **Workspace:** `@vespor/ai` · its own `package.json`.

All AI logic (Claude / OpenAI) lives here as a shared package. The frontend's AI API routes (and later the backend) import from `@vespor/ai`.

## Structure
```
ai/
├── package.json          (@vespor/ai)
├── tsconfig.json
└── src/
    └── index.ts          add: client.ts, flashcards.ts, quiz.ts, explain.ts, rate-limit.ts, embeddings.ts
```

## How it's used
```ts
import { generateFlashcards } from "@vespor/ai"
```
> If the **frontend** imports this package directly, add `transpilePackages: ["@vespor/ai"]` to `frontend/next.config.mjs` (it's a TypeScript workspace package).

## Where the AI endpoints live
The HTTP endpoints stay as Next.js routes for now: `frontend/src/app/api/ai/` (flashcards, quiz, explain) — they import the logic from `@vespor/ai`.

## Rules
Cheapest capable model (Haiku-class) for cost · prompt for **valid JSON only**, then parse · enforce the rate limit (free = 3/day) · handle failures gracefully · keys in env, never in code.

📋 Playbook: [`../docs/team/nisham/`](../docs/team/nisham/README.md) · cost note: [`../docs/FINANCIALS.md`](../docs/FINANCIALS.md) · map: [`../docs/CODEBASE_MAP.md`](../docs/CODEBASE_MAP.md)
