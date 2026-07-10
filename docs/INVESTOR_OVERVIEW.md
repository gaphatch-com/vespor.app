# Scholr — Investor Overview

**Holding co:** Tuenx Technologies Pvt. Ltd. · **Studio (operator):** Gaphatch · **Product:** Scholr · **Stage:** Active build (pre-launch)
**Prepared:** June 28, 2026

---

## 1. One-line pitch

**The all-in-one academic platform where students save everything, attend smarter, and study with AI** — an "academic second brain" for college students, India-first, with a WhatsApp bot that meets students where they already are.

---

## 2. The problem

College students juggle their entire academic life across scattered, disconnected tools:

- **Scattered materials** — notes, PDFs, and slides buried in WhatsApp groups ("WhatsApp graveyards"), Google Drive, and phone galleries.
- **Attendance anxiety** — no easy way to know "how many classes can I safely skip?"
- **No exam-prep intelligence** — past-year-question (PYQ) analysis is done manually, if at all.
- **App overload** — a different app for notes, tasks, storage, and study, none of them talking to each other.
- **Community isolation** — no shared library of verified notes/papers from peers at the same college.

The result is *academic chaos*. Scholr replaces it with one intelligent, organized, affordable platform.

---

## 3. The product

Scholr brings everything a student manages into one place, then layers AI and community on top.

| Pillar | What it does |
|---|---|
| 🗂️ **Organize** | Subjects, rich-text notes (TipTap), file storage (PDFs/docs/images/links) |
| ✅ **Plan** | Tasks, deadlines, exam dates with priorities, surfaced on the dashboard |
| 📊 **Attend smarter** | Per-lecture attendance + a **Bunk Calculator** — real-time "safe to bunk?" counter with forward projection |
| 🤖 **Study with AI** | AI flashcard generator, quiz builder, and a Feynman-style concept explainer (powered by Claude) |
| 🌐 **Community** | Shared library of student-contributed, verified notes and PYQs by college/branch |
| 💬 **WhatsApp bot** | Save notes, ask AI, get reminders — entirely from WhatsApp, no app install needed |

---

## 4. Why Scholr wins — the moat

Four features form the competitive moat. No competitor has built all four together:

1. **🟠 WhatsApp Bot** — Save notes, ask AI, get reminders from WhatsApp. Works on any phone, no install. **Zero competitors have this.**
2. **🔵 PYQ Intelligence** — Upload past papers → AI extracts questions → pattern analysis → topic-frequency chart → exam prediction. Built-in, not a bolt-on.
3. **🟢 Screenshot OCR / "Graveyard"** — Snap any slide, whiteboard, or textbook page → auto-extract text → AI summarize → save to subject. Turns every lecture photo into searchable notes.
4. **🟣 Attendance + Bunk Calculator** — Real-time "safe to bunk?" counter with a configurable threshold per subject. An instant conversation starter and viral hook with students.

---

## 5. Market & users

- **Primary — Students** (ages 17–25, all streams). Global ambition, **starting with India.**
- **Secondary — Teachers** (lecturers/professors): course planning, material distribution, student insight *(Phase 2)*.
- **Tertiary — Institutions** (principals/deans/HODs): affordable, modern academic platform with analytics *(Phase 3)*.

The long-term vision is a **unified academic ecosystem connecting students, teachers, and institutions** — Scholr starts by owning the student relationship, then expands upward into teacher and institution modes (the data schema for both is already built).

---

## 6. Business model

Freemium SaaS with a low, student-friendly price point.

| | **Free** | **Student Pro — ₹99/mo or ₹799/yr** |
|---|---|---|
| Subjects | Up to 5 | Unlimited |
| Storage | 1 GB | 10 GB |
| Notes, Tasks, Attendance + Bunk calc | ✅ | ✅ |
| Community library (read) | ✅ | ✅ |
| Community upload & verify | ❌ | ✅ |
| AI tools (flashcards, quiz, explainer) | 3/day trial | Unlimited |
| AI tutor / RAG chat | ❌ | ✅ |
| WhatsApp bot | ❌ | ✅ |
| Screenshot OCR · PYQ intelligence | ❌ | ✅ |
| Transactional emails | ❌ | ✅ |

- **Annual plan saves 33%** (₹799 vs ₹1,188).
- **Payments:** Razorpay (UPI / net-banking / cards — primary for India) + Stripe (international cards).
- **Future revenue lines:** Teacher Mode and Institution Mode (B2B2C licensing to colleges).

---

## 7. Traction targets (within 30 days of launch)

| Metric | Target |
|---|---|
| Signups | 500 total users |
| Paid conversions | 50 Student Pro (10% conversion) |
| Day-7 retention | ≥ 40% |
| AI feature usage | ≥ 60% of Pro users create ≥ 1 flashcard deck |
| WhatsApp activation | ≥ 30% of Pro users link WhatsApp |
| Community uploads | ≥ 100 verified files at launch |

