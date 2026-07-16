# iOS-Parity Feature Integration + Full Web Redesign — Execution Plan

> **⚠️ Design language superseded:** This plan (written July 14) called for "Warm Paper" design system (cream+serif+coral). The design system was replaced by "Ember" (July 16, current) — dark-orange premium, Space Grotesk + DM Sans, `.ember-glow` signature. Feature porting (Focus timer, SRS review, heatmap, timetable, etc.) remains current. See [HANDOFF.md](../../HANDOFF.md) for the final settled direction.

> **Purpose.** The handoff plan for a dedicated session (Fable, high effort) to (a) port the best features from the native iOS app (`~/Desktop/Scholr` — full inventory in its `futurelist.md`) into the web app, and (b) **fully redesign the web app's UI/UX** — one coherent design language with real motion, depth/3D, and micro-interactions.
>
> **Written:** 2026-07-14. **Read first:** `~/Desktop/Scholr/futurelist.md` (iOS inventory) · `docs/APP_REDESIGN_PLAN.md` (the in-progress "calm elevation" pass this supersedes) · `docs/PRODUCTION_ROADMAP.md` (launch gates).

---

## 0. Scope & sequencing honesty

- This is **beyond the Beta V1 PRD**. It's founder-directed scope. Track it as its own workstream; don't let it silently redefine "Beta V1 done."
- **It must not block the Aug 1 launch path.** The launch blockers (prod Clerk = P1, payments = P2, legal = P5) are independent — keep shipping those in parallel. Recommended: land the redesign behind the current allowlist lockdown (only 2 admins can see the app anyway), iterate freely, and launch with whatever tier is stable.
- The dashboard currently has **two half-finished design directions** ("The Register" ledger + the newer "calm elevation" glass pass, 9/14 pages). This plan **replaces both** with one system. Delete what loses; don't keep three vocabularies.

## 1. Design direction — "Warm Paper" (unify with iOS)

The iOS app already nailed a distinctive identity (Claude-like warm cream/charcoal, serif display numerals, 6-color subject palette, card-on-surface elevation). Adopt it as the **single cross-platform design language** so web and iOS feel like one product.

**Tokens** (map into `globals.css` CSS vars; keep semantic Tailwind classes — never hardcode hex in components):
- Light: surface `#FAF9F5`, card `#FFFFFF`, text `#2B2926`/`#6E6B64`/`#A3A099`, border `#EBE7DE`
- Dark: surface `#1F1E1D`, card `#2B2A28`, text `#F2EFE7`/`#B4B0A6`/`#847F76`, border `#3A3833`
- Primary coral `#C96442` (dark `#D97757`), secondary amber `#B0632B`/`#C8813F`, tertiary green `#4F7A5C`/`#6FA07E`
- Subject palette (6): coral, amber, green, pink `#B5527A`, blue `#3E6B8A`, purple `#7A5AA0`
- Type: **serif display** for headings/big numbers (swap `font-display` Manrope → a serif — e.g. Source Serif 4 / Lora via `next/font`), Inter stays for body. `tabular-nums` for all stats.

**Signature moves** (what makes it feel designed, not templated):
- Floating capsule bottom-nav on mobile web with a **center AI sparkle button** (mirror iOS); sidebar on desktop.
- Mastery **rings**, attendance **verdict hero**, GitHub-style **heatmap** — data as the visual identity.
- Depth: layered cards with soft shadow + 1px border, subtle **3D tilt on hover** (CSS `perspective`/`rotateX/Y` on pointer), pressed states that translate down 1px.

## 2. Motion / 3D / interaction spec

- **Library:** `framer-motion` (add it; nothing else for UI motion). Page/route transitions via `AnimatePresence` + shared-layout for card→detail expansion.
- **Micro-interactions:** button press scale (0.97), checkbox tick draw-on, count-up numerals (attendance %, streaks), flashcard **3D flip** (`rotateY` + `preserve-3d`), confetti burst on focus-session completion + streak milestones (`canvas-confetti`).
- **3D — use sparingly, where it earns its place:** flashcard flip, subject-card hover tilt, and at most ONE hero moment (e.g. a react-three-fiber or pure-CSS layered scene on the dashboard verdict card). Do **not** sprinkle WebGL everywhere — perf on low-end Android phones (the actual audience) is a hard constraint.
- **Rules:** every animation gated by `prefers-reduced-motion`; 150–300ms, spring for spatial / ease-out for opacity; animate `transform`/`opacity` only; no layout thrash. Lighthouse perf must stay ≥ launch baseline.

