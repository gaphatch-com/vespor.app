# Wireframes & Screen Inventory

Text/ASCII wireframes of the built app — enough to reason about layout and flows without opening Figma. These reflect **what's actually shipped** (not a future design). Live app: https://vespor-phi-opal.vercel.app.

_Last updated: 2026-07-04. Update a sketch when a screen's layout changes materially._

---

## Screen inventory

| Screen | Route | Status |
|---|---|---|
| Landing | `/` | 🚀 Live (waitlist CTA while `WAITLIST_MODE=true`) |
| Waitlist | `/waitlist` | 🚀 Live |
| Sign in / up | `/sign-in`, `/sign-up` | 🚀 Live (Clerk) |
| Onboarding wizard | `/onboarding` | 🚀 Live — 5 steps |
| Dashboard | `/dashboard` | 🚀 Live |
| Subjects (list + detail) | `/subjects`, `/subjects/[id]` | 🚀 Live |
| Notes (list + editor) | `/notes`, `/notes/[id]` | 🚀 Live (TipTap) |
| Files | `/files` | 🚀 Live |
| Tasks | `/tasks` | 🚀 Live (board + calendar views) |
| Attendance + bunk calc | `/attendance` | 🚀 Live ⭐ |
| AI tools | `/ai` | 🚀 Live ⭐ (4 tabs + chat) |
| Community | `/community` | 🚀 Live |
| Settings | `/settings` | 🚀 Live |
| Admin panel | `/admin` (+ waitlist, sales) | 🚀 Live (Clerk allowlist) |

---

## App shell (all `(dashboard)` screens)

```
┌──────────────┬─────────────────────────────────────────────┐
│ S  Vespor    │  TopBar: page title            [🌗] [avatar] │
│              ├─────────────────────────────────────────────┤
│ ▸ Dashboard  │                                             │
│ ▸ Subjects   │                                             │
│ ▸ Notes      │            (page content)                   │
│ ▸ Files      │                                             │
│ ▸ Tasks      │                                             │
│ ▸ Attendance │                                             │
│ ▸ Ask Vespor │                                             │
│ ▸ AI Tools   │                                             │
│ ▸ Community  │                                             │
│ ▸ Settings   │                                             │
└──────────────┴─────────────────────────────────────────────┘
  Sidebar collapses to a top nav on mobile.
```

## Onboarding wizard (`/onboarding`) — 5 steps

```
┌───────────────────────────────────────┐
│  ▓▓▓▓ ▓▓▓▓ ░░░░ ░░░░ ░░░░  (progress)  │
│                                        │
│  Step 0  How will you use Vespor?      │  → mode (Student / Teacher* / Institution*)
│  Step 1  What's your stream?           │  → Engineering / Medical / Commerce(Soon) / Other
│  Step 2  Which college?                │  → search 20 seeded universities
│  Step 3  What do you study?            │  → branch chips vary by stream (CSE… / MBBS…)
│  Step 4  Which year?                   │  → 1st…4th / PG
│                                        │
│              [ Back ]      [ Continue ]│
└───────────────────────────────────────┘
```

## Dashboard (`/dashboard`)

```
┌─────────────────────────────────────────────────────────┐
│  Good <time>, <name>                                     │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐             │
│  │ Streak │ │Mastery │ │Subjects│ │ Tasks  │  (stat tiles)│
│  └────────┘ └────────┘ └────────┘ └────────┘             │
│  ┌───────────────────────────┐ ┌──────────────────────┐  │
│  │  Weekly activity chart    │ │  Upcoming tasks       │  │
│  └───────────────────────────┘ └──────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

## Attendance + bunk calculator (`/attendance`) ⭐

```
┌─────────────────────────────────────────────────────────┐
│  Attendance                                             │
│  Per subject:                                           │
│   ◉ E2E Physics    ▓▓▓▓▓▓░░  78%   [Present][Absent][Late]│
│     "Safe to bunk 2 more classes to stay ≥ 75%"          │
│   ◉ Maths          ▓▓▓▓▓▓▓░  85%   [Present][Absent][Late]│
└─────────────────────────────────────────────────────────┘
   Ring per subject · projection = the differentiator.
```

## AI tools (`/ai`) ⭐

```
┌─────────────────────────────────────────────────────────┐
│  AI study tools           "0 of 3 free generations used" │
│  [ Flashcards ] [ Quiz ] [ Explainer ] [ Mind map ]      │
│  ┌───────────────────────────────────────────────────┐  │
│  │ (textarea: topic or paste notes)                  │  │
│  └───────────────────────────────────────────────────┘  │
│                                   [ ✨ Generate/Explain ]│
│  ── results (cards / questions / sections / map) ──      │
└─────────────────────────────────────────────────────────┘
   Powered by Groq (llama-3.3-70b-versatile). Chat = "Ask Vespor".
```

## Community (`/community`)

```
┌─────────────────────────────────────────────────────────┐
│  Community                          [ ⬆ Share a file ]*  │
│  [ 🔍 search title ] [ Stream ▾ ] [ University ▾ ]       │
│  ┌───────────────────────────────────────────────────┐  │
│  │ 📑 Anatomy midsem notes  [Medical] ✔  · 45B · 3 ⬇ │  │
│  │ 📑 DSA cheatsheet        [Engineering]  · …       │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
   *upload = Student Pro. Stream filter defaults to the user's stream.
```

## Settings (`/settings`)

```
Profile · Stream (picker) · Plan (Free/Pro) · Storage bar · WhatsApp link · Appearance · Account (sign out)
```

## Admin panel (`/admin`) — founders only (Clerk allowlist)

```
┌──────────┬──────────────────────────────────────────────┐
│ Admin    │  Waitlist: [Total][24h][7d][App accounts]     │
│ Dashboard│  By stream · Top colleges                     │
│ Waitlist │  Product usage: users/subjects/notes/…        │
│ Sales    │  Sales pipeline: Active Pro / MRR / churn     │
│          │  Latest signups + CSV export · deep-analytics │
└──────────┴──────────────────────────────────────────────┘
```

---

## Notes

- \*Teacher / Institution modes are shown **disabled ("Soon")** in onboarding — Phase 2.
- For richer visual mockups, use the Figma MCP or design tools; this doc is the fast text reference kept in sync with shipped screens.
