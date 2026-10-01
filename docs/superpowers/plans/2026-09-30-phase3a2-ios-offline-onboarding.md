# Phase 3a-2 — iOS Offline Cache, Outbox Sync, Onboarding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** Finish slice 3a: the app keeps working offline (cached reads, queued writes that sync later) and a new user is set up through a rebuilt Mint onboarding.

**Spec:** `docs/superpowers/specs/2026-09-30-native-apps-design.md` §3 (sync engine, local data), §4 (onboarding). Builds on 3a-1 (`2026-09-30-phase3a1-ios-foundation.md`).

## Decisions

- **Local storage:** SwiftData, two models only in this slice: `CachedResponse` (path, JSON bytes, ETag, fetched-at) for offline reads, and `OutboxItem` for queued writes. Per-entity mirrors (subjects, sessions, notes) arrive with the screens that need them in 3b to 3e.
- **Outbox rules:** FIFO. A transient failure (offline, 401, 429, 5xx, launch gate) stops the drain so later writes never overtake earlier ones, and schedules a retry with exponential backoff (2 s doubling, capped at 5 min). A permanent failure (other 4xx) marks the item failed, keeps it visible in Me with Retry and Discard, and the drain continues. Every item carries a UUID `Idempotency-Key` created when queued. Drains run on enqueue, on connectivity restored, and when the app becomes active.
- **First outbox user:** checking off a task on Today (`PUT /api/tasks/{id}` `{ "completed": true }`), applied optimistically.
- **Cache:** Today shows the cached payload immediately (and when offline, with an offline banner), then refreshes with the cached ETag. Caches and the outbox are wiped when the signed-in account changes or signs out.
- **Onboarding:** eight steps posting one `POST /api/onboarding/complete` (online only; it is one server transaction): welcome, stream, college (typed name, branch, year), grading scale and attendance rule, term, subjects, timetable (optional), review. The draft is saved locally per account so a killed app resumes where it left off. The app routes to onboarding when the account has no subjects. (Spec said nine steps; college, branch and year share one screen.)

## Tasks (each test-first)

1. `APIClient.sendRaw(method:path:body:idempotencyKey:)` returning bytes, for the outbox transport.
2. `SyncEngine` actor over `OutboxStore` and `OutboxTransport` protocols, with an in-memory store for tests. Tests: FIFO order, success deletes, transient failure stops and backs off, permanent failure marks failed and continues, backoff doubling and cap, `nextAttemptAt` respected, retry resets a failed item, discard deletes, idempotency key stable across retries.
3. SwiftData `OutboxItem` and `CachedResponse` models with a SwiftData-backed store; tests run against an in-memory `ModelContainer`.
4. `ConnectivityMonitor` (NWPathMonitor) and scene-phase hooks trigger drains.
5. Today: cache-first load, offline banner, task check-off through the outbox.
6. Me: sync status (pending count, failed items with Retry and Discard).
7. `OnboardingDraft` (Codable) with per-step validation and `makeRequest()` producing the server body. Tests: key names and nesting match the Zod schema, blank subjects dropped and slot indexes remapped, `minAttendancePct` null when there is no requirement, dates `YYYY-MM-DD`, times `HH:MM`, slots with end before start rejected.
8. Onboarding views on the Mint components; root routing (no subjects means onboarding); draft persistence.
9. Verify: all tests; simulator walkthrough of a fresh account through onboarding into Today; airplane-mode check (task check-off queues, drains on reconnect).
