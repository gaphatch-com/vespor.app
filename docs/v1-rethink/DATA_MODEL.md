# Vespor — Data Model

_Phase 1 · Owner: solo · Status: draft for review · 26 Jul 2026_

> Conceptual map. Executable DDL lives in [`../database/schema.sql`](../database/schema.sql) — that file is the source of truth once applied.
>
> **Verified 26 Jul 2026** against Postgres 15 (throwaway local database, `auth.users` stubbed): 14 tables, 2 views, 52 RLS policies, 0 tables without RLS, 6 seeded grading scales. Attendance counting rules, bunk forecast boundaries, idempotent session generation, and GPA on both the 10-point and 4.0 scales all produce correct results — see §Verification.

---

## Principles

1. **Every row is user-scoped.** Each table carries `user_id` and is protected by Row-Level Security keyed to `auth.uid()`. No query can return another user's data, even if application code is buggy.
2. **Global from day one — no region baked into the schema.** Grading scale, attendance requirement, week start, timezone, and currency are all per-user *data*, never constants. This is the difference between shipping in one country and shipping everywhere.
3. **Term is a first-class entity.** Every academic row hangs off a term so old ones archive cleanly instead of polluting current views. The most expensive thing here to retrofit later.
4. **Soft delete + `updated_at` everywhere.** Cross-device sync and offline reconciliation need to see deletions and know which copy is newer. Hard deletes make a deleted-on-phone row reappear from a stale laptop cache.
5. **Derived numbers are computed, never stored.** Attendance %, GPA, CGPA, and bunk allowance are views/functions. Storing them creates drift the moment one mark is edited.
6. **No Supabase calls from client components.** Everything below is reached through Next.js Server Actions / API routes (locked architectural rule).

---

## Entity map

```
auth.users
    │
profiles ──┬─< semesters ──< subjects ──┬─< timetable_slots
           │                            ├─< class_sessions  (attendance in-row)
           │                            ├─< assessments ──< tasks
           │                            └─< subject_results
           ├─< tasks (standalone; subject optional)
           ├─< notification_prefs (1:1)
           ├─< push_tokens
           ├─< notifications
           ├─< subscriptions
           └─< grade_scales (custom) ──< grade_scale_entries

grade_scales (is_system = true) — shared presets, no owner
```

14 tables, 2 views, 3 functions. Deliberately small: every table serves a "Now" feature.

---

## 1. Grading — the part that has to be global

A single hardcoded scale would lock the product to one country. Two tables solve it:

### `grade_scales`
`id · user_id (null = system preset) · name · kind · max_value · region_hint · is_system`

`kind` ∈ `points` | `gpa` | `percentage` | `classification`.

### `grade_scale_entries`
`scale_id · letter · value · min_percent · max_percent · is_failing · sort`

`min_percent`/`max_percent` let the app suggest a grade from a raw mark. `letter` is display only; `value` is what the math reads.

**Seeded system presets:** 10-point (India) · 4.0 GPA (US) · 4.3 GPA (Canada) · German 1.0–5.0 · UK honours classification · Percentage. A user picks one at onboarding, or builds a custom scale — many institutions deviate from their national norm.

**The key insight that makes this tractable:** every one of these systems is a *credit-weighted average of a numeric value*. Only the value domain and the label change.

```
GPA / SGPA / CGPA = Σ(credits × grade_value) / Σ(credits)
```

One formula, one view (`semester_gpa`), all regions. `credits` is deliberately generic — credit hours (US), credits (India), ECTS (EU), units (AU) all land in the same column.

**Two edge cases the schema handles explicitly:**
- **Inverted scales** (Germany: 1.0 is best, 5.0 is fail). The average is arithmetically identical; only the UI's "is this good?" reading flips. `kind` + `max_value` tell the frontend which direction is up. Never infer it.
- **Scale switching mid-degree.** `subject_results.scale_id` snapshots which scale a grade was recorded on, so a transfer student changing systems doesn't silently rewrite three years of history.

---

## 2. Identity & configuration

### `profiles`
One row per user, created by trigger on `auth.users` insert.

