# Area — AI

Study-tool generation. Client: `frontend/src/lib/anthropic.ts` (provider-swappable, OpenAI chat format).

**Provider:** **Groq** — `llama-3.3-70b-versatile`, endpoint `api.groq.com`, auth `GROQ_API_KEY`. _(Was NVIDIA NIM; swapped Jul 4 — its free tier hung on completions.)_
_Last updated: 2026-07-04._

---

## Built (current state)

- **5 AI routes:** `ai/chat` (streaming SSE copilot), `ai/explain`, `ai/flashcards/generate`, `ai/quiz/generate`, `ai/mindmap`.
- **Rate limiting:** per-tier (`ai-rate-limit.ts`) — free = 3 generations/day, chat capped.
- **Stream personas** (`lib/stream-persona.ts`): one sentence appended to the system prompt per stream (engineering/medical/commerce examples); null/OTHER = generic.
- **Resilience:** 45s upstream timeout (`AbortSignal.timeout`) + graceful 502; upstream-error logging (`[ai] …` in Vercel logs).

## Changed this cycle (Jul 4)

- **Provider migration NVIDIA → Groq** (#43) — drop-in: only ENDPOINT + MODEL + auth env var changed; request/response shape + SSE parsing unchanged.
- Added **45s timeout guard** (#42) and **upstream-error logging** (#41).
- Wired **stream-aware personas** into all 5 routes via `getCurrentStream` (#37).
- Verified on prod: explainer 200 in ~10s (real structured output), flashcards created a 3-card deck.

## To-do

- ⬜ **Monitor Groq free-tier reliability** (BUG-009) — watch latency/queueing under real load; upgrade tier or swap if it degrades.
- 🔵 Later: AI tutor / RAG over the student's own material (pgvector ready); tune rate limits with real usage.

## Watch-outs

- Provider is swappable in one file (`anthropic.ts`): ENDPOINT + MODEL + `GROQ_API_KEY`. `ANTHROPIC_API_KEY` is available locally as an alternate.
- History: **NVIDIA 401** (bad key) then **hang** (BUG-004/005) — always keep the timeout guard + logging so the next provider hiccup is diagnosable, not a silent 502.