**North Star Metric: Weekly Active Subjects** — a subject a student actively interacts with (note, file, attendance, or AI tool) in a 7-day window. This measures genuine academic engagement, not vanity logins.

---

## 8. Technology

A modern, production-grade, scalable stack — not a no-code prototype.

- **Frontend / API:** Next.js 14 (App Router, TypeScript) on Vercel
- **Data:** Supabase (PostgreSQL + **pgvector** for AI search + Storage), Prisma ORM, Row-Level Security on all tables
- **Auth:** Clerk (email + Google, webhook-synced)
- **AI:** Anthropic **Claude** (study tools, bot) + OpenAI (embeddings + Whisper transcription)
- **Payments:** Stripe (global) + Razorpay (India/UPI)
- **Messaging:** WhatsApp Cloud API + Resend (email)
- **Ops:** PostHog (analytics) · Sentry (error monitoring)
- **Database:** **44-table schema** already designed — 5 core, 27 student, 8 teacher (Phase 2), 4 institution (Phase 3). The future ecosystem is architected in from day one.

---

## 9. Status & roadmap

The product is being built in two milestones with hard ship dates.

```
MVP (investor-ready core) ──▶ July 6, 2026
Full Beta V1 ──────────────▶ August 1, 2026
```

**✅ Already complete (foundation, code written & building green):**
- Next.js 14 scaffold, design system (Material Design 3 tokens), light/dark theming
- Full **44-model database schema** + pgvector + Row-Level Security + 22 seeded Indian universities
- **Clerk authentication** — sign-in/up, route protection, webhook→DB user sync
- App shell + onboarding UI (sidebar, topbar, multi-step onboarding wizard)
- Private GitHub repo with CI (lint + type-check + build on every push), tagged pre-release `v0.1.0`

**🎯 MVP (→ July 6):** 8 screens + live AI — landing, auth, onboarding, dashboard (real data), subject library + detail, notes + tasks, attendance + **bunk calculator**, **AI flashcards + quiz**, Stripe billing, mobile-responsive.

**🚀 Beta V1 (→ Aug 1):** Everything in MVP **plus** community library, Razorpay (UPI), **WhatsApp bot**, AI explainer, Resend emails, PostHog + Sentry monitoring.

**Phase 2+ (post-launch):** lecture recording + Whisper, full PYQ intelligence, screenshot OCR, AI tutor/RAG chat, Telegram bot, gamification, **Teacher mode**, **Institution mode**.

> **What investors get at launch:** a fully working product at a live URL — real auth, real database, real AI, real payments, and a WhatsApp bot you can actually text. Not a prototype. Not a Figma mockup. A real product any student can sign up for and use today.

---

## 10. Corporate structure & investment

Scholr is the **first venture of Gaphatch**, the validation-first venture studio operated under the **Tuenx Technologies Pvt. Ltd.** holding company.

- **Holding company:** Tuenx Technologies Pvt. Ltd. — owns Gaphatch, provides capital, and sits in the background.
- **Operator:** Gaphatch — the studio that runs Scholr day-to-day.
- **IP:** currently held by the holding company under the studio model, transferring to the venture on spin-out per agreement.
- **Path:** Scholr is being built within the studio toward launch; an independent, holding-company-backed **spin-out** is the studio's default path for a venture that reaches strong product-market fit. *(See [`Gaphatch.md`](./Gaphatch.md).)*

**Status: not raising capital yet.** The current focus is shipping the MVP/Beta and proving live traction. Any future investment terms (and whether into a Scholr spin-out or the studio) would be formalized at that stage. Indicative economics: [`FINANCIALS.md`](./FINANCIALS.md).

> Founder–studio alignment: the founder is CEO of the holding company and head of the studio, so strategic direction, IP, and the venture are tightly aligned — with equity/IP terms formalized at spin-out.

---

## 11. Why now / what we're looking for

**Why Scholr, why now:**
- **Live, working product** (not slides) — a demo where the bunk calculator opens the conversation and the AI flashcard generator closes the room.
- **India-first wedge** with a globally scalable model and a clear B2B2C expansion path into teachers and institutions.
- **Defensible moat** — four features no competitor has bundled, with the AI and ecosystem schema already architected.
- **Capital-efficient build** — foundation already shipped; the critical path to launch is execution, not invention.

**What we're looking for right now (not a fundraise):** early users and design-partner colleges, product feedback, and introductions into student communities. We'll revisit investment once live traction is in hand.

---

*Scholr · a Gaphatch venture · Tuenx Technologies Pvt. Ltd. · Confidential — for investor review.*