## 3. Feature gap matrix (iOS → web)

| # | iOS feature | Web today | Work needed (schema → API → UI) |
|---|---|---|---|
| 1 | **Focus timer** (Pomodoro, logs minutes, confetti) | none | New `StudySession` model (userId, minutes, date) or extend `Streak` with minutes; `/api/study-sessions`; `/focus` page + timer store |
| 2 | **Study heatmap + streak minutes** | `Streak` = boolean/day only | Extend schema (minutes/day); heatmap component on dashboard (~15 wks) |
| 3 | **True SRS flashcards** | `Flashcard` has only difficulty + lastReviewed | Add `dueDate, intervalDays, ease, reps`; SM-2 grading endpoint; daily **Review** page across subjects |
| 4 | **Timetable UI** | `TimetableSlot` model EXISTS, **no page** | Build `/timetable` weekly grid + CRUD (model may need to hang off Subject, not Course — check) |
| 5 | **Modules/Lessons** (course structure + progress) | none (Course* models are the institution layer — don't reuse) | New `Module`/`Lesson` models under Subject; progress bars in subject detail |
| 6 | **Mastery score + rings** | none | Computed or stored score per subject; ring component (dashboard + subject cards) |
| 7 | **Planner / weakness radar** | none | Derive daily plan from tasks+SRS-due+attendance; radar chart (recharts, per dataviz skill) |
| 8 | **Cheat sheet (LaTeX formulas)** | none | `Formula` model per subject; KaTeX render (`katex` pkg); formula CRUD in subject detail |
| 9 | **Reference toolbox** (ASCII, Big-O, resistor, SI, unit converter) | none | Pure frontend `/toolbox` page — zero schema, quick win, engineering-stream flavored |
| 10 | **AI chat entity-creation actions** ("add subject/task/note") | chat answers only | Tool-call layer in `/api/ai/chat` → existing CRUD endpoints; confirm-before-create UI in chat |
| 11 | **Note checklists** | TipTap already supports task lists | Verify/enable TaskList extension — trivial |
| 12 | **Whiteboard / drawing** | none | Canvas-based sketch in note editor (e.g. `tldraw`-lite or plain canvas). **Phase 3 / optional** |
| 13 | **PDF editor** | files upload only | **Defer** — heavy; web annotation is a different product problem |

**Explicitly not ported:** Live Activities, widgets, Siri/App Intents, PencilKit (platform-native; web analogues out of scope).

## 4. Phases (each ends green: `lint` + `tsc --noEmit` + `build`, then visual verify via `npm run dev`)

**Status (as of 2026-07-15):** Phase 1 (Foundation) ~~in progress~~ → Phase 2 (Data features) in progress. Schema committed (db:push done); APIs + pages in working tree. Quality gates (lint/tsc/build/review) pending before commit.

1. **Foundation** ✅ **In progress — most work done, visual verification pending**
   - ✅ New `globals.css` tokens (cream/charcoal/coral surfaces + 6-color subject palette)
   - ✅ Display font: Manrope → **Fraunces** serif
   - ✅ New utility classes (`.warm-shadow`, `.pressable`, `.tilt-hover`)
   - ✅ Capsule mobile bottom-nav w/ AI sparkle button
   - ✅ Framer-motion page transitions
   - ✅ Delete Register/glass remnants (files deleted from working tree)
   - 🔄 Restyle all 14 authenticated pages to new system (9/14 done, 5 in progress; one unified `PageHeader` adopted across all)
   - 🔄 Nav structure update in `lib/nav.ts` (Timetable + Practice group) — done

2. **Data features** 🔄 **In progress — schema committed, APIs + pages in working tree**
   - ✅ Schema batch 1 committed: `StudySession`, `Module`, `Lesson`, `Formula`, `ClassSlot` + SRS fields on `Flashcard`
   - ✅ Synced to Supabase via `db:push` (verified "in sync")
   - 🔄 All 13 API routes written (in working tree): study-sessions, flashcards/review, class-slots, modules, lessons, formulas, ai/chat/action
   - 🔄 New pages written (in working tree):
     - **`/focus`** (Pomodoro timer, logs StudySession, confetti)
     - **`/review`** (cross-deck SRS with 3D flip-card)
     - **`/timetable`** (weekly grid CRUD for personal ClassSlot)
     - **`/toolbox`** (ASCII, Big-O, resistor, SI prefixes, unit converter)
     - **`/planner`** (daily plan + recharts weakness radar)
   - 🔄 Dashboard enhancements (in working tree):
     - Study heatmap (15-week dataviz, coral ramp)
     - Mastery rings (per-subject visualization)
   - 🔄 Subject-detail integration (in working tree):
     - Modules/lessons sections
     - Cheat sheet with KaTeX formula rendering
   - 🔄 Note editor: TaskList extension enabled (working tree)
   - 🔄 AI chat entity-creation via `/api/ai/chat/action` + `action-confirm.tsx` (working tree)
   - ✅ New dependencies added: `framer-motion`, `katex`, `canvas-confetti`, `@tiptap/extension-task-list`

3. **Intelligence & polish** ⬜ **To do (Phase 3)**
   - Mastery scoring refinement
   - Planner intelligence (daily plan derivation)
   - 3D moments (flashcard flip perfection, confetti orchestration)
   - Whiteboard/drawing canvas (optional, Phase 3+)

4. **Hardening** ⏳ **Pending (Phase 4, before commit)**
   - `/code-review high` on all 13 new API routes + redesign touch-ups
   - `/security-review` (route-level IDOR verification, strict Zod, userId-scoping)
   - Perf pass (Lighthouse baseline maintained, animations respect reduced-motion)
   - Docs-tracker sync (CHANGELOG, WORKLOG, FEATURES — already done pre-commit)

## 5. Session bootstrap (for the new session)

- **Skills to invoke:** `frontend-design` (before any UI), `dataviz` (heatmap/radar/rings), `web-design-guidelines`, `verify` before commits; `/code-review` + `/security-review` at the end.
- **Agents:** `frontend-engineer` for page batches, `database-engineer` for schema batch, `api-engineer` for the new routes, `qa-engineer` to drive the real app before "done."
- **Constraints that stand:** Prettier no-semicolons; shadcn via `npx shadcn@2`; every new route follows the API recipe; plan-gate untouched; build from `/Users/nishhaamm/Desktop/projects/vespor`; deploys are manual `vercel deploy --prod`.
- **Open decisions to confirm with founder at session start:** (a) serif font choice; (b) launch sequencing — redesign fully pre-launch vs. Phase 1+2 pre-launch, 3 after; (c) whether TimetableSlot moves under Subject.

## 6. Definition of done (futurelist.md items ported from iOS)

**As of 2026-07-15 (working tree):**
- ✅ #1: **Focus timer** (Pomodoro, logs StudySession, confetti) — `/focus` page built
- ✅ #2: **Study heatmap + streak minutes** — 15-week dashboard visualization, data from StudySession
- ✅ #3: **True SRS flashcards** — SM-2 via `lib/srs.ts`, `/review` page, new schema fields
- ✅ #4: **Timetable UI** — `/timetable` weekly grid CRUD for personal ClassSlot
- ✅ #5: **Modules/Lessons** — new models + API + subject-detail integration
- ✅ #6: **Mastery score + rings** — mastery-ring component on dashboard + subject cards
- ✅ #7: **Planner / weakness radar** — `/planner` page with recharts radar chart
- ✅ #8: **Cheat sheet (LaTeX formulas)** — Formula model + KaTeX rendering in subject detail
- ✅ #9: **Reference toolbox** — `/toolbox` page with pure-frontend tools
- ✅ #10: **AI chat entity-creation actions** — `/api/ai/chat/action` + confirm UI
- ✅ #11: **Note checklists** — TipTap TaskList extension enabled
- ⛔ #12: **Whiteboard / drawing** — deferred to Phase 3 or later (canvas-based sketch, optional)
- ⛔ #13: **PDF editor** — deferred (heavy, separate product problem)

**Before calling done, verify:**
- One design language everywhere (zero Register/glass leftovers deleted or integrated)
- All Phase-1/2 features live + userId-scoped + guarded per route recipe
- Animations respect `prefers-reduced-motion`, no Lighthouse perf regression
- CI green (`npm run lint`, `tsc --noEmit`, `npm run build`)
- Adversarial review clean (`/code-review high` + `/security-review` on new routes + redesign)
- Docs synced (CHANGELOG, WORKLOG, FEATURES, DECISIONS, TASKS, RISKS — done before commit; IOS_PARITY_REDESIGN_PLAN marked complete)
