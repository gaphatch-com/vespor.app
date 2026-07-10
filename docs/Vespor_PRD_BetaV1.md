# Vespor — Product Requirements Document
**Beta V1 · June 2026 · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.**

---

## Document Information

| Field | Value |
|-------|-------|
| Product | Vespor |
| Version | Beta V1 |
| Author | Gaphatch — digital venture studio (Tuenx Technologies Pvt. Ltd.) |
| Status | Active — Build Phase |
| Last updated | June 27, 2026 |
| Build start | June 26, 2026 |
| Release date | August 1, 2026 (MVP: July 6, 2026) |
| North Star | Weekly Active Subjects |

> This PRD is the single source of truth for Vespor Beta V1. Every feature, screen, API endpoint, and design decision references this document. If it is not in this PRD, it is not in Beta V1.

---

## Table of Contents

1. [Document Overview](#1-document-overview)
2. [Product Vision & Mission](#2-product-vision--mission)
3. [Target Users](#3-target-users)
4. [Core Differentiators](#4-core-differentiators)
5. [Feature Scope — Beta V1](#5-feature-scope--beta-v1)
6. [Pages & Routes](#6-pages--routes)
7. [Tech Stack](#7-tech-stack--locked)
8. [Database Schema](#8-database-schema--44-tables)
9. [Pricing Model](#9-pricing-model)
10. [Build Plan — 35 Days / 5 Sprints](#10-build-plan--35-days--5-sprints)
11. [Design System](#11-design-system)
12. [Success Metrics](#12-success-metrics)
13. [Out of Scope — Phase 2+](#13-out-of-scope--phase-2)

---

## 1. Document Overview

This PRD defines what Vespor is, what it does, who it is for, and exactly what needs to be built in Beta V1. Every feature, screen, API, and design decision should reference this document. If it is not in this PRD, it is not in Beta V1. All build, design, and QA decisions must trace back to a requirement stated here.

---

## 2. Product Vision & Mission

### Vision

Vespor is the academic second brain for college students globally — and the platform that connects students, teachers, and institutions in one unified academic ecosystem.

Every student deserves a single place where their entire academic life lives — every file, every lecture, every note, every exam — organized, searchable, and made useful by AI. Every teacher deserves a tool that makes course planning, material distribution, and student insight effortless. Every institution deserves an affordable, modern academic platform that their students and teachers actually want to use.

### Mission

To eliminate academic chaos — the scattered files, the WhatsApp graveyards, the manual PYQ analysis, the attendance anxiety, the disconnected apps — and replace it with one intelligent, organized, affordable platform that works for every student, in every college, in every country.

> **One-line pitch:** The all-in-one academic platform where students save everything, attend smarter, and study with AI.

---

## 3. Target Users

### Primary — Students
College students aged 17–25. All streams. Global, starting with India.
**Core pain:** Scattered materials, attendance anxiety, no PYQ tool, app overload, community isolation.

### Secondary — Teachers
College lecturers and professors aged 27–55.
**Core pain:** No planning tool, manual material distribution, no student insight, complex LMS.

### Tertiary — Institutions
College principals, deans, and HODs.
**Core pain:** No unified platform, failed LMS implementations, no analytics, expensive solutions.

---

## 4. Core Differentiators

The following four features are Vespor's primary competitive moat. No competitor has built all four together. These are what make Vespor defensible.

### 🟠 WhatsApp Bot
Save notes, ask AI, get reminders — all from WhatsApp. No sign-in required after initial link. Zero competitors have this. Works on any phone, no app install needed.

### 🔵 PYQ Intelligence
Upload past year question papers → AI extracts questions → pattern analysis → topic frequency chart → exam prediction. Built into the platform, not a bolt-on tool.

### 🟢 Screenshot OCR / Graveyard
Snap any slide, whiteboard, or textbook page → auto-extract text → AI summarize → save to subject. Turns every lecture photo into searchable notes.

### 🟣 Attendance + Bunk Calculator
Mark attendance per lecture. Real-time "safe to bunk?" counter with configurable threshold per subject. Forward projection shows exactly how many classes remain. Instant conversation starter with students.

---

## 5. Feature Scope — Beta V1

### 5.1 Free Tier Features

| Feature | Description |
|---------|-------------|
| **Subject Library** | Organize all academic materials by subject. Up to 5 subjects on free plan. Upload PDFs, docs, images, links. |
| **Notes** | Rich text notes per subject using TipTap editor. Auto-save. Pin, tag, and full-text search. |
| **Task & Deadline Tracker** | Assignment deadlines, exam dates, to-do items with priority levels. Integrated with home dashboard. |
| **Attendance Tracker** | Mark attendance per lecture (present / absent / late). Per-subject attendance history. |
| **Bunk Calculator** | Real-time "safe to bunk?" counter with configurable minimum threshold per subject. Forward projection. |
| **Community Library (read)** | Browse and download verified notes and PYQs from peers at the same college and branch. |
| **Streak & Study Dashboard** | Daily study streak, subject mastery %, weekly activity chart, progress tracking. |
| **Storage** | 1 GB file storage included on free plan. |

### 5.2 Student Pro Features — ₹99/mo · ₹799/yr

| Feature | Description |
|---------|-------------|
| **Unlimited Subjects** | No subject cap. Students can organize every course they take. |
| **AI Flashcard Generator** | Generate flashcard decks from notes or pasted text via Claude API. Deck management and flip UI with spaced repetition. |
| **AI Quiz Builder** | MCQ generator from subject materials. Full quiz session flow with scoring, results screen, and review mode. |
| **AI Concept Explainer** | Feynman-style concept explainer. "Explain like I'm 5" mode. Free tier capped at 3 uses/day. |
| **Lecture Hub — Audio Capture** | Record lectures in-app. Whisper transcription. Auto-chapter, smart notes, doubt detection. |
| **Screenshot OCR** | Snap board/slides/textbook → auto-extract text → AI summarize → save to subject. |
| **PYQ Intelligence** | Upload past year papers → question extraction → pattern analysis → exam prediction. |
| **AI Tutor / RAG Chat** | Ask questions about your own uploaded materials. Claude-powered with RAG over subject content. |
| **WhatsApp Bot** | Save notes, query AI, get reminders — all via WhatsApp. Linked to user account after phone verification. |
| **Community Upload & Verify** | Upload and verify community notes and PYQs for other students. |
| **10 GB Storage** | 10 GB file storage for Pro users. |
| **Transactional Emails** | Task reminders, weekly digest, attendance alerts via Resend. |

### 5.3 Teacher Mode — Phase 2 (not in Beta V1)

Course planner, student analytics, assignment management, grade book.

### 5.4 Institution Mode — Phase 3 (not in Beta V1)

Admin dashboard, bulk onboarding, college-wide analytics, custom branding.

---

## 6. Pages & Routes

### Auth

| Route | Name | Description |
|-------|------|-------------|
| `/sign-in` | Sign in | Clerk-powered auth. Email + Google. |
| `/sign-up` | Sign up | Clerk-powered registration with email verification. |
| `/onboarding` | Onboarding | Multi-step: mode select → university → branch → year → dashboard. |

### Core App — Student Mode

| Route | Name | Description |
|-------|------|-------------|
| `/dashboard` | Home dashboard | Streak, subject mastery cards, weekly activity chart (Recharts), task list, continue learning. All real Supabase data. |
| `/subjects` | Subject library | Subject list with progress cards, CRUD, color picker, filter and sort. |
| `/subjects/[id]` | Subject detail | Grade display, tab layout: Notes / Files / Attendance / Tasks / PYQs. |
| `/attendance` | Attendance tracker | Per-subject attendance marking, weekly timetable view, bunk calculator. |
| `/study-tools` | AI study tools | Flashcard generator, quiz builder, concept explainer, AI tools hub page. |
| `/community` | Community library | File grid by college/branch, upload flow, download counter, university filter. |
| `/profile` | Profile & settings | Account info, plan status, WhatsApp link, storage usage, appearance, danger zone. |

### Marketing

| Route | Name | Description |
|-------|------|-------------|
| `/` | Landing page | Hero, features, pricing, testimonials (seeded), waitlist CTA. SSR for SEO. |
| `/pricing` | Pricing | Free vs Pro comparison, FAQ, Stripe/Razorpay checkout. |

### API Routes

| Route | Description |
|-------|-------------|
| `POST /api/webhooks/clerk` | Handles user.created, user.updated, user.deleted → syncs to Supabase. |
| `POST /api/webhooks/stripe` | Handles subscription events → updates subscriptions table. |
| `POST /api/webhooks/razorpay` | Handles India payment events → updates subscriptions table. |
| `POST /api/webhooks/whatsapp` | Receives WhatsApp Cloud API messages → processes commands. |
| `POST /api/ai/flashcards` | Claude API — generate flashcard decks from text input. |
| `POST /api/ai/quiz` | Claude API — generate MCQ quiz from subject materials. |
| `POST /api/ai/explain` | Claude API — Feynman-style concept explanation. |
| `GET /api/user/me` | Returns current user with profile and subscription. |

---

## 7. Tech Stack — Locked

The following stack is locked for Beta V1. No changes without a decision record.

| Service / Library | Role |
|-------------------|------|
| **Next.js 14 (App Router)** | Frontend + API routes. Hybrid SSR/CSR. Deployed on Vercel. |
| **Supabase** | PostgreSQL + pgvector + Storage (S3-compatible) + Realtime. Row Level Security enforced on all tables. |
| **Prisma** | ORM for type-safe database queries. Schema migrations via Prisma Migrate. |
| **Clerk** | Authentication — sign up, sign in, sessions, webhooks synced to Supabase users table. |
| **Anthropic Claude API** | AI study tools (flashcards, quiz, explainer), WhatsApp bot AI, content generation. |
| **OpenAI (Embeddings + Whisper)** | text-embedding-3-small for pgvector. Whisper for lecture audio transcription. |
| **Stripe** | Global subscription billing. Webhooks update plan in Supabase. |
| **Razorpay** | India payments — UPI, net banking, cards. ₹99/mo, ₹799/yr. |
| **Resend** | Transactional email — welcome, reminders, digest, upgrade confirmation. |
| **WhatsApp Cloud API** | Bot integration. Webhook receiver in Next.js API routes. |
| **Vercel** | Deployment. Edge functions for AI. Cron for background jobs. |
| **PostHog** | Product analytics, session recordings, feature flags, funnel analysis. |
| **Sentry** | Error tracking and performance monitoring. Source maps for readable stack traces. |
| **shadcn/ui + Tailwind CSS** | Component library and styling. Zustand for global state. TanStack Query for data fetching. |
| **TipTap** | Rich text notes editor with auto-save, collaborative-ready architecture. |

---

## 8. Database Schema — 44 Tables

PostgreSQL on Supabase with pgvector extension enabled. Row Level Security enforced on all tables. All tables include `created_at` and `updated_at` unless noted. (Groups below sum to 44: 5 + 27 + 8 + 4.)

### Core — All Modes (5 tables)

| Table | Description |
|-------|-------------|
| `users` | Central user record. clerk_id, email, mode, plan, streak, storage_used. |
| `student_profiles` | Extended student data — university, branch, year, batch. |
| `universities` | University registry. Seeded with 20 Indian universities. |
| `subscriptions` | Stripe/Razorpay subscription state per user — plan, status, expires_at. |
| `storage_files` | All uploaded files — bucket path, size, mime_type, subject linkage. |

### Student Mode (27 tables)

| Table | Description |
|-------|-------------|
| `subjects` | Student's subjects — name, code, credit_hours, color, mastery_score. |
| `notes` | Rich text notes — TipTap JSON content, pinned, tags, vector embedding (1536d). |
| `tasks` | Assignments/deadlines — due_at, priority, subject_id, completed. |
| `attendance_records` | Per-lecture attendance — status (present/absent/late), date, subject. |
| `attendance_settings` | Min threshold % per subject for bunk calculator. |
| `flashcard_decks` | Named card collections — title, subject_id, card_count. |
| `flashcards` | AI or manual cards — front, back, difficulty, last_reviewed. |
| `quiz_sessions` | Quiz attempts — score, total, subject_id, completed_at. |
| `quiz_questions` | MCQ pool — question, options[], correct_index, explanation. |
| `ai_usage_logs` | Per-feature AI usage tracking for rate limiting and analytics. |
| `streaks` | Daily study streak history — date, maintained. |
| `community_files` | Shared files — uploader_id, university_id, verified, downloads. |
| `whatsapp_accounts` | Linked WhatsApp numbers — phone, verified, linked_at. |
| `bot_messages` | WhatsApp bot message log — platform, direction, content, command. |
| `reminders` | Scheduled reminders — trigger_at, channel, task_id. |
| `lectures` | Lecture recordings — audio_url, transcript, duration, chapter_markers. |
| `lecture_segments` | Chunked transcript segments with embeddings for semantic search. |
| `ocr_captures` | Screenshot OCR results — image_url, extracted_text, summary, subject_id. |
| `pyq_papers` | Uploaded past year papers — year, exam_type, subject_id, file_url. |
| `pyq_questions` | Extracted questions from PYQ papers — topic, frequency, predicted. |
| `document_embeddings` | pgvector embeddings for RAG — content_chunk, embedding, file_id. |
| `ai_conversations` | AI tutor chat history — messages[], subject_id, created_at. |
| `forum_posts` | Community forum — title, body, subject_id, votes, university_id. |
| `forum_replies` | Replies to forum posts — body, votes, accepted. |
| `study_groups` | Peer groups — name, university_id, subject_id, member_count. |
| `group_members` | Group membership — user_id, group_id, role, joined_at. |
| `achievements` | Gamification badges — type, earned_at, user_id. |

### Teacher Mode — Phase 2 (8 tables)

| Table | Description |
|-------|-------------|
| `teacher_profiles` | Extended profile — department, institution_id, designation. |
| `courses` | Course definitions — code, name, semester, teacher_id. |
| `course_materials` | Teacher-distributed materials — file_id, course_id, visible_to_students. |
| `course_enrollments` | Student → course mapping — student_id, course_id, enrolled_at. |
| `assignments` | Teacher-created assignments — title, due_at, course_id, total_marks. |
| `submissions` | Student submissions — student_id, assignment_id, file_url, marks. |
| `timetable_slots` | Weekly timetable — day, start_time, end_time, room, course_id. |
| `announcements` | Course announcements — body, pinned, course_id, created_at. |

### Institution Mode — Phase 3 (4 tables)

| Table | Description |
|-------|-------------|
| `institutions` | College records — name, address, domain, logo_url, plan. |
| `departments` | Departments/branches — name, code, institution_id, HOD. |
| `institution_members` | User → institution mapping — role (admin/teacher/student). |
| `institution_analytics` | Aggregated institution-level metrics — daily snapshot, engagement. |

---

## 9. Pricing Model

| Feature | Free | Student Pro |
|---------|------|-------------|
| **Price** | ₹0 | ₹99/month or ₹799/year |
| Subjects | Up to 5 | Unlimited |
| Storage | 1 GB | 10 GB |
| Notes | Unlimited | Unlimited |
| Tasks & tracker | ✅ | ✅ |
| Attendance + Bunk calc | ✅ | ✅ |
| Community (read) | ✅ | ✅ |
| Community upload | ❌ | ✅ |
| AI tools (flashcards, quiz, explainer) | 3/day trial | Unlimited |
| AI tutor / RAG chat | ❌ | ✅ |
| WhatsApp bot | ❌ | ✅ |
| Screenshot OCR | ❌ | ✅ |
| PYQ intelligence | ❌ | ✅ |
| Transactional emails | ❌ | ✅ |

### Payment Methods — India
- **Razorpay** — UPI, net banking, debit/credit cards (primary for India)
- **Stripe** — International cards (global)
- Annual plan saves 33% vs monthly (₹799 vs ₹1,188)

---

## 10. Build Plan — 35 Days / 5 Sprints

**June 26 → August 1, 2026 · Jira project: VESPORV1 · Board ID: 167**

### Sprint 1 — Foundation + Auth + Onboarding
**Jun 26 – Jul 2**

| Day | Task |
|-----|------|
| D1 | Project scaffold — Next.js 14, Tailwind MD3 tokens, Manrope+Inter, folder structure, Git, Vercel deploy |
| D2 | Supabase + Prisma — pgvector, full 39-table schema migration, RLS policies, university seed |
| D3 | Clerk auth — sign-up/sign-in pages, middleware, webhook sync to Supabase users table |
| D4 | Onboarding flow — multi-step: mode → university → branch → year → student_profiles |
| D5 | App shell — sidebar, topbar, shadcn/ui components, Zustand store, TanStack Query |
| D6–7 | Buffer — E2E test, fixes, staging deploy |

### Sprint 2 — Dashboard + Subjects + Notes + Files
**Jul 3 – Jul 9**

| Day | Task |
|-----|------|
| D8 | Home dashboard — streak, mastery cards, Recharts activity chart, task list widget |
| D9 | Subject library — CRUD, color picker, progress cards, filter/sort |
| D10 | Subject detail — tab layout (notes/files/attendance/tasks), grade display |
| D11 | File upload — Supabase Storage, drag-drop, 1GB/10GB limits, storage meter |
| D12 | Notes editor — TipTap, auto-save, pin, tags, full-text search |
| D13 | Task tracker — CRUD, due dates, priority, subject linkage, dashboard integration |
| D14 | Buffer — mobile pass, loading skeletons, empty states |

### Sprint 3 — Attendance + AI Study Tools
**Jul 10 – Jul 16**

| Day | Task |
|-----|------|
| D15 | Attendance tracker — mark present/absent/late, weekly timetable view |
| D16 ⭐ | Bunk calculator — ring chart, threshold config, forward projection logic |
| D17 ⭐ | AI flashcard generator — Claude API, decks, flip UI, spaced repetition |
| D18 | AI quiz builder — MCQ generator, session flow, scoring, results screen |
| D19 | AI concept explainer — Feynman mode, study-tools page, free tier limits |
| D20–21 | Buffer — streaming, rate limits, error handling, AI polish |

### Sprint 4 — Community + Billing + WhatsApp Bot
**Jul 17 – Jul 23**

| Day | Task |
|-----|------|
| D22 | Community library — file grid, upload, verification, university filter |
| D23 | Stripe billing — subscription, webhook handler, free→pro upgrade flow |
| D24 | Razorpay — UPI/India payments, ₹99/mo + ₹799/yr, webhook → subscriptions table |
| D25 ⭐ | WhatsApp bot core — webhook receiver, phone verify, "save note", "ask AI" |
| D26 | WhatsApp bot — reminders, bunk check command, account linking in settings |
| D27 | Profile + settings — plan status, WhatsApp link, storage usage, appearance |
| D28 | Buffer — billing flows, WhatsApp end-to-end test, community edge cases |

### Sprint 5 — Polish + Landing Page + Submit
**Jul 24 – Aug 1**

| Day | Task |
|-----|------|
| D29 | Landing page — hero, features, pricing, testimonials, waitlist CTA, SSR/SEO |
| D30 | Mobile + responsive — bottom nav, touch gestures, iOS/Android viewport testing |
| D31 | Performance + monitoring — Sentry, PostHog, loading skeletons, Lighthouse ≥ 85 |
| D32 | Transactional emails — Resend, welcome, digest, upgrade confirmation |
| D33 | Seed data + demo account — 5 subjects, notes, flashcards, walkthrough script |
| D34 | Final QA + production deploy + custom domain |
| D35 🚀 | **SUBMIT — Vespor Beta V1 live · Aug 1** |

---

## 11. Design System

### Color Tokens — Material Design 3

| Token | Hex | Usage |
|-------|-----|-------|
| Primary | `#3525cd` | CTAs, active states, links, primary buttons |
| Secondary | `#9d4300` | Accents, highlights, secondary actions |
| Tertiary | `#005338` | Success states, positive indicators, submit actions |
| Surface | `#f7f7fb` | Page background, card surfaces, subtle fills |
| Text primary | `#0f0e1a` | All body text, headings, main content |
| Text secondary | `#5b5a6e` | Supporting text, descriptions, captions |
| Text tertiary | `#9998aa` | Hints, placeholders, metadata |
| Border | `#e4e3ef` | All borders, dividers, card outlines |

### Typography

| Role | Family | Weights | Usage |
|------|--------|---------|-------|
| Display | Manrope | 600, 700, 800 | H1–H3, dashboard numbers, hero text, logo |
| Body | Inter | 400, 500 | All body text, labels, descriptions, captions, UI |

### Icons
Material Symbols (outlined variant) loaded via Google Fonts. Icon size: 20px inline, 24px decorative. No filled or rounded variants in Beta V1.

### Component Library
shadcn/ui components used: Button, Card, Input, Badge, Dialog, Sheet, Tabs, Avatar, DropdownMenu, Separator, Skeleton, Toast. All themed with Vespor design tokens via Tailwind CSS variables.

---

## 12. Success Metrics

### North Star Metric: Weekly Active Subjects

A student has a "weekly active subject" when they interact with at least one piece of content (note, file, attendance record, AI tool) for that subject within a 7-day window. This measures genuine academic engagement, not just logins.

### Beta V1 Launch Targets — within 30 days of August 1

| Metric | Target |
|--------|--------|
| Signups | 500 total users |
| Paid conversions | 50 Student Pro subscribers (10% conversion) |
| Weekly Active Subjects | ≥ 3 per active user on average |
| Day-7 retention | ≥ 40% of new users return on Day 7 |
| AI feature usage | ≥ 60% of Pro users generate at least 1 flashcard deck |
| WhatsApp activation | ≥ 30% of Pro users link their WhatsApp number |
| Bunk calculator usage | ≥ 70% of active users add at least 1 attendance subject |
| Community uploads | ≥ 100 verified files in community library at launch |
| Lighthouse score | ≥ 85 on all key pages |
| API error rate | < 1% in production (monitored via Sentry) |

---

## 13. Out of Scope — Phase 2+

The following are explicitly deferred. They must not enter Beta V1 scope.

### Phase 2 Features
- Lecture recording + Whisper transcription
- PYQ intelligence full pipeline
- Screenshot OCR pipeline
- AI tutor / RAG chat over uploaded documents
- Telegram bot
- Mind maps
- Advanced community features (groups, forum, voting)

### Platform Modes
- Teacher mode (Phase 2)
- Institution mode (Phase 3)

### Gamification
- Achievements and badges system
- Leaderboards
- Referral program

### Mobile Apps
- React Native iOS app
- Android native app (separate codebase)

### International
- Multi-language / localization
- Non-India payment methods beyond Stripe global

---

> **What ships on August 1:** A fully working product at a live URL — real auth, real database, real AI features, real payments, and a WhatsApp bot you can actually text. Not a prototype. Not a Figma mockup. An actual product any student can sign up for and use today. That is the difference between getting a meeting and getting a term sheet.

---

*Vespor · Product Requirements Document · Beta V1 · June 2026 · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