| Column | Notes |
|---|---|
| `id` | FK → `auth.users.id`, cascade delete |
| `full_name`, `college`, `program` | Free text. No seeded institution list — impossible to curate globally, and not a "Now" feature. |
| `country` | ISO 3166-1 alpha-2. **Used only to pick sensible defaults** (grading scale, week start), never to restrict behaviour. |
| `active_semester_id` | The term the app defaults to |
| `grade_scale_id` | FK → `grade_scales` |
| `min_attendance_pct` | **Nullable.** Null = this institution has no attendance requirement — normal in the US, UK, and much of the EU. When null, the bunk calculator hides rather than showing a meaningless number. |
| `attendance_tracking` | User can turn the whole pillar off |
| `timezone` | Default `UTC`, set at onboarding. Required — "today's classes" and the digest are wrong without it. |
| `week_start_day` | 0 = Sunday, 1 = Monday. Differs by country; the timetable grid reads this. |
| `locale` | BCP 47. Localization is a "Later" feature, but backfilling this column across a live user base is worse than carrying it from the start. |
| `tier` | `free` \| `pro`. Denormalized read path; `subscriptions` is the record of truth. |
| `theme` | `system` \| `light` \| `dark` |
| `terms_version` / `terms_accepted_at` / `privacy_version` / `privacy_accepted_at` | Consent record — see §Compliance |
| `onboarded_at` | Null = onboarding incomplete |

### Launch defaults vs. schema neutrality

The rollout is India → USA → rest of world, but **none of that appears in the schema.** Defaults live in application config:

| | Launch (India) | On US rollout |
|---|---|---|
| Grading scale | 10-point preset | 4.0 preset |
| `min_attendance_pct` | 75 | null (typically unenforced) |
| Timezone | Browser-inferred, IST in practice | Browser-inferred |
| Currency | INR | USD |

Rollout order decides *which default is pre-selected on the onboarding screen* — nothing more. Every one of these is a per-user column the user can change on day one, so entering the US market is a config change and a pricing decision, not a migration. That separation is the whole point of Phase 1 being built global-first.

### Compliance

Staged with the rollout, per the master plan: **DPDP (India) at launch · FERPA on US expansion · GDPR only if the EU is actively targeted.**

All three demand the same primitives, and two are already in the schema:

| Requirement | Where it lives |
|---|---|
| Prove when and to what version a user consented | `profiles.terms_*` / `privacy_*` — unprovable if not captured at collection time |
| Right to erasure | `on delete cascade` from `auth.users` + storage cleanup |
| Right to export | `search_all`-style read paths; a full-account JSON export is a v1.1 item |
| Purpose limitation | No third-party analytics on academic content |

Consent columns are cheap now and near-impossible to reconstruct later — nobody can retroactively prove what a user agreed to in 2026.

### `subscriptions`
Present from day one even though billing isn't built — adding a tier concept later means touching every gated feature.

`user_id · tier · status · provider (razorpay|stripe|paddle|manual) · provider_ref · currency · current_period_end`

`currency` because freemium pricing that works in one market prices out another.

**Freemium note:** gate limits (max subjects, term history depth, export access) live in application config, not the schema — changing "free gets 5 subjects" to 8 should be a constant, not a migration.

### `notification_prefs`
1:1 with profile. `digest_enabled · digest_time · email_enabled · push_enabled · attendance_alerts · task_reminders · reminder_lead_minutes`. `digest_time` is a local time resolved against `profiles.timezone`.

---

## 3. Academic structure

### `semesters`
Named for the common case, but `label_type` (`semester` | `trimester` | `quarter` | `term` | `year`) drives what the UI actually calls it — quarters in the US, trimesters in parts of Europe, year-long terms in the UK.

`name · number · label_type · start_date · end_date · is_archived`

### `subjects`
| Column | Notes |
|---|---|
| `name`, `code`, `instructor`, `color` | |
| `credits` | Required for GPA. Generic weight unit — credit hours, credits, ECTS, units. |
| `min_attendance_pct` | Nullable override of the profile default |
| `manual_attended_adjust` / `manual_total_adjust` / `manual_adjust_note` | Counter fallback — see below |
| `dropped_at` | Withdrawn: excluded from GPA, kept in history. Distinct from `deleted_at`, which means "never happened". |

**On the manual adjustment columns:** you chose session log *with* counter fallback. This is how that's expressed. The session log is the source of truth; these two integers absorb everything that happened outside it — classes before signup, a term logged on paper, a lab the timetable never knew about. They're added to the computed totals inside the `subject_attendance` view, so nothing downstream has to know they exist. The alternative (a full adjustments ledger) buys audit history nobody will read.

---

