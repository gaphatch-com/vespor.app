# Vespor — Core Flows

_Phase 1 · Owner: solo · Status: draft for review · 26 Jul 2026_

> What the app actually does, end to end, for every "Now" feature. Pairs with [DATA_MODEL.md](DATA_MODEL.md).
>
> **Architectural rule applied throughout:** the client never touches Supabase. Every flow below runs through a Server Action or API route. Client components call the action; the action holds the only Supabase client.

---

## Flow 0 — Auth

**Method:** Supabase Auth, email/password + Google OAuth. Google first on the sign-in screen — students overwhelmingly have one, and it removes password reset from the support load entirely.

1. User signs up → row lands in `auth.users`
2. `on_auth_user_created` trigger creates `profiles` + `notification_prefs`
3. `profiles.onboarded_at is null` → middleware redirects every route to `/onboarding`

**Why a trigger, not application code:** the profile row must exist before the first authenticated request. Doing it in a callback means a user who closes the tab mid-signup gets a session with no profile — a null-reference bug that only appears in production.

---

## Flow 1 — Onboarding (first run)

The most important screen in the product. Everything downstream reads what's set here, and a student who quits at step 3 never comes back.

| Step | Asks | Writes |
|---|---|---|
| 1 | Name, country | `profiles.full_name`, `country` |
| 2 | Grading system — preset suggested from country, all presets listed, "custom" available | `profiles.grade_scale_id` |
| 3 | Attendance requirement — "Does your college require minimum attendance?" → No / 75% / custom | `profiles.min_attendance_pct`, `attendance_tracking` |
| 4 | Current term: name, start + end date | `semesters` row, `profiles.active_semester_id` |
| 5 | Subjects — name + credits, repeatable, ≥1 required | `subjects` rows |
| 6 | Timetable — optional, skippable | `timetable_slots` rows → `generate_class_sessions()` |

Then `onboarded_at = now()`, redirect to dashboard.

**Consent** is captured at step 1, not buried in a footer: terms + privacy acceptance writes `terms_version` / `terms_accepted_at` / `privacy_version` / `privacy_accepted_at`. DPDP applies from day one of the India launch, and consent that wasn't recorded at collection time cannot be reconstructed afterward.

**Rules:**
- **India-first rollout affects step 2 and 3 defaults only.** Country defaults to India, which pre-selects the 10-point scale and a 75% attendance requirement. Every other preset stays one tap away in the same list — an Indian student at a US university picks the 4.0 scale and nothing objects. When the US rollout happens, this is a config change, not a migration.
- `country` picks *defaults only*. Never restricts.
- Timezone inferred from the browser (`Intl.DateTimeFormat().resolvedOptions().timeZone`), never asked. Editable in settings.
- Steps 5 and 6 are the drop-off cliff. Step 6 must be genuinely skippable, with the app still useful without it (manual attendance marking, no generated sessions).
- **Mid-term signup:** step 5 offers "I've already had classes" → writes `manual_attended_adjust` / `manual_total_adjust`. Without this the first attendance percentage a user sees is wrong, and they leave.

---

## Flow 2 — Add / edit a subject

1. Form: name, code, credits, instructor, color, attendance override
2. Zod validation client + server (**both** — client validation is UX, server validation is the actual guard)
3. Server action inserts into `subjects` with `semester_id = profiles.active_semester_id`
4. Gate check via `limitsFor(profile.tier)` — **currently returns unlimited for everyone** (billing is off), but the call site exists so enabling gating later is one boolean, not an audit of every write path. See [FREEMIUM.md](FREEMIUM.md).
5. TanStack Query invalidates `['subjects', semesterId]`

**Delete** is a soft delete (`deleted_at`). Cascading hard deletes of a subject would silently destroy a term's attendance history — recoverable only from a backup.

---

## Flow 3 — Build the timetable

1. Weekly grid, columns ordered by `profiles.week_start_day`
2. User adds a slot: subject, day, start/end time, room
3. Server action inserts `timetable_slots`, then calls `generate_class_sessions(user, today, today + 14 days)`
4. Overlap check: warn on a clashing slot, don't block — labs and electives legitimately overlap in some timetables

