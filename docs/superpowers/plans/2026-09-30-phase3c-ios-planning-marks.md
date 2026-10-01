# Phase 3c — iOS Planning, Marks and Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** The Plan tab (day agenda with a ranked worklist and study blocks, weekly timetable editing, focus timer, habits), marks and GPA inside Subjects, and global search, all working offline through the outbox where the write can be queued.

**Spec:** `docs/superpowers/specs/2026-09-30-native-apps-design.md` §4 and §7 (slice 3c). Builds on 3a and 3b (`CachedResource`, `AppModel.enqueue`, local-id rule for offline creates).

## Server change (small, additive)

1. **Idempotent creates for the new queued POSTs.** `POST /api/class-slots`, `/api/schedule`, `/api/habits`, `/api/assessments` and `/api/study-sessions` go through `withIdempotency` (scopes `class-slots:create`, `schedule:create`, `habits:create`, `assessments:create`, `study-sessions:create`). The outbox retries a POST after a timeout; without a key a slow success followed by a retry creates a duplicate, and a duplicated focus session inflates study totals. Contract doc lists the five as supporting `Idempotency-Key`.

## iOS

2. **Domain (TDD).** Fixtures copied from the local server (2026-09-30).
   - `ClassSlot` decoding; `Timetable.slots(on:day, from:)` picks the weekday's slots inside `effectiveFrom…effectiveTo` (stored dates, compared as day keys), sorted by start time; `Timetable.byWeekday` for the week view.
   - `ScheduleBlock`, `Habit`, `StudySessionEntry`, `Assessment`, `MarksOverview` (subjects, `cgpa`, `gradedCredits`), `GradeScale`, `SearchHit` decoding.
   - `Worklist.rank(tasks:assessments:subjects:on:)`: overdue tasks (oldest first), then tasks due that day, then assessments in the next 7 days (soonest first); completed and graded items excluded. Each item says why it is there in words ("Overdue since Mon", "Due today", "Mid-sem in 12 days").
   - `HabitProgress`: done today, current streak (consecutive scheduled days ending today or yesterday, respecting `WEEKDAYS`), `TIMES_PER_WEEK` progress for the current week.
   - `FocusTimer` value type: `start(minutes:at:)`, `pause(at:)`, `resume(at:)`, `remaining(at:)`, `isFinished(at:)`, `elapsedMinutes(at:)` — time comes from wall-clock dates so it survives backgrounding.
   - `StudyStats.minutes(on:)` and `.minutesThisWeek` bucketed by the student's local day.
   - `GradeScale.suggest(forPercent:)`; `GPA.compute(results)` port of `gpa()` for the optimistic CGPA after a local grade entry.
3. **Plan tab.** Segmented control: Day, Week, Habits; a Focus button in the toolbar.
   - Day: 7-day date strip; classes for that day (from the timetable), study blocks (`GET /api/schedule?date=`), and the worklist. Add a block (sheet), tick a block done (`PATCH completed`), delete (swipe). "Fill my day" calls `POST /api/schedule/generate` directly (needs the network; disabled offline with the reason in words).
   - Week: Monday–Sunday sections of class slots; add, edit and delete slots through the outbox (`POST/PATCH/DELETE /api/class-slots`). Slots created offline carry a local id and cannot be edited until synced.
   - Habits: today's checkbox per habit (`POST`/`DELETE /api/habits/{id}/log/{today}`), streak in words, add (title, frequency, days), archive (`PUT archived: true`).
   - Focus: minutes presets (25, 50) and a stepper, optional subject, start, pause, resume, stop. On finish (or stop after at least 1 minute) queue `POST /api/study-sessions`. Shows today's and this week's minutes.
4. **Marks and GPA.** A "Marks and GPA" card at the top of Subjects (CGPA, graded credits, "Add results" hint when none) opening a marks list; each subject detail gains a Marks section.
   - Assessments list with internal/external percent, enter marks (`PATCH marksObtained`), add assessment (title, type, category, max marks, date, optional marks).
   - Final grade: credits (`PUT /api/subjects/{id} creditHours`) and a grade picker from the student's scale (profile `gradeScaleId`, else the `10-point` scale) with the suggestion from the running percent; saves with `PUT /api/subject-results/{subjectId}`. CGPA recomputes locally, then from the server.
5. **Search.** `.searchable` on Today and Subjects backed by `/api/search` (debounced 300 ms, online only, offline message in words). Subjects open the subject detail; tasks open All tasks; notes, assessments and files are listed with their kind and are not yet tappable (their screens arrive in 3d/3e).
6. **Verify.** All tests; simulator walkthrough of each screen online and with the server stopped; largest Dynamic Type spot check on Plan and Marks.
