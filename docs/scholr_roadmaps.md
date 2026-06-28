# Scholr — Roadmaps

---

## Tab 1: 9-Day Investor Sprint

**June 26 → July 6, 2026 · MVP release**
**Release date: July 6**

### Stats

| Days | Screens | Live AI | Submit |
|------|---------|---------|--------|
| 9 | 8 | 1 | Jul 6 |

### Scope

**Built in 9 days**
- Landing page (investor-quality)
- Sign up / sign in — Clerk auth
- Onboarding flow
- Home dashboard — real data
- Subject library + detail
- Rich text notes (TipTap)
- Attendance + bunk calculator
- AI flashcards + quiz
- Stripe billing
- Mobile responsive

**Post-MVP**
- WhatsApp / Telegram bot
- Lecture recording + Whisper
- PYQ intelligence
- Screenshot OCR
- Community library
- AI tutor / RAG chat
- Teacher + institution modes
- Razorpay (UPI)
- PostHog analytics
- Sentry monitoring

---

### Day-by-Day Timeline

| Day | Date | Type | Feature | Details |
|-----|------|------|---------|---------|
| 1 | Jun 26 | `build` | **Project scaffold** | Next.js 14 app router · Tailwind + MD3 color tokens · Manrope + Inter · ESLint/Prettier · Git repo · deploy to Vercel |
| 2 | Jun 27 | `build` | **Supabase + Clerk auth** | Supabase project · core schema migration · Clerk sign-up/sign-in · protected routes middleware · webhook → user sync |
| 3 | Jun 28 | `build` | **Onboarding + app shell** | Multi-step onboarding (mode → university → branch → year) · sidebar nav · topbar · layout wrapper · shadcn/ui components |
| 4 | Jun 29 | `build` | **Dashboard + subjects** | Home dashboard with real Supabase data · streak counter · mastery cards · Recharts activity chart · subject library CRUD |
| 5 | Jun 30 | `build` | **Notes + file upload** | TipTap rich text notes · auto-save · Supabase Storage upload · PDF/image/doc support · task tracker per subject |
| 6 | Jul 1 | `build` | **Attendance + bunk calculator** | Attendance marking UI · per-subject attendance ring · "safe to bunk?" calculator · threshold config · projection logic |
| 7 ⭐ | Jul 2 | `AI` | **AI study tools — demo centrepiece** | Claude API · flashcard generator · quiz builder · concept explainer · AI study tools page — the feature that closes investors |
| 8 | Jul 3 | `design` | **Landing page + billing** | Investor-quality landing page · hero with product screenshot · pricing section · Stripe billing · free → pro upgrade flow |
| 9 | Jul 4 | `polish` | **QA + seed data + demo prep** | Mobile pass · bug fixes · seed demo account · record demo video · investor one-pager · full end-to-end flow test |
| 🚀 | Jul 6 | `submit` | **MVP release** | Live URL · demo video · investor deck · one-pager · waitlist open · GitHub repo (private) · ship |

---

> **Why this wins with investors**
>
> A live URL with real auth, real data, and real AI beats 50 slides. The bunk calculator is an instant talking point. The AI flashcard demo closes the room.

---
---

## Tab 2: Beta V1 — 35-Day Build Plan

**June 26 → August 3, 2026 · Full-stack Beta V1 release**
**Release date: August 3**

### Stats

| Days | Weeks | Screens | DB Tables | Submit |
|------|-------|---------|-----------|--------|
| 35 | 5 | 10+ | 44 | Aug 3 |

### Scope

**Built by August 3**
- Landing page · auth · onboarding
- Home dashboard — real Supabase data
- Subject library + detail + file upload
- Rich text notes (TipTap) + tasks
- Attendance tracker + bunk calculator
- AI flashcards + quiz + explainer
- Community library (read + upload)
- Stripe billing + Razorpay (UPI)
- WhatsApp bot (save + AI query)
- Resend emails · PostHog · Sentry

**Phase 2+ (after August 3)**
- Lecture recording + Whisper
- PYQ intelligence (full pipeline)
- Screenshot OCR
- AI tutor / RAG chat
- Telegram bot
- Mind maps
- Advanced community (groups, forum)
- Gamification + achievements
- Teacher mode (Phase 2)
- Institution mode (Phase 3)

---

### Week-by-Week Plan

---

#### Week 1 — Foundation + auth + onboarding
**Jun 26 – Jul 2**

| Day | Date | Type | Feature | Details |
|-----|------|------|---------|---------|
| D1 | Jun 26 | `build` | **Project scaffold** | Next.js 14 app router · Tailwind + MD3 tokens · Manrope + Inter · ESLint/Prettier · Git · Vercel deploy |
| D2 | Jun 27 | `build` | **Supabase + Prisma** | Supabase project · pgvector · core schema migration · Prisma ORM · RLS policies on all tables |
| D3 | Jun 28 | `build` | **Clerk auth** | Sign-up / sign-in pages · protected route middleware · Clerk webhook → Supabase user sync |
| D4 | Jun 29 | `build` | **Onboarding flow** | Multi-step (mode → university → branch → year) · write to student_profiles · redirect to dashboard |
| D5 | Jun 30 | `design` | **App shell + components** | Sidebar nav · topbar · layout wrapper · shadcn/ui base · Zustand store · TanStack Query config |
| D6–7 | Jul 1–2 | `buffer` | **Review + fixes** | Test auth flow end-to-end · push to Vercel staging · code review · week 1 debrief |

