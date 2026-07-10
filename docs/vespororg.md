# Vespor — Project Overview & Structure

**The complete, standalone reference for what Vespor is, how it works, and how it's built.**

---

## 1. What Vespor is

**Vespor is an academic second brain for college students** — one place where a student's entire academic life lives: subjects, notes, files, deadlines, and attendance, made useful by AI and connected to a community of peers. It meets students where they already are through a WhatsApp bot, and is built India-first with a student-friendly price.

> **One-line:** the all-in-one academic platform where students save everything, attend smarter, and study with AI.

---

## 2. The problem

A typical college student manages academic life across 6–8 disconnected apps and a dozen WhatsApp groups. The result is daily friction that no single product solves:

- **Scattered materials** — notes, PDFs, and slides spread across cloud drives, the phone gallery, and WhatsApp "graveyards."
- **Attendance anxiety** — a minimum-attendance rule (commonly 75%), tracked by hand: "can I skip tomorrow?"
- **No exam-prep intelligence** — past papers are the best predictor of exams, but analyzed manually, if at all.
- **App overload** — a separate tool (and fee) for notes, storage, flashcards, and quizzes — none aware of each other.
- **Community isolation** — the notes a student needs already exist with a classmate, but there's no organized place to find them.

The student becomes the integration layer between all these tools. That wasted effort — the stitching-together — is the real enemy of learning. **Vespor removes it.**

---

## 3. Who it's for

- **Primary — Students** (17–25, all streams). The daily user. Global ambition, launching in India where the pain is sharpest.
- **Secondary — Teachers** — course planning, material distribution, student insight *(future phase)*.
- **Tertiary — Institutions** — an affordable, modern academic platform with analytics *(future phase)*.

The strategy is bottom-up: win students first, then expand into the teachers and institutions around them.

---

## 4. Core differentiators

Four features that, bundled together, set Vespor apart:

1. **Bunk Calculator** — a real-time "how many classes can I safely skip and stay above the threshold?" counter, with a configurable minimum per subject and forward projection. A delightful, shareable hook.
2. **AI on your own material** — flashcards, quizzes, and explanations generated from the student's *own* notes — not a blank chatbot. The value compounds the more they use it.
3. **WhatsApp bot** — save a note, ask the AI, or check attendance entirely from WhatsApp, with no app to open. Meets students on the channel where academic life already happens.
4. **College-specific community** — a verified, shared library of notes and past papers filtered to the student's own university and branch, with real network effects.

---

## 5. Features

### Free tier
| Feature | Description |
|---|---|
| **Subject library** | Organize all materials by subject (up to 5 subjects). Upload PDFs, docs, images, links. |
| **Notes** | Rich-text notes per subject (auto-save, pin, tag, full-text search). |
| **Tasks & deadlines** | Assignment deadlines, exam dates, to-dos with priorities; on the dashboard. |
| **Attendance tracker** | Mark each class present / absent / late, with per-subject history. |
| **Bunk calculator** | Real-time "safe to bunk?" counter with configurable threshold and projection. |
| **Community library (browse)** | Discover and download verified notes and past papers from peers. |
| **Study dashboard** | Daily streak, subject mastery %, weekly activity chart. |
| **Storage** | 1 GB included. |

### Student Pro — ₹99/month or ₹799/year
| Feature | Description |
|---|---|
| **Unlimited subjects** | No subject cap. |
| **AI flashcard generator** | Generate decks from notes or pasted text; flip study UI with spaced repetition. |
| **AI quiz builder** | MCQ quizzes from subject materials; scoring, results, review mode. |
| **AI concept explainer** | "Explain it simply" / Feynman-style explanations. |
| **AI tutor (RAG chat)** | Ask questions across your own uploaded materials. |
| **Screenshot OCR** | Snap a slide/board/page → extract text → summarize → save to subject. |
| **PYQ intelligence** | Upload past papers → extract questions → pattern analysis → exam prediction. |
| **Lecture capture** | Record lectures, auto-transcribe, turn into smart notes. |
| **WhatsApp bot** | Save notes, ask AI, get reminders, check attendance from chat. |
| **Community upload & verify** | Contribute and verify notes/papers for other students. |
| **Storage** | 10 GB. |
| **Transactional emails** | Task reminders, weekly digest, attendance alerts. |