**Editing an existing slot** sets `effective_to` on the old row and inserts a new one. Past `class_sessions` keep their original times, so a timetable change in week 8 doesn't rewrite weeks 1–7.

**Session horizon:** a nightly `pg_cron` job extends every active user's sessions to a rolling 14 days. Generating a whole term up front creates thousands of rows that a single timetable edit invalidates.

---

## Flow 4 — Mark attendance ⭐

**The core daily action. Target: under 5 seconds, from app open to done.**

1. Dashboard shows today's classes from `class_sessions where session_date = today`
2. Each row: subject, time, room, and three buttons — Present / Absent / Cancelled
3. Tap → optimistic UI update fires immediately, server action upserts `attendance_status` + `marked_at`
4. On failure: revert the optimistic state, show a retry toast

**Design constraints that follow from the 5-second target:**
- No navigation. Marking happens on the dashboard, not a subpage.
- No confirmation dialog. Marking is a single tap; a mis-tap is fixed by tapping again.
- No blocking spinner. The optimistic write is the whole point — campus wifi is unreliable, and the UI must not wait on it.
- Missed days are catch-up-able from the Attendance screen, which lists unmarked past sessions. Never auto-mark them absent (see the counting rules in DATA_MODEL §4).

---

## Flow 5 — Bunk check

1. Attendance screen calls `attendance_forecast(subject_id)`
2. Displays: current %, required %, and one of
   - **above** → "You can skip N more classes"
   - **below** → "Attend N in a row to reach X%"
   - **no requirement set** → the whole card hides
3. Warning styling below the requirement; softer warning within 5 points of it

Pure read. Nothing is written — the forecast is a projection, not a record.

---

## Flow 6 — Tasks & assignments

1. Quick-add from anywhere: title + due date, subject optional
2. Full form adds notes, priority, and an assessment link
3. Completing a task sets `status = done`, `completed_at = now()`
4. Overdue = `due_at < now() and status <> 'done'` — computed at read time, never a stored flag that a cron job has to maintain

Dashboard shows the next 5 by `due_at`. Planner shows them grouped by day.

---

## Flow 7 — Record marks → GPA

**Two independent layers.** Keeping them separate is what makes the numbers trustworthy.

**Layer 1 — assessments (running detail):** record `marks_obtained` on any assignment/test/exam. Feeds the Marks table and per-subject averages. Does *not* feed GPA.

**Layer 2 — final result (the transcript):**
1. User enters the published grade for a subject at term end
2. UI shows the letters from their `grade_scale_entries`; if they enter a percentage instead, the matching letter is suggested via `min_percent`/`max_percent`
3. Server action writes `subject_results` with `scale_id` and `credits_snapshot` frozen at that moment
4. `semester_gpa` view recomputes; CGPA aggregates across non-archived terms

**Why the split:** internals rarely equal the published grade — moderation, curves, and grace marks all intervene. Deriving GPA from assessment arithmetic would produce a number that confidently disagrees with the student's actual transcript, which is worse than showing nothing.

The app *suggests* a grade from weighted assessments. The user always has the final say.

---

## Flow 8 — Planner (unified day/week)

Read-only merge of three sources into one timeline:

```
class_sessions (today's classes)
tasks          (due_at within range)
assessments    (scheduled_at / due_at within range)
        ↓
   merged, sorted by time, grouped by day
```

Day view and week view over the same query, differing only in range. One server action, `getPlanner(from, to)`, returns a single sorted array — merging client-side would mean three round trips and three loading states.

---

## Flow 9 — Dashboard load

One server action, `getDashboard()`, returns everything in a single round trip:

| Block | Source |
|---|---|
| Attendance % (overall) | `subject_attendance`, credit-weighted |
| CGPA | `semester_gpa` aggregate |
| Tasks due | `tasks` count, next 7 days |
| Next exam | `assessments where type in (midterm, final_exam) and scheduled_at > now()` |
| Today's classes | `class_sessions where session_date = today` |
| Upcoming deadlines | `tasks` + `assessments`, next 5 |