---

#### Week 2 — Dashboard + subjects + notes + files
**Jul 3 – Jul 9**

| Day | Date | Type | Feature | Details |
|-----|------|------|---------|---------|
| D8 | Jul 3 | `build` | **Home dashboard** | Streak counter · mastery cards · Recharts activity chart · task widget · continue learning — all real data |
| D9 | Jul 4 | `build` | **Subject library** | Subject list · CRUD · progress % cards · colour picker · filter + sort |
| D10 | Jul 5 | `build` | **Subject detail page** | Tab layout (notes / files / attendance / tasks) · grade display · subject stats header |
| D11 | Jul 6 | `build` | **File upload** | Supabase Storage · drag-drop UI · PDF/image/doc · file list with preview · 1GB/10GB limits |
| D12 | Jul 7 | `build` | **Notes editor** | TipTap rich text · auto-save · notes list per subject · pinning · tags · full-text search |
| D13 | Jul 8 | `build` | **Task tracker** | Task CRUD · due dates · priority levels · subject linkage · dashboard integration · overdue highlights |
| D14 | Jul 9 | `buffer` | **Mobile pass + bugs** | Mobile responsive on all week 2 screens · API error handling · loading skeletons · empty states |

---

#### Week 3 — Attendance + AI study tools
**Jul 10 – Jul 16**

| Day | Date | Type | Feature | Details |
|-----|------|------|---------|---------|
| D15 | Jul 10 | `build` | **Attendance tracker** | Marking UI (present/absent/late) · per-lecture records · attendance schema · weekly timetable view |
| D16 ⭐ | Jul 11 | `build` | **Bunk calculator** | Per-subject attendance ring · "safe to bunk?" logic · threshold config · forward projection — investor talking point |
| D17 ⭐ | Jul 12 | `AI` | **AI flashcard generator** | Claude API · generate cards from notes/text · deck management · flip UI · flashcard_decks schema |
| D18 | Jul 13 | `AI` | **AI quiz builder** | MCQ generator from materials · quiz session flow · scoring + results · quiz schema |
| D19 | Jul 14 | `AI` | **AI concept explainer** | Feynman-style explainer · "explain like I'm 5" mode · study tools page · free tier limits (3/day) |
| D20–21 | Jul 15–16 | `buffer` | **AI polish + rate limits** | Streaming responses · loading states · error handling · pro unlock prompt · free gating |

---

#### Week 4 — Community + billing + WhatsApp bot
**Jul 17 – Jul 23**

| Day | Date | Type | Feature | Details |
|-----|------|------|---------|---------|
| D22 | Jul 17 | `build` | **Community library** | Community page · file grid by college/branch · upload + verify · download counter · university filter |
| D23 | Jul 18 | `build` | **Stripe billing** | Subscription setup · webhook handler · free → pro upgrade · AI feature gating · customer portal |
| D24 | Jul 19 | `build` | **Razorpay (India — UPI)** | UPI / net banking / cards · ₹99/mo + ₹799/yr · webhook → subscriptions table update |
| D25 ⭐ | Jul 20 | `build` | **WhatsApp bot — core** | WhatsApp Cloud API webhook · phone verify · "save note" + "ask AI" commands → Claude → reply |
| D26 | Jul 21 | `build` | **WhatsApp bot — reminders** | Task reminder triggers · "bunk check" command · whatsapp_accounts link in settings |
| D27 | Jul 22 | `build` | **Profile + settings** | Account info · plan status · WhatsApp link · storage usage bar · appearance toggle |
| D28 | Jul 23 | `buffer` | **Week 4 buffer** | Fix billing flows · test WhatsApp end-to-end · community edge cases |

---

#### Week 5 ⭐ — Polish + landing page + submit
**Jul 24 – Aug 3**

| Day | Date | Type | Feature | Details |
|-----|------|------|---------|---------|
| D29 | Jul 24 | `design` | **Landing page** | Investor-quality · hero with product screenshot · features · pricing · waitlist CTA · SEO meta · SSR |
| D30 | Jul 25 | `polish` | **Mobile + responsiveness** | Full mobile pass · bottom nav · touch gestures · viewport testing iOS + Android |
| D31 | Jul 26 | `polish` | **Performance + monitoring** | Sentry setup · PostHog events · loading skeletons · error boundaries · image optimization · Lighthouse ≥ 85 |
| D32 | Jul 27 | `build` | **Transactional emails** | Resend setup · welcome · task digest · pro upgrade confirmation · Scholr-branded templates |
| D33 | Jul 28 | `design` | **Seed data + demo account** | 5 subjects · files · attendance history · pre-loaded AI flashcards · investor walkthrough script |
| D34 | Jul 29–30 | `polish` | **Final QA + production deploy** | End-to-end flow test · cross-browser · fix blockers · staging → production · custom domain |
| D35 🚀 | Aug 3 | `submit` | **Beta V1 live — Aug 3** | Live URL · demo video · investor one-pager · GitHub repo (private) · waitlist open · submit |

---

> **What investors get on August 3**
>
> A fully working product at a live URL — real auth, real database, real AI, real payments, and a WhatsApp bot they can text. Not a prototype. A real product any student can sign up for today.
