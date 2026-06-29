# Affan — Work Playbook (Frontend & Backend)

**Your job:** build everything students see and touch — the screens, the flows, the feel. The product *is* the experience you build.
Part of the Scholr team · See [`../WORK_PLAN.md`](../../WORK_PLAN.md) for the overall plan.

📁 **In this folder:** this playbook · [`TASKS.md`](./TASKS.md) (my tasks) · [`CHEATSHEET.md`](./CHEATSHEET.md) · [`NOTES.md`](./NOTES.md). Shared dev toolkit → [`../dev/`](../dev/).

---

## 1. What you own
- **The UI** across the app: dashboard, subject library, notes editor, attendance, AI study tools, app shell, onboarding.
- **Frontend data wiring** (calling the APIs Ayham/Sarosh build).
- You can also take **backend routes** when it helps.

## 2. What you use (your tools & tech)
| Area | Tool |
|---|---|
| Framework | **Next.js 14** (App Router) + **React 18** + TypeScript |
| Components | **shadcn/ui** (new-york) — add with `npx shadcn@2 add <name>` |
| Styling | **Tailwind 3.4** + **Material Design 3 tokens** (never hardcode hex) |
| Notes editor | **TipTap** |
| Charts | **Recharts** |
| Data fetching | **TanStack Query** |
| Global state | **Zustand** (`src/store/app-store.ts`) |
| Toasts | **sonner** |
| Icons | **lucide-react** / Material Symbols |
| Fonts | **Manrope** (`font-display`) + **Inter** (`font-sans`) |

## 3. Where you work (files & folders)
```
src/app/
  (onboarding)/onboarding/page.tsx   ← onboarding wizard
  (dashboard)/dashboard/page.tsx     ← home dashboard
  (dashboard)/subjects/…             ← you create (library + detail)
  (dashboard)/attendance/…           ← you create
  (dashboard)/study-tools/…          ← you create
  page.tsx                           ← landing (with Nisham)
src/components/
  ui/            ← shadcn primitives (themed via tokens — don't restyle)
  layout/        ← sidebar, topbar, providers
  onboarding/    ← onboarding-wizard
  attendance/    ← you create (AttendanceRing, BunkCalculator)
  flashcards/ quiz/   ← you create
src/store/app-store.ts   ← Zustand state
src/hooks/               ← your custom hooks
```

## 4. What you build — step by step

### M1 — Onboarding + app shell
- Finish the **onboarding wizard** (mode → university → branch → year), submitting to Ayham's `/api/onboarding/complete`.
- Polish the **sidebar / topbar** and dashboard layout.

### M2 — Dashboard + subjects
- **Dashboard** (`/dashboard`): streak counter, subject "mastery" cards, weekly activity chart (**Recharts**), task-list widget — wired to Ayham's dashboard endpoints.
- **Subject library** (`/subjects`): list with progress cards, create/edit dialog, color picker, filter/sort (CRUD → Ayham's subjects API).
- **Subject detail** (`/subjects/[id]`): tabbed layout — Notes / Files / Attendance / Tasks.

### M3 — Notes, files, tasks
- **Notes editor:** **TipTap** rich text, auto-save, pin, tags, full-text search.
- **File upload UI:** drag-and-drop, file list, storage meter (calls the upload API).
- **Task tracker UI:** create/edit, due dates, priority, overdue highlights; show on dashboard.

### ⭐ M4 — Attendance + bunk calculator (the demo hook)
- **Attendance page:** mark present / absent / late (big tap-friendly buttons), history list.
- **`AttendanceRing` component:** SVG ring showing attendance % (green ≥ threshold, amber near, red below).
- **`BunkCalculator` component:** "✅ you can bunk X more" / "⚠️ attend X more"; threshold slider; "what if I bunk N more?" simulator. Reads Ayham's `/api/attendance/summary`. (Spec: [`../Scholr_Sprint3_PRD.md`](../../Scholr_Sprint3_PRD.md) Day 16.)

### ⭐ M5 — AI study tools UI
- **Study-tools hub** (`/study-tools`): bento grid of the tools.
- **Flashcards:** generator form → calls Sarosh's `/api/ai/flashcards/generate` → preview → **flip study UI** (CSS 3D flip, prev/next, progress).
- **Quiz:** setup → one-question-at-a-time flow → results screen (score ring) → review mode.
- Show the free-tier usage banner ("2 of 3 free AI uses today").

### M7 — Landing + mobile
- Build the **landing page** (with Nisham): hero, features, pricing, waitlist CTA.
- **Mobile pass:** everything works at 375px; bottom nav; touch targets.

## 5. How you work (the frontend pattern)
- **Don't wait on backend.** Build each screen against **mock data** first, using the API shape Ayham/Sarosh give you, then swap in the real **TanStack Query** call. This is how we parallelize.
- **Add components** with `npx shadcn@2 add button card dialog …` (v2, not v3).
- **Style only with tokens:** `bg-primary`, `bg-surface`, `text-muted-foreground`, `border-border`, etc. **Never hardcode hex** — light/dark live in `src/app/globals.css`.
- **Don't edit `src/components/ui/*` to restyle** — change the token instead.
- Loading skeletons + empty states for every screen.

## 6. When (timeline)
- M1–M2 first (shell + dashboard + subjects), then M3, then the ⭐ M4/M5 demo pieces, then M7 polish.
- Authoritative schedule: [`../EXECUTION_PLAN.md`](../../EXECUTION_PLAN.md). Target: **MVP July 6**.

## 7. How you work day-to-day
- Branch per screen → **PR** → Nisham reviews & merges. Build must be green (`npm run build`, `npm run lint`).
- Prettier: **no semicolons, double quotes, 2-space.** Run `npm run format`.
- Post in daily standup: *done / doing / blocked?*

## 8. Who you coordinate with
- **Ayham** — get API shapes *before* building; he provides subjects/notes/tasks/attendance data.
- **Sarosh** — he gives you the AI endpoint shapes for flashcards/quiz UI.
- **Nisham** — reviews your PRs; pairs on the landing page.

## 9. Definition of done (every screen)
Matches the design tokens & PRD · works on real API data · responsive (375px+) · has loading + empty states · build green · PR reviewed & merged.

---

*Scholr · Affan's Playbook · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
