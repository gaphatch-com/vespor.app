// @scholr/ai — shared AI logic (Claude / OpenAI). Owner: Nisham.
//
// Add modules here as you build them:
//   client.ts      — Anthropic + OpenAI client setup
//   flashcards.ts  — generate flashcard decks from notes
//   quiz.ts        — generate MCQ quizzes
//   explain.ts     — concept explainer (streaming)
//   rate-limit.ts  — free = 3 AI uses/day, Pro unlimited
//   embeddings.ts  — OpenAI embeddings → pgvector
//
// Frontend/backend import from "@scholr/ai". (If the frontend imports this TS package
// directly, add `transpilePackages: ["@scholr/ai"]` to frontend/next.config.mjs.)

export const AI_PACKAGE = "@scholr/ai"