---

## 6. How it works — the user journey

1. **Sign up** (email or Google) → **onboarding**: choose mode → university → branch → year.
2. Land on the **dashboard** — streak, subject mastery, weekly activity, today's tasks.
3. **Create subjects**; under each: add notes, upload files, mark attendance, track tasks.
4. **Mark attendance** per class → the **bunk calculator** instantly shows how many classes can be skipped.
5. **Generate AI study tools** from your own notes — flashcards and quizzes in seconds.
6. **Browse the community library** for verified notes and past papers from your college.
7. **Link WhatsApp** (Pro) → save notes, ask the AI, and check attendance from chat.
8. **Upgrade to Pro** for unlimited AI, the bot, and more storage.

---

## 7. Pages & routes

### App (student mode)
| Route | Purpose |
|---|---|
| `/dashboard` | Home — streak, mastery cards, activity chart, tasks |
| `/subjects` | Subject library (CRUD, progress cards, filter/sort) |
| `/subjects/[id]` | Subject detail — tabs: Notes / Files / Attendance / Tasks |
| `/attendance` | Attendance tracker + bunk calculator |
| `/study-tools` | AI flashcards, quiz, explainer hub |
| `/community` | Community library (browse, upload, filter by university) |
| `/profile` | Account, plan, WhatsApp link, storage, appearance |

### Auth & marketing
| Route | Purpose |
|---|---|
| `/sign-in`, `/sign-up` | Authentication |
| `/onboarding` | Multi-step onboarding |
| `/` | Landing page |
| `/pricing` | Free vs Pro, checkout |

### Key APIs
Webhooks (auth, payments, messaging), AI endpoints (flashcards, quiz, explain), and CRUD for subjects, notes, tasks, attendance, community, and user/profile.

---

## 8. Tech stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 14 (App Router, TypeScript, `src/`) |
| **Database** | PostgreSQL + pgvector + Storage, via Prisma ORM; Row-Level Security on all tables |
| **Auth** | Clerk (email + Google, webhook-synced) |
| **AI** | Anthropic Claude (study tools, bot) + OpenAI (embeddings, transcription) |
| **Payments** | Stripe (global) + Razorpay (India / UPI) |
| **Messaging** | WhatsApp Cloud API + Resend (email) |
| **UI** | shadcn/ui + Tailwind CSS 3.4, Material Design 3 tokens, Manrope + Inter |
| **State / data** | Zustand + TanStack Query |
| **Editor / UX** | TipTap (rich notes), sonner (toasts), Recharts (charts) |
| **Ops** | Vercel (hosting), PostHog (analytics), Sentry (errors) |

---

## 9. Architecture overview

- **Hybrid rendering** — Next.js App Router serves SSR pages (landing, SEO) and client app screens, with API route handlers for the backend.
- **Data layer** — Prisma against PostgreSQL; pgvector powers semantic search and RAG; **Row-Level Security** ensures one student can never read another's data.
- **Auth** — Clerk manages sessions; a webhook syncs users into the database.
- **AI layer** — server routes call Claude/OpenAI; usage is logged and rate-limited (free tier capped; Pro unlimited under fair use).
- **Storage** — uploaded files in object storage with signed URLs and per-plan limits (1 GB / 10 GB).
- **Payments** — Stripe and Razorpay webhooks update subscription state, which gates Pro features.
- **Messaging** — a WhatsApp webhook receives messages, routes commands (save note / ask AI / bunk check), and replies.

---

## 10. Database schema (44 tables)

PostgreSQL with pgvector; Row-Level Security on every table. Grouped:

- **Core (5):** users, student profiles, universities, subscriptions, storage files.
- **Student mode (27):** subjects, notes (with vector embeddings), tasks, attendance records & settings, flashcard decks & cards, quiz sessions & questions, AI usage logs, streaks, community files, WhatsApp accounts, bot messages, reminders, lectures & segments, OCR captures, PYQ papers & questions, document embeddings, AI conversations, forum posts & replies, study groups & members, achievements.
- **Teacher mode (8) — future phase:** teacher profiles, courses, course materials, enrollments, assignments, submissions, timetable slots, announcements.
- **Institution mode (4) — future phase:** institutions, departments, members, analytics.

The teacher/institution tables are built into the schema from the start so the platform can expand without re-architecting.

---

## 11. Pricing

| | Free | Student Pro |
|---|---|---|
| Price | ₹0 | ₹99/month · ₹799/year (save 33%) |
| Subjects | 5 | Unlimited |
| Storage | 1 GB | 10 GB |
| Notes, tasks, attendance + bunk calc | ✅ | ✅ |
| Community browse | ✅ | ✅ |
| Community upload | ❌ | ✅ |
| AI tools | 3/day trial | Unlimited |
| AI tutor, WhatsApp bot, OCR, PYQ | ❌ | ✅ |

Payments: Razorpay (UPI / net-banking / cards — India) and Stripe (international).
**North Star metric:** Weekly Active Subjects — genuine academic engagement, not vanity logins.

---

## 12. Design system

- **Colors (Material Design 3 tokens):** primary `#3525cd`, secondary `#9d4300`, tertiary `#005338`, surface `#f7f7fb`, with semantic text/border tokens. Light + dark themes via CSS variables — never hardcoded.
- **Typography:** Manrope (headings, numbers) + Inter (body).
- **Icons:** Material Symbols (outlined).
- **Components:** shadcn/ui, themed entirely through the design tokens.

---

## 13. Roadmap

```
MVP  ──▶ July 6, 2026     core product + live AI + billing
Beta ──▶ August 1, 2026   + community, India payments, WhatsApp bot, monitoring
```

- **MVP:** landing, auth, onboarding, dashboard, subjects + detail, notes + files + tasks, attendance + bunk calculator, AI flashcards + quiz, billing, mobile-responsive.
- **Beta V1:** everything in MVP plus the community library, Razorpay (UPI), the WhatsApp bot, the AI explainer, transactional emails, and analytics/monitoring.
- **Future phases:** lecture capture + transcription, full PYQ intelligence, screenshot OCR, AI tutor / RAG chat, gamification, teacher mode, institution mode.

---

## 14. Project / repository structure

```
src/
  app/
    (auth)/        sign-in, sign-up + layout
    (onboarding)/  multi-step onboarding wizard
    (dashboard)/   app shell + all app screens
    api/           route handlers (webhooks, AI, CRUD)
  components/
    ui/            shadcn primitives (themed via tokens)
    layout/        providers, sidebar, topbar
    shared/ onboarding/ …  feature components
  hooks/           custom React hooks
  lib/             utilities, database & service clients
  store/           global state
  styles/  types/
prisma/            schema (44 tables) + seed + security/storage SQL
docs/              product, planning, and spec documentation
```

**Conventions:** TypeScript throughout; Prettier (no semicolons, double quotes, 2-space); semantic design tokens (no hardcoded colors); secrets in environment variables; service clients guarded so the app builds before every integration is connected.

---

## 15. Success metrics (first 30 days post-launch)

| Metric | Target |
|---|---|
| Signups | 500 |
| Pro conversion | 10% |
| Day-7 retention | ≥ 40% |
| Weekly Active Subjects | ≥ 3 per active user |
| Community files at launch | ≥ 100 |
| Lighthouse (key pages) | ≥ 85 |
| Production error rate | < 1% |

---

*Vespor — Project Overview & Structure.*