## 4. Timetable & attendance

### `timetable_slots`
The recurring weekly pattern — a rule, not a calendar.

`subject_id · day_of_week (0=Sun..6=Sat) · start_time · end_time · room · effective_from · effective_to`

The effective range handles mid-term timetable changes without destroying past sessions.

### `class_sessions`
A concrete class on a concrete date. **Attendance is a column here, not a separate table** — one row per class, marked in place. Saves a join on the most-used screen and makes "mark today" a single upsert, which is what keeps the core action under 5 seconds.

`subject_id · slot_id (null = ad-hoc class) · session_date · start_time · end_time · status · attendance_status · marked_at · note`

Times are copied from the slot at generation, so editing a slot later never rewrites history. Unique on `(user_id, slot_id, session_date)` makes generation idempotent — a re-run never double-creates.

**Counting rules** (encoded in the view, stated here so they don't become folklore):

| Case | Attended | Total |
|---|---|---|
| `present`, `late` | ✅ | ✅ |
| `excused` | ✅ | ✅ |
| `absent` | ❌ | ✅ |
| `status = cancelled` | ❌ | ❌ |
| unmarked (`null`) | ❌ | ❌ |

The last row matters: **an unmarked class is unknown, not an absence.** Otherwise the app silently tanks a user's percentage every time they miss a day of logging — the fastest way to lose trust in an attendance tracker.

`excused` counting as attended is an assumption worth checking; institutions differ on whether documented leave sits in the denominator.

---

## 5. Assessments & marks

### `assessments`
One table for assignments, tests, and exams. They differ by type, not structure — three tables would triple the query surface for nothing.

`type · title · scheduled_at · due_at · max_marks · marks_obtained · weight_pct · syllabus`

`type` ∈ assignment, quiz, test, midterm, final_exam, lab, project, presentation. Marks are folded in rather than split into a results table — an ungraded assessment is just `marks_obtained is null`.

Powers the dashboard's "next exam" stat and the Marks table wireframe.

### `subject_results`
Final grade per subject — the input to GPA.

`subject_id (unique) · semester_id · scale_id · grade_letter · grade_value · percentage · credits_snapshot · counts_toward_gpa · is_final`

- **`credits_snapshot`** — if a user edits a subject's credits after a term closes, historical GPA must not silently change.
- **`counts_toward_gpa`** — pass/fail, audited, and transfer credits appear on a transcript but sit outside the average. Universal enough to belong in the MVP schema.
- **`percentage` alongside `grade_value`** — some institutions publish both; percentage-only users have no letter at all.

---

## 6. Tasks

`subject_id (nullable) · assessment_id (nullable) · title · notes · due_at · priority · status · completed_at`

Both parents optional — a task can be "buy lab record book" with no academic parent. When `assessment_id` is set, the task is a step toward that assessment. Completing the assessment does **not** auto-complete its tasks: submitting isn't the same as finishing.

---

## 7. Notifications

- **`push_tokens`** — `token (unique) · platform · last_seen_at`. Pruned when FCM reports unregistered.
- **`notifications`** — in-app feed, and the audit trail of what the digest sent. That trail is what makes "why didn't I get my reminder" debuggable instead of guesswork.

---

## 8. Views & functions

| Object | Purpose |
|---|---|
| `subject_attendance` (view) | Per subject: attended, total_held, percentage, required_pct. Counting rules + manual adjustments applied in one place so no two screens can disagree. |
| `semester_gpa` (view) | Per term: total_credits, earned_points, gpa, scale name/max. CGPA aggregates over this. |
| `generate_class_sessions(user, from, to)` | Materializes sessions from the timetable. Idempotent. Runs on timetable save, term start, and nightly via `pg_cron` for a rolling 14-day horizon. |
| `attendance_forecast(subject)` | The bunk calculator. Returns `can_bunk` and `must_attend`. |
| `search_all(query, limit)` | Global search UNION over subjects, tasks, assessments. |

Both views use `security_invoker = true` so RLS applies to the querying user. Without it a view silently becomes a data leak.

### Bunk math

Not stored — derived. With attended `a`, total `t`, required fraction `p`:

```
can_bunk    = floor(a/p − t)              -- classes skippable while staying ≥ p
must_attend = ceil((p·t − a) / (1 − p))   -- consecutive classes needed to climb back
```

Both clamp at 0 and return null when `p` is null (no requirement) or `p = 1` (unreachable by attending).

---

## 9. Row-Level Security

Every table: RLS enabled, four policies (select/insert/update/delete), all `using (user_id = auth.uid())`. `profiles` keys on `id`. `grade_scales` is the one exception — system presets are readable by any signed-in user, writable by nobody.

**Quality gate: no table ships without policies.** RLS enabled with no policy makes a table invisible (annoying). RLS *disabled* makes it world-readable through the anon key (a breach). The second failure mode is the one that leaks academic records, and it's silent — nothing errors, the data is simply public.

The service-role key stays server-side only, never in a `NEXT_PUBLIC_` variable.

---

## 10. Sync & offline

- `updated_at` maintained by trigger on every table — the ordering signal for last-write-wins.
- `deleted_at` soft delete — a client that was offline learns the row died instead of resurrecting it.
- TanStack Query holds the optimistic cache; mutations queue while offline and replay on reconnect.
- Conflict policy for MVP: **last write wins, per row.** Field-level merge (CRDT) is unjustified for single-user data where the same person edits from two devices minutes apart.

---

## 11. Global search

MVP: one server-side function, `search_all(query)`, running `UNION ALL` over subject names/codes, task titles/notes, and assessment titles with `ILIKE`. Trigram GIN indexes (`pg_trgm`) keep it fast well past 10k rows per user, and unlike full-text they handle typos and partial words — which is what a student actually types.

Full-text `tsvector` is the upgrade path once notes and files land in v1.1 and there's real prose to rank. Building ranked FTS now would mean tuning a relevance model over ~200 short strings per user.

---

## Verification

`schema.sql` was applied to a scratch Postgres 15 database and exercised with real rows. What was actually confirmed, not assumed:

| Check | Result |
|---|---|
| Full schema applies clean | 14 tables · 2 views · 52 policies · **0 tables with RLS off** |
| Seed data | 6 grading scales, 46 scale entries |
| `generate_class_sessions` | 9 Mondays created over a 2-month range; **re-run created 0** (idempotent) |
| Unmarked session | Does not count toward attended or total ✅ |
| Cancelled session | Counts toward neither, even when an attendance mark exists ✅ |
| Manual counter fallback | 9/9 + (30/40 adjust) → 39/49 = 79.59% ✅ |
| `must_attend` | Said 3 at 6/9 (66.67%); attending 3 more gave **exactly** 9/12 = 75.00% ✅ |
| `can_bunk` | Said 1 at 13/16 (81.25%); skipping 1 → 76.47% (safe), skipping 2 → 72.22% (unsafe). **Boundary is exact** ✅ |
| No attendance requirement | `required_pct` null → forecast returns nulls, card hides ✅ |
| GPA, 10-point | 4cr@9 + 3cr@8 → 8.57 ✅ |
| GPA, 4.0 scale | Same rows, same formula, 4cr@4.0 + 3cr@3.3 → 3.70 ✅ — confirms the scale-agnostic claim |
| `counts_toward_gpa = false` | Pass/fail subject drops out of both credits and average ✅ |
| `search_all` | Partial match "phy" → Physics ✅ |

The scratch database was dropped afterward. Nothing was applied to a real Supabase project — that's a decision for whenever the repo gets set up.

**Not yet verified:** RLS policies were checked for *existence*, not *behaviour*. The test ran as table owner, which bypasses RLS. Before launch, run the policy suite as a non-owner role with two users and confirm cross-user reads return zero rows. That test is the one that matters, and it needs real Supabase auth to be meaningful.

---

## Open questions

1. **Does `excused` count as attended?** Assumed yes. Some institutions put documented leave in the denominator.
2. **Is `subject_results` entered manually or derived from assessments?** Assumed manual — published final grades rarely equal the arithmetic of internals. Plan: auto-suggest from weighted assessments, always let the user override.
3. **Backfill flow for mid-term signup.** The manual adjustment columns support it; the onboarding UI for it isn't designed.
4. **Inverted-scale averaging.** Arithmetically fine, but "is 2.3 good?" needs an explicit direction flag in the UI layer. Schema carries the signal; the frontend contract isn't written yet.
5. **Institution presets.** A curated list per country would make onboarding one tap instead of five fields — but it's a data-curation commitment. Deliberately deferred.

---

Related: [CORE_FLOWS.md](CORE_FLOWS.md) · [`../database/schema.sql`](../database/schema.sql)
