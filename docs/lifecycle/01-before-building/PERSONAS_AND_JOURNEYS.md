# Personas & User Journeys — Vespor

_Phase 1 · Before building · Owner: Product/UX · Status: baseline_

## Personas

### 1. Aarav — the overwhelmed undergrad (PRIMARY)
- **Age/context:** 19, 2nd-year engineering, tier-2 city, Android, data-conscious.
- **Goals:** Pass with less panic; know when he can skip a class; find last year's paper.
- **Frustrations:** Notes scattered across WhatsApp + Drive; guesses attendance; crams blindly.
- **Behaviors:** Lives in WhatsApp; snaps photos of the board; studies in bursts before exams.
- **What wins him:** The bunk calculator and "save from WhatsApp." Low friction, free to start.

### 2. Sneha — the organized topper (PRIMARY)
- **Age/context:** 20, 3rd-year commerce, uses Notion but finds it fiddly.
- **Goals:** Structured notes per subject; make flashcards/quizzes; predict exam topics.
- **Frustrations:** General tools have no academic structure; manual PYQ analysis is tedious.
- **What wins her:** PYQ Intelligence + AI study tools built on her own notes. Likely first Pro upgrader.

### 3. Prof. Menon — the lecturer (SECONDARY)
- **Age/context:** 42, distributes material over WhatsApp/email, dislikes heavy LMS.
- **Goals:** Share material with a class; light planning; see who's engaging.
- **What wins him (later):** Simple material distribution + student insight without LMS overhead.

### 4. Dr. Rao — the HOD / institution (TERTIARY)
- **Goals:** Unified platform + analytics without a failed, expensive LMS rollout.
- **What wins her (later):** Institution tier with adoption + attendance analytics.

## Primary journeys

### Journey A — First run (activation)
1. Hears about Vespor (campus, referral, WhatsApp).
2. Signs up (Clerk) → onboarding: picks university, adds subjects.
3. Saves first material (upload / paste / photo).
4. Marks first attendance → sees bunk counter.
5. **Aha moment:** "everything's in one place and it tells me if I can skip."

**Success:** subject created + first material saved within 24h.

### Journey B — Daily academic loop
1. Opens app before/after a class.
2. Marks attendance → checks "safe to bunk?".
3. Snaps a slide → OCR → saved to subject.
4. Adds a task/deadline.

**Success:** ≥1 core action on ≥3 days/week.

### Journey C — Exam prep (Pro pull)
1. Uploads past-year papers.
2. PYQ Intelligence shows topic-frequency + predicted topics.
3. Generates flashcards/quizzes from own notes.
4. Uses AI explainer/mindmap for weak topics.

**Success:** study-tool usage spikes near exams; drives Free→Pro conversion.

### Journey D — WhatsApp-only user
1. Links WhatsApp number once.
2. Sends a photo/note → saved to a subject.
3. Asks the bot a question → AI answers over their material.
4. Gets reminders for deadlines/attendance.

**Success:** retention without ever opening the web app that day.

## Journey → feature map

| Journey | Key features | Differentiator |
|---------|-------------|----------------|
| A First run | Auth, onboarding, subjects, files | — |
| B Daily loop | Attendance + bunk calc, OCR, tasks | 🟣 🟢 |
| C Exam prep | PYQ, flashcards, quiz, explainer, mindmap | 🔵 |
| D WhatsApp | WhatsApp bot, reminders | 🟠 |

---

Related: [PROBLEM_STATEMENT.md](PROBLEM_STATEMENT.md) · [REQUIREMENTS_SPEC.md](REQUIREMENTS_SPEC.md) · `docs/ONBOARDING.md`.
