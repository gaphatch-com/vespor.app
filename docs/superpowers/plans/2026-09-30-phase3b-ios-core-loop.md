# Phase 3b — iOS Core Loop (Subjects, Attendance, Tasks) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** A student can see every subject's attendance and bunk margin, mark classes (today's, and missed ones through catch-up), try "what if I skip" scenarios, and manage tasks, all working offline through the 3a outbox.

**Spec:** `docs/superpowers/specs/2026-09-30-native-apps-design.md` §4 and §7 (slice 3b). Builds on 3a-1 and 3a-2.

## Server changes (small, additive)

1. **Onboarding timetable respects the term.** `POST /api/onboarding/complete` creates class slots with `effectiveFrom`/`effectiveTo` set to the term's dates. Before this, slots were open-ended, so session generation back-filled two weeks of classes from before the term began and a new student started with a list of "unmarked" classes that never happened. Existing accounts are unchanged.
2. **Widget classes carry `subjectId`** so Today can mark attendance for a class directly. Additive field; contract doc updated.

## iOS

3. **Domain (TDD).** `AttendanceCounting.count` (Swift port of `countSessions`: present, late, excused count as attended and total; absent counts toward total only; cancelled and unmarked count toward neither; carried-over counts added). Decodable models for `/api/attendance/summary`, session records, unmarked sessions, and tasks, tested against fixtures copied from the live server. `BunkWhatIf.project(summary, skips:)` for the what-if stepper.
4. **Cached resources (TDD).** `CachedResource<T>` loads from the response cache first, then the network, keeps showing cached data offline, and exposes a `stale` flag.
5. **Subjects tab.** List of subjects with a ring and the margin sentence; detail with a big ring, attended/total, classes to spare or to recover, a "what if I skip N more" stepper, and the session history with a marking sheet (Present, Late, Absent, Excused, Cancelled, Clear). Marks go through the outbox (`PATCH /api/attendance/{id}`) and update the numbers immediately.
6. **Today.** Mark today's classes (Present / Absent) inline via `POST /api/attendance` with an idempotency key; a catch-up card for unmarked past classes opens a sheet to mark them quickly.
7. **Tasks.** "All tasks" screen from Today: add (title, due date, subject, priority), complete, edit, delete, open and done sections. Creates use `POST /api/tasks` with an idempotency key; edits `PUT`; deletes `DELETE`; all optimistic through the outbox.
8. **Verify.** All tests; simulator walkthrough: mark a class, watch the ring and sentence update; catch-up; add and complete a task; the same with the local server stopped, then synced.
