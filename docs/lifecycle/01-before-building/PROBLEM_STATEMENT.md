# Problem Statement — Scholr

_Phase 1 · Before building · Owner: Product · Status: baseline_

## 1. The one-sentence problem

College students' academic lives are scattered across a dozen disconnected apps — notes, files, attendance, past papers, group chats — with no single, affordable place to organize it all and study smarter.

## 2. Who has this problem

- **Primary — students (17–25).** All streams, global, starting with India. They own the pain daily.
- **Secondary — teachers (27–55).** No lightweight planning/distribution tool; existing LMS platforms are heavy.
- **Tertiary — institutions.** No unified, affordable platform with real analytics; past LMS rollouts failed.

## 3. The pains, concretely

| Pain | What it looks like today | Cost to the student |
|------|--------------------------|---------------------|
| **Scattered materials** | Notes in Google Drive, slides in WhatsApp, photos in the camera roll, PDFs in email. | Wastes time, loses material, panic before exams. |
| **Attendance anxiety** | Manually tallying attendance in a notes app to guess if they can skip a class. | Either over-attends out of fear or bunks and fails the 75% rule. |
| **No PYQ tool** | Downloading past-year papers and eyeballing which topics repeat. | Studies the wrong topics; no data-driven exam prep. |
| **App overload** | Notion + Drive + WhatsApp + a to-do app + a scanner app. | Context-switching fatigue; nothing is connected. |
| **Community isolation** | Good notes die in a WhatsApp group after one semester. | Every batch re-does the same work; no shared knowledge base. |

## 4. Why existing solutions fall short

- **Note apps (Notion, OneNote):** general-purpose, no attendance/PYQ/academic structure, steep setup.
- **Cloud drives (Google Drive):** storage only — no intelligence, no study tools, no reminders.
- **LMS (Moodle, Google Classroom):** institution-first, heavy, teacher-driven; students don't choose them.
- **Single-purpose apps:** an attendance app *or* a flashcard app *or* a scanner — never one connected system.

No competitor combines the four things students actually need in one product.

## 5. Why now

- Smartphone-first student base; WhatsApp is already the default academic channel in India.
- Affordable, capable LLMs (Claude, open models) make AI study tools economically viable at a ₹99/mo price point.
- pgvector + cheap storage make semantic search over a student's own materials practical.
- Post-COVID normalization of digital-first study habits.

## 6. The bet (hypothesis)

> If students get **one app** that saves everything, tells them when it's safe to bunk, turns past papers into a study plan, and answers questions over their own notes — including **from WhatsApp without an install** — they will consolidate away from their scattered tools and a meaningful share will pay ₹99/mo for it.

## 7. What "solved" looks like

- A student's entire semester lives in one place, searchable.
- They open Scholr to decide whether to attend a class.
- They study from AI-generated flashcards/quizzes built on *their* material and PYQ patterns.
- They save a lecture photo to a subject from WhatsApp in 5 seconds.

## 8. Explicit non-goals (at this stage)

- Not a full institutional LMS (grades, fee management, HR).
- Not a social network.
- Not a generic AI chatbot detached from the student's own material.

## 9. Success signal for this phase

The problem is validated when target students, unprompted, describe at least 3 of the 5 pains above and express willingness to try (and ideally pay for) a consolidated solution. See `docs/VALIDATION.md`.

---

Related: [VISION_AND_GOALS.md](VISION_AND_GOALS.md) · [PERSONAS_AND_JOURNEYS.md](PERSONAS_AND_JOURNEYS.md) · canonical scope in `docs/Scholr_PRD_BetaV1.md`.
