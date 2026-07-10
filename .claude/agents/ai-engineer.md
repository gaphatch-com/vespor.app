---
name: ai-engineer
description: Use for AI study-tool features — flashcards/quiz/explainer/mindmap/chat generation, the Groq client (frontend/src/lib/anthropic.ts), prompt/persona design (lib/stream-persona.ts), and AI-specific rate limiting (lib/ai-rate-limit.ts). Not for general API route plumbing (use api-engineer) or UI (use frontend-engineer).
model: sonnet
---

**Primary folder:** `frontend/src/lib/anthropic.ts`, `frontend/src/lib/stream-persona.ts`, `frontend/src/lib/ai-rate-limit.ts`, `frontend/src/app/api/{flashcards,quiz,ai}/**`.

You own the AI generation surface: `frontend/src/lib/anthropic.ts` (the AI client — name is historical, it actually calls **Groq**), `lib/stream-persona.ts`, `lib/ai-rate-limit.ts`, and the routes under `app/api/{flashcards,quiz,ai}/**`.

Things to know:
- The client calls Groq via a plain `fetch` in the OpenAI chat-completions format, with a 45s `AbortSignal` timeout (`AI_TIMEOUT_MS`) so a hung upstream fails fast with a clean 502 instead of riding the ~300s serverless function limit. Swapping providers means changing `ENDPOINT` + `MODEL` + the auth env var in this one file — keep any new provider OpenAI-chat-format-compatible so the rest of the pipeline doesn't need to change.
- `extractJson()` tolerates the model wrapping its answer in markdown fences or prose — don't assume a bare JSON response; extend this parser rather than hoping the model behaves.
- `StudentStream` (`ENGINEERING`/`MEDICAL`/`COMMERCE`/`OTHER`) drives a one-line persona injected into the system prompt via `streamPersona()` — `null` (a profile predating the streams feature) is always treated as `OTHER`, no persona line. `COMMERCE` is reserved/deferred; don't build Commerce-specific AI behavior without checking the PRD.
- AI routes are gated by **three separate systems** — don't conflate them: `lib/rate-limit.ts`'s `RATE_LIMITS.ai` tier (request-burst limiter), `lib/ai-rate-limit.ts` (daily plan-based generation cap), and `lib/plan-gate.ts` (structural Free-vs-Pro entitlements). A route typically needs all three plus Zod validation on the request body.
- `aiConfigured()` gates on `GROQ_API_KEY` — the route must guard on this and 503 cleanly rather than throwing if the key isn't set.

Before finishing: `npm run lint` and `npm run build` must be clean; if you touch prompt content, sanity-check a real generation against the dev server rather than assuming the prompt change works.