Six queries server-side, one HTTP call. The alternative — six client fetches — is six loading spinners and six chances for campus wifi to fail.

---

## Flow 10 — Daily digest (background)

1. `pg_cron` runs hourly
2. Selects users whose local `digest_time` falls in this hour (`digest_enabled`, timezone-resolved)
3. Edge Function builds the payload: today's classes, tasks due, attendance warnings, upcoming exams
4. Sends via Resend (email) and FCM (push), per `notification_prefs`
5. Writes a `notifications` row — the in-app copy and the audit trail

**Hourly, not daily**, because users span every timezone. A single nightly job can only be correct for one of them.

Skip the send when there's nothing to report. A digest that says "nothing today" every day trains users to ignore it, and then to disable notifications entirely.

---

## Flow 11 — Global search

1. `⌘K` / `Ctrl+K` opens the palette
2. Debounced 200ms, calls `search_all(query)`
3. Results grouped by kind (subjects / tasks / assessments), Enter navigates

Trigram-indexed `ILIKE`, so partial words and typos still match — which is what people actually type into a search box.

---

## Flow 12 — Term rollover

End of term, the flow that makes the app worth keeping past semester one:

1. User creates the next term (name, dates)
2. Prompt: "Carry over subjects?" — copies subject names/codes/credits into the new term, resets attendance and marks
3. Old term sets `is_archived = true`
4. `profiles.active_semester_id` points at the new term
5. Archived terms drop out of daily UI, stay in CGPA math and the trend graph

Nothing is deleted. Ever.

---

## Flow 13 — Offline & sync

1. TanStack Query persists its cache to IndexedDB
2. Mutations while offline queue locally and apply optimistically
3. On reconnect, the queue replays in order
4. Conflicts resolve last-write-wins by `updated_at`

**Priority is attendance marking** — the one action that must work in a basement lecture hall with no signal. Everything else can reasonably require a connection.

Soft delete is what makes this correct: a hard-deleted row looks identical to a row the offline client never learned about, so it gets recreated on sync.

---

## Flow 14 — Theme

`profiles.theme` (`system` | `light` | `dark`), applied server-side on first paint from the session to avoid a flash of the wrong theme. `next-themes` handles the client toggle.

---

## Server action inventory

Everything the MVP needs. No client-side Supabase calls anywhere.

| Domain | Actions |
|---|---|
| Onboarding | `completeOnboarding`, `getGradeScales` |
| Subjects | `createSubject`, `updateSubject`, `deleteSubject`, `listSubjects` |
| Timetable | `createSlot`, `updateSlot`, `deleteSlot`, `getWeek`, `regenerateSessions` |
| Attendance | `markAttendance`, `getSessionsForDate`, `getUnmarkedSessions`, `getSubjectAttendance`, `getForecast`, `setManualAdjustment` |
| Assessments | `createAssessment`, `updateAssessment`, `recordMarks`, `listBySubject` |
| Results | `upsertSubjectResult`, `getSemesterGPA`, `getCGPA` |
| Tasks | `createTask`, `updateTask`, `completeTask`, `deleteTask`, `listTasks` |
| Planner | `getPlanner(from, to)` |
| Dashboard | `getDashboard()` |
| Search | `search(query)` |
| Terms | `createSemester`, `archiveSemester`, `carryOverSubjects`, `setActiveSemester` |
| Settings | `updateProfile`, `updateNotificationPrefs`, `registerPushToken` |

---

## Open questions

1. **Email verification** — required before app access, or deferred? Blocking is safer; deferring converts better.
3. **Timetable exceptions** — one-off room or time changes currently mean editing the generated session directly. Adequate for MVP, awkward at scale.
4. **Digest content when a user has no classes today** — skip entirely, or send tasks only? Leaning skip.

---

Related: [DATA_MODEL.md](DATA_MODEL.md) · [`../database/schema.sql`](../database/schema.sql)
