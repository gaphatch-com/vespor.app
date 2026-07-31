# Rebuild — cross-plan notes

Running log of decisions, deviations from the contracts document, and
obligations handed between plans. Every plan appends here rather than editing
another plan's files.

Contracts: `docs/superpowers/plans/2026-07-29-rebuild-00-contracts.md`

---

## Contracts is older than the code

Three `merge: v2 feature batch` commits landed on `main` **after** the spec,
contracts, and plans 03–07 were authored. The dashboard grew from 16 route
directories to 25. Every assumption contracts makes about the app's surface
count, nav, and file inventory predates those merges.

The nine routes that arrived: `/expenses`, `/forum`, `/friends`, `/library`,
`/placements`, `/resume`, `/schedule`, `/shared-notes`, `/skills`.

**No plan owns any of them.** They are reachable (see below) but none is
scheduled for rebuild. This is the largest open gap in the corpus.

---

## Deviations from contracts (Plan 01)

### 1. Six destinations, not five

Contracts §2 pins five (Today / Study / Subjects / Life / Library). Shipped
six — **Career** was added, because `/resume`, `/skills`, and `/placements`
had no home and contracts' `nav.ts` would have orphaned them entirely: no rail
entry, no bottom-bar slot, and not even a ⌘K "Go to" hit, since palette page
hits derive from `navItems` + `secondaryDestinations`.

Founder decision, 2026-07-30. The mapping:

| Destination | href | Absorbs |
| --- | --- | --- |
| Today | `/dashboard` | `/planner`, `/digest` |
| Study | `/study` | notes, files, ai, review, focus, toolbox, **shared-notes, library** |
| Subjects | `/subjects` | — |
| Life | `/life` | tasks, timetable, attendance, marks, **expenses, schedule** |
| Career | `/resume` | **skills, placements** |
| Campus | `/community` | **forum, friends** |

Library left primary nav in the same move, which incidentally resolves the
`/library` vs `/community` name collision without needing to rename a route.

### 2. Career has no hub page

Career's `href` is `/resume` — an existing page — rather than a `/career` hub.
Contracts' hub convention (§8) would want a hub, but that needs a page and a
plan. Landing on Resume is arbitrary but reachable. **Open:** either write a
`/career` hub plan or accept Resume as the landing surface.

### 3. Bottom bar: full-width, no raised centre

Contracts §2 specified a five-slot capsule with Today raised in the centre.
Six slots do not fit a centred pill at 360px (six × 56px exceeds the available
width), and six has no middle. So the bar is now full-width, edge-to-edge, six
equal `flex-1` slots, no raised slot.

**Consequence:** the raised "Ask Vespor" AI button is gone from mobile. AI is
reachable via Study and ⌘K, but it lost its most prominent mobile entry point.
Flagged as a possible product regression — worth a founder look.

### 4. `src/store/app-store.ts` NOT deleted

Contracts §10.1 lists it for deletion, "grep-verified zero consumers today".
That is no longer true: `components/admin/admin-sidebar.tsx` and
`admin-topbar.tsx` both use `sidebarOpen` / `setSidebarOpen` / `toggleSidebar`
for the admin panel's mobile sheet. The admin panel is outside every plan's
scope, so the deletion law applies — the file stays.

It was **trimmed** instead: `sidebarCollapsed`, `toggleSidebarCollapsed`, and
the entire `persist` middleware are gone (nothing called `.persist` once
`AppShell` stopped rehydrating). Three transient members remain, for admin.

### 5. `PageHeader` keeps `title: ReactNode` and a deprecated `action`

Contracts §6 pins `title: string` and renames `action` → `actions`. Shipping
that verbatim breaks every unmigrated call site at once, and Plan 01 Task 10
explicitly expected to leave those `tsc` errors outstanding — which contradicts
Task 15's "build clean" bar. A red build for the whole parallel window is not
acceptable this close to launch.

Shipped: `accent` and `actions` are new; `title` stays `ReactNode`; `action`
remains as a deprecated alias (`actions ?? action`). New code uses the new
props. **Obligation on Plans 02–10:** migrate your own call sites to
`actions` + a plain-string `title` + one `accent`, and do not add new `action`
usages.

---

## Pending obligations

| Item | Owner | Blocks |
| --- | --- | --- |
| ~~`/study` hub page~~ — **landed** `1ae8b96` | Plan 05 | — |
| ~~`/life` hub page~~ — **landed** `1ae8b96` | Plan 08 | — |
| ~~`#today-classes` anchor on Today's classes section~~ — **landed** | Plan 03 (today) | — |
| ~~`/focus?autostart=1` starts a session on mount~~ — **landed** `46ee4c6` | Plan 05 | — |
| ~~`POST /api/notes` `{}` → `/notes/[id]`~~ — **already works**, no plan action needed | — | ⌘K `new-note` |
| ~~`?subject=` scoping on `/attendance` and `/marks`~~ — **landed** | Plan 04 | — |
| ~~`FinishSetupInvite` component~~ — **landed + mounted** `0c771bc` | Plan 06 | — |
| ~~A plan for the nine unowned surfaces~~ — **discharged**, Plans 11–15 (2026-07-31) | Plans 11–15 | — |

**All six primary destinations now resolve** as of `1ae8b96`.

---

## Deviations (Plans 05 + 08)

### 12. `HubSection` is shared from `components/study/`, not duplicated

Plan 05 pins the hub-section shell at `components/study/hub-section.tsx` and
Plan 08's `/life` sections import it from there. Duplicating a 30-line card
shell would violate the one-card-voice rule more badly than the cross-directory
import does. **Follow-up:** move it to `components/shared/hub-section.tsx` once
both plans are fully merged, and update the five `components/life/*` imports.

### 13. `?view=habits` expands the section — and that is now the habits surface

Plan 08 Task 7 removes the Habits tab from `/tasks`, and Task 3's hub section
shows only *today's* habits. Taken literally, that leaves **habit edit and
delete with no surface anywhere in the app** — a functional regression the plan
does not call out.

Resolved using contracts §8's own wording ("scrolls to / **expands** the Habits
section"): `HabitsSection` takes `expanded`, and `/life?view=habits` renders
every active habit through the existing `HabitItem` (toggle, weekly dots,
streak, edit, delete) instead of the compact today-only rows. Default `/life`
still shows today's only.

### 14. `components/habits/habits-view.tsx` is now consumer-free — kept, not deleted

It was `/tasks`' habits tab. `HabitsSection` mounts `HabitItem` directly, because
`HabitsView` wraps its rows in its own `Panel` and nesting that inside
`HubSection` is a card-in-a-card.

Plan 08 Task 8 explicitly requires keeping its controlled signature "so both
`/life` and any future caller can mount it", so it stays despite zero consumers.
Its bespoke loading/empty states were converted to `PageSkeleton`/`EmptyState`
per Task 8, and an optional `degraded`/`onRetry` pair was **added** (existing
props untouched). **Founder call:** delete it, or give habits a real
`/life/habits` route that mounts it.

### 15. `TaskDialog`'s date field is a `DatePicker`, with the persisted value unchanged

Plan 08 Task 8 allows the swap "only if it is a clean swap". `dueAt` state stays
the `"YYYY-MM-DD"` string it always was, and two local-date helpers bridge to
the picker's `Date`, so the ISO string this dialog writes is byte-identical to
before. Going through `toISOString()` for the bridge would have highlighted the
wrong day for anyone behind UTC. `{open, onOpenChange, task}` untouched, as
`GlobalActionsHost` mounts it.

### 16. `/tasks` had no error state at all

Confirmed the bug the degraded contract exists to kill: the old page checked
loading, then `length > 0`, then fell through to "Add your first deadline". A
failed `/api/tasks` fetch therefore told a student with 40 tasks they had none.
`ErrorCard` now sits between skeleton and empty.

### 17a. Plan 05 is complete — defects it fixed along the way

Three were real bugs, not restyling:

1. **`/focus` congratulated students for work it never saved.** `logSession.mutate`
   is fire-and-forget and the success toast + confetti ran unconditionally on the
   next line. Both moved into `onSuccess`.
2. **`/focus` had no persistence at all** — a refresh reset the timer to 25:00
   mid-session. Now write-throughs to `localStorage` and derives the countdown
   from a wall-clock end time, so a backgrounded or throttled tab still ends on
   real time instead of drifting.
3. **The AI daily cap was a dead end on two surfaces.** `/ai` rendered muted text
   with nothing to click; `/ai/chat` dropped the 429 into a generic error toast.
   Both now render `UpgradeCta`.

Deferred by the plan, still open: explainer/mindmap results stay ephemeral
(post-beta per spec §9), and `components/dashboard/study-heatmap.tsx` stays as a
shim until Plan 02's dashboard rewrite drops the old import.

### 17b. `isQuotaError()` matches an exact server string

`use-ai.ts` is Plan-01-owned and frozen, and its mutations rethrow only the
server's `error` string — the `upgradeRequired` flag is lost. So `/ai` re-detects
the quota case by exact-matching `AI_QUOTA_MESSAGE`. Verified identical across
all four generate routes at the time of writing. **If that server copy ever
changes, `components/ai/upgrade-cta.tsx` must change in the same commit** or the
CTA silently stops appearing. `/ai/chat` fetches raw and reads the flag properly,
so it has no such coupling.

### 17c. Tailwind's class scanner reads comments

A comment in `/ai` explaining why arbitrary CSS properties were used contained
the shorthand utility it was warning against, and that alone reintroduced the
build warning (`e7cb58e`). Worth knowing before writing about a class in prose:
the shorthand `duration-`/`ease-` utilities are ambiguous in Tailwind 3 because
they match both the transition and animation plugins.

### 17. `?subject=` links are live from `/life`, target behaviour is Plan 04's

`AttendanceSection` rows link to `/attendance?subject=<id>`. Until Plan 04 adds
the param handling, `/attendance` ignores it and shows the unfiltered page —
harmless, and both land before any deploy.

## The nine unowned surfaces are owned — corpus close-out (2026-07-31)

Plans 11–15 closed the gap this document opened with. Every route the three
`merge: v2 feature batch` commits brought in now belongs to a plan, carries the
degraded envelope, renders four states, and is reachable from its destination.

The **"Pending obligations"** table's last unassigned row — *"A plan for the nine
unowned surfaces"* — is discharged.

| Surface | Plan | Page lines before → after |
| --- | --- | --- |
| `/library` | 12 | 174 → 155 (+ `library-stats`) |
| `/shared-notes` (+`[id]`) | 12 | 148 → 140 (+ `shared-note-card`) |
| `/expenses` | 13 | 484 → 70 (+ 6 files) |
| `/schedule` | 13 | 176 → 190 |
| `/forum` | 14 | 615 → 33 (+ 9 files) |
| `/friends` | 14 | 226 → 230 |
| `/resume` | 15 | 706 → 78 (+ 6 files) |
| `/skills` | 15 | 383 → 18 (+ 6 files) |
| `/placements` | 15 | 96 → 108 |

**What was actually wrong, across all four clusters:** every one of the nine
rendered its *empty state* when a fetch failed. An outage told a student they had
no expenses, no shared notes, no friends, no applications, no questions on their
campus. That is the single defect this whole corpus of work existed to fix, and
it is now fixed on all nine.

⚠️ **Still unverified by machine, and it matters:** nothing in Plans 11–15 has
been exercised signed-in. The gates were lint, `tsc --noEmit`, `npm run build`,
and a 200 from a running dev server — compilation, not behaviour. The
forced-failure pass that would prove `ErrorCard` renders where an empty state
used to is the one test that matters most here and it has not been run. Clerk's
Turnstile still cannot be cleared headlessly (same wall as 2026-07-28).

---

## Plan 15/Career cluster — landed 2026-07-31

`/resume`, `/skills`, `/placements` rebuilt. Career has no hub page — `/resume`
**is** the destination's landing surface — so it carries the cross-links.

**Two of the corpus' largest page files came apart.** `/resume`'s five sections
moved to `components/resume/*` (plus `resume-pdf.ts` for the download helper and
`fmtMonth`); `/skills`' five to `components/skills/*` (plus `cert-format.ts`).
706 → 78 lines and 383 → 18.

**Defects fixed:**

1. **`/placements` rendered a full-page "Track your first application"
   invitation on a failed fetch** — to a student with fifteen in flight, it reads
   as though the board lost them. It now runs the ladder, and its hand-rolled
   empty panel became the shared `EmptyState`.
2. **`/resume` navigated with `window.location.href = "/skills"`** — a full
   document reload that discarded the React tree, the Clerk session state and the
   entire query cache to move between two pages of the same destination. Now a
   `router.push`.
3. **`/placements` was unreachable from its own destination.** `lib/nav.ts` puts
   it under Career, whose href is `/resume`, and `/resume` linked only `/skills`.
   `SkillsSummary` now names both.
4. **Seven reads across the three pages had no error branch.**
5. **PDF export failure vanished with its toast.** The page now keeps an
   `exportError` line under the header, so a student who stepped away can still
   see the last attempt failed.

`ProfileForm`'s render-phase hydration block was kept deliberately (an effect
there would flash empty inputs), and its failed-read branch returns `ErrorCard`
rather than falling through to blank inputs — saving a blank form over a profile
that merely failed to load would have been data loss.

**Verified:** lint clean (zero warnings), `tsc --noEmit` clean, build compiled,
all three routes serve 200.

---

## Plan 14/Campus cluster — landed 2026-07-31

`/forum` and `/friends` rebuilt; `/community` links both.

**`/forum` split 615 lines into nine files.** `components/forum/` holds
`time-ago.ts`, `ask-question-form`, `post-row`, `post-sheet`, `qa-tab`,
`create-group-form`, `group-chat-sheet`, `group-row`, `groups-tab`. The page is
33 lines: a header and two tabs.

**Defects fixed:**

1. **No error branch on either surface.** Both forum tabs and the friends
   leaderboard rendered their empty states on a failed fetch — an outage shown
   as an empty campus. All three now run the ladder.
2. **`PostSheet` rendered a skeleton forever on failure.** Its guard was
   `isLoading || !post`, which cannot distinguish a slow fetch from a dead one;
   the student got a spinner with no retry and no explanation. Now: pending →
   `ErrorCard` → "This question was deleted" (a real null) → content.
3. **`GroupChatSheet` invited students to talk into a room that failed to
   load** — "No messages yet — say hi" covered the error case too.
4. **The repo's one standing lint warning is gone.** `/friends` built
   `data?.friends ?? []` outside a `useMemo` that depended on it, so the memo
   re-ran every render and `react-hooks/exhaustive-deps` complained. Reading
   `data` inside the callback fixes the dependency rather than silencing the
   rule. `npm run lint` now reports **zero** warnings for the first time this
   session.

**`/community` gains two `HubSection` cards above its library content** —
`components/campus/forum-section.tsx` and `friends-section.tsx`. It is a full
page rather than a hub-of-sections, so the cards sit under the header: a student
landing on Campus sees the three things Campus contains before scrolling into
one of them.

`cr-boot` and `tick-corners` are out of both pages. Leaderboard ranks, streaks,
and vote counts got `tabular-nums`. One incidental copy change: the group-name
placeholder "CS204 exam squad" became "CS204 exam group", which retires the last
"squad" string in the product.

**Verified:** lint clean (zero warnings), `tsc --noEmit` clean, build compiled,
`/community`, `/forum`, `/friends` all serve 200. ⚠️ **Not verified:** the
signed-in pass and the forced-failure pass.

---

## Plan 13/Life cluster — landed 2026-07-31

`/expenses` and `/schedule` rebuilt; `/life` links both.

**`/expenses` split 484 lines into six files.** `components/expenses/` now holds
`expense-format.ts` (the `CATEGORY_COLORS` token map + `formatInr`),
`add-expense-form`, `spend-chart`, `category-breakdown`, `ai-summary-card`, and
`recent-expenses`. The page is ~70 lines of composition plus the granularity
toggle. Every data component owns its own four states, so a failed summary no
longer takes the whole page with it.

**Three defects fixed, all live before this:**

1. **No error branch anywhere on `/expenses`.** A failed summary rendered
   "Nothing logged in this window yet" and a failed list rendered "No expenses
   yet" — an outage telling a student who logged forty expenses they had logged
   none. Both now render `ErrorCard` on `isError || degraded`.
2. **The AI daily cap was a dead end here.** `/api/ai/expenses/summarize`
   returns `{ error, upgradeRequired: true }` at 429; the page turned it into a
   red toast that vanished, leaving a button that appeared broken. It now renders
   `UpgradeCta` — the same surface every other AI page uses — detected with
   `isQuotaError()`, which matches the exact server string.
3. **`/schedule` computed "today" in UTC.** `toDateStr` was
   `d.toISOString().slice(0, 10)`, so for an IST student between midnight and
   05:30 the page opened on *yesterday* and labelled it "Today". Now built from
   `getFullYear`/`getMonth`/`getDate`. `components/life/schedule-section.tsx`
   carries the same four lines rather than importing from a page file.

**`/schedule` also stopped conflating two empties.** "No classes on this day"
and "nothing generated around your classes" read identically before; the empty
state now branches on whether any `ClassSlot` matches the cursor's weekday.

`cr-boot` is out of `/schedule` and `tick-corners` out of the AI tip card — the
last two dead-class usages in this cluster. The `/library`-style grep gate finds
one remaining hit for `toISOString().slice(0, 10)`: it is inside the comment
explaining why the code no longer does that.

**Verified:** lint clean, `tsc --noEmit` clean, build compiled, `/life`,
`/expenses`, `/schedule` all serve 200 from a running dev server. ⚠️ **Not
verified:** the signed-in pass, the forced-failure pass, the quota CTA (needs a
student who has actually spent three generations), and the pre-05:30 IST date
behaviour — that one needs either a clock change or a patient tester.

---

## Plan 12/Study cluster — landed 2026-07-31

`/library`, `/shared-notes`, `/shared-notes/[id]` rebuilt; `/study` finally links
the two surfaces `lib/nav.ts` says it absorbs.

**The defect this cluster existed to fix.** Neither page had an error branch. A
failed fetch rendered "Nothing shared with you yet" and "Nothing checked out" —
so an outage told a student with twenty shared notes and an overdue book that
they had neither. Both now run the standard ladder: `PageSkeleton` → `ErrorCard`
(on `isError || degraded`) → designed empty → content.

**`/shared-notes/[id]` separates two things that used to read the same.** Plan
11 made `useSharedNote` distinguish a 404 ("not shared with you" — an answer)
from a 401/503 ("we could not ask"). The reader now renders `ErrorCard` for the
second and keeps the honest "isn't shared with you (anymore)" sentence for the
first. Previously one sentence covered both, and during an outage it was a lie.

**`StatCard` is deleted.** Parent spec §5.4 listed it; `/library` was its last
product consumer. Replaced by `components/library/library-stats.tsx`, which
carries the same three numbers in the panel voice with tabular numerals, and
tones Overdue/Est. fines only as reinforcement — the label and the number still
say it without colour. `components/admin/ui.tsx` defines its own local
`StatCard` and was left alone.

**Two new hub sections:** `components/study/shared-notes-section.tsx` and
`library-section.tsx`, both on the `HubSection` shell with their own four
states, so one failed hook cannot blank the hub. The library section colours a
due date by `dueBadge()` — the same function the page uses, not a second
implementation.

`cr-boot` is gone from all three pages (the shell's `PageTransition` already
animates route entry). The shared-note card became a `Link` instead of a
`<button onClick={router.push}>`, which restores middle-click and cmd-click.

**Verified:** lint clean, `tsc --noEmit` clean, `npm run build` compiled, and all
three routes serve 200 off a running dev server. ⚠️ **Not verified:** the
signed-in visual pass and the forced-failure pass that would prove `ErrorCard`
actually appears where the empty state used to — both need a real session, and
Clerk's Turnstile still cannot be cleared headlessly.

---

## Plan 11/Degraded envelope — landed 2026-07-31

Plan 01 Task 3's sweep stopped at 19 of 32 hook files. The thirteen it missed
were almost entirely the hooks behind the nine unowned surfaces. All eleven of
those files now carry the envelope — eighteen query functions in total
(`use-resume` alone holds four).

Converted: `use-expenses` · `use-forum` · `use-friends` · `use-library-items` ·
`use-internship-applications` · `use-resume` · `use-schedule` ·
`use-shared-notes` · `use-skills` · `use-certifications` · `use-study-groups`.

**Two functions stayed hand-rolled on purpose**, because `fetchDegradable`'s
401/404/503 rule would have misclassified their answers:

- `fetchSharedNote` swallows **404**, which means "this note is not shared with
  you" — a real answer, not an outage. It now returns `degraded: false` on 404
  and `degraded: true` only on 401/503, which is strictly more than it reported
  before (it previously threw on both).
- `fetchMessages` swallows **403**, which means "you are not a member of this
  group". Same treatment. Its `refetchInterval` poll was preserved — dropping
  that option would have silently killed live group chat.

No page reads the flag yet; the four cluster plans consume it. Every hook's
exported `data` type is unchanged, which is why no consumer needed editing.
Gate: lint clean, `tsc --noEmit` clean, `npm run build` clean.

---

## Plan 07/Marketing — **COMPLETE bar one held item**: Tasks 2, 3, 6 (2026-07-31)

Supersedes the PARTIAL note below. Landed since it:

- **Task 2 — `BunkCalculatorWide` rebuilt** (`03291b6`): onto the `Panel` voice and
  the motion tokens, decoration ring dropped. Still calls production
  `calculateBunk` — the demo stays honest.
- **Task 3 — the home is rebuilt** (`5609280`): new `components/landing/home-page.tsx`
  (382 lines) on `SiteHeader`/`SiteFooter`, rendered by both `/` and `/landing`.
  The 669-line inline `MarketingPage` is deleted, and with it `bunk-instrument.tsx`
  and `hero-float-cards.tsx` (204 lines of orphans). Net −491 lines. The home has a
  mobile menu for the first time, inherited from the shared shell.
- **Task 6 — `/launching-soon` joins the shared shell** (`40c6650`), and the dead
  decoration classes come out of the auth layout, `admit-card.tsx` and
  `legal-layout.tsx`.

Correctness bar re-run on the resulting tree: `npm run lint` clean, `tsc --noEmit`
clean. The phantom Squad tier is gone from the product surface (the one "squad" hit
left is a `/forum` input placeholder, unrelated).

### Then Task 4's presentational half — the founder decision came back "name both"

- **`v2-landing` dropped from the five standing pages** — `/about`, `/pricing`,
  `/features`, `/news`, `/contact`. They were still dark-locked while the rebuilt
  home follows the theme, so the public site changed appearance mid-navigation.
  The only wrapper left in the tree is `admin/(panel)/layout.tsx` (×2), which no
  marketing plan owns and which is deliberately dark — left alone.
- **Bot naming: both, and neither claimed as live.** The plan said rename
  "Telegram bot" → "WhatsApp bot"; the founder chose to name both. Checked before
  writing the copy: **neither bot is connected** — `frontend/.env.local` carries no
  `TELEGRAM_*` and no `WHATSAPP_*` keys, and `telegramConfigured()` /
  `whatsappConfigured()` both gate on them. So the earlier note below is itself
  wrong where it calls Telegram "built and shipped": it is built and **guarded**,
  same as WhatsApp. Copy now names both and describes both as opening once
  platform approval lands (`/about` card + prose + metadata, `/features` card,
  `/contact` channel, root `layout.tsx` metadata; `/pricing` already said both).
- **`/news` retired the "65 universities seeded" item** — the last surviving
  DEC-037 contradiction on the public site.

**Plan 07 is complete.** The rebuild corpus' only remaining gap is the nine
unowned surfaces.

---

## Plan 07/Marketing — **PARTIAL**: Tasks 1, 4 (partial), 5, 7 (2026-07-31)

Landed since the note below: Tasks **5** and **7** in full, and the
factual-correctness half of Task **4**.

- **Privacy policy named the wrong AI subprocessor.** §4 listed **Groq**; AI has run on DeepSeek since DEC-016. That is a factual error in a legal document naming who processes student data — fixed.
- **The "65+ colleges" claim was false.** DEC-037 removed university seeding; rows are created from what students type. Both instances (the feature strip and the FAQ answer) now say "Any college" and describe how a college actually gets added.
- **All five hardcoded CTAs now use `getPrimaryCta()`** — `/about`, `/pricing` ×2, `/features`, `/news`. While waitlist mode is on, `/about` and `/pricing` pointed at `/sign-up`, which **dead-ends signed-out visitors into `/launching-soon`**. `/features` and `/news` hardcoded `/waitlist`, which breaks the other way at launch.
- **`/features` and `/news` are now on the middleware launch whitelist** — signed-in non-admins were being 307'd off two public pages.
- **Waitlist form** gained the optional `stream`/`college` fields (UI-only; both were already in the API's `.strict()` schema). Empty values are omitted rather than sent, since `stream: ""` would 400 against the enum.

### HELD for a founder decision: the Telegram → WhatsApp rename

Task 4 also instructs renaming "Telegram bot" to "WhatsApp bot" across `/about`
and `layout.tsx` metadata. **I did not do it**, because it would make the public
pages less accurate, not more:

- **Telegram is built and shipped** — `TelegramLink`, `use-telegram.ts`, and a "Free" badge on every plan in Settings.
- **WhatsApp Cloud API is not connected** (CLAUDE.md's services list), and `lib/plan-gate.ts` makes it Pro-only.

So the copy currently names a working, free feature, and the plan would point it
at one that does not yet function. That contradicts the same honest-positioning
principle the plan invokes elsewhere when it drops fabricated testimonials and
the 65+ colleges claim. The PRD does treat the WhatsApp bot as a headline
feature, so the rename is probably right *eventually* — it should land when
WhatsApp keys do, or the copy should name both.

**Still outstanding in Plan 07:** Tasks 2, 3, 6, and the presentational half of
Task 4 (the `v2-landing` wrapper drops and the WhatsApp naming above).

---

## Plan 07/Marketing — Task 1 (2026-07-31)

Task 1 landed (`4a3a934`): `LAUNCH_DATE` has one home (`lib/marketing.ts`) instead
of three, both `SiteHeader`/`SiteFooter` and their mobile panel drive their CTA
from `getPrimaryCta()`, `Reveal` moved onto the motion tokens, and `JoinCta` lost
its infinite pulse (a banned decoration animation) plus its hardcoded easing.
Grep-verified: no `2026-08-01T00:00:00` literal survives outside `lib/marketing.ts`.

**Tasks 2–7 are NOT done.** Stopped deliberately at a clean, building tree rather
than starting Task 3's ~500-line home rebuild without the context to finish it.
What remains, in the plan's order:

| Task | Scope | Why it matters |
| --- | --- | --- |
| 2 | Port `BunkCalculatorWide`, drop legacy vocabulary | Blocks Task 3 (the home renders it) |
| 3 | Rebuild the home on `SiteHeader`/`SiteFooter`; delete the 669-line inline `MarketingPage` | The largest single piece. Also the only page without a mobile menu today |
| 4 | Content contradictions: Squad tier, WhatsApp naming, **Groq→DeepSeek**, the "65+ colleges" claim (false since DEC-037 stopped seeding universities) | These are factual errors on live public pages — arguably the highest-value remaining work in the whole corpus |
| 5 | Waitlist form gains optional `stream`/`college` (UI-only; the API's Zod schema already accepts both) | — |
| 6 | `/launching-soon` onto the shared shell; dead classes out of auth + legal | — |
| 7 | Middleware whitelist for `/features` and `/news`, full gate | **`/features` and `/news` may not be publicly reachable** — worth checking before launch regardless of the rest |

Everything before Task 1 in this document is complete. Plan 07 is the only
unfinished plan besides the nine unowned surfaces.

---

## Plan 06/Onboarding (file: 2026-07-29-rebuild-06-onboarding.md) — landed 2026-07-31

The 819-line monolithic wizard split into a persistable draft model plus three
presentational components. `POST /api/onboarding/complete` is untouched — same
fields, same `.strict()` schema, same idempotency; the client just started
sending the `batch` and per-slot `room` fields the API always accepted.

- PROVIDED: `components/onboarding/finish-setup-invite.tsx`. **This closes the last pending obligation in this document** — Plan 03 recorded the mount as pending because the component did not exist when the Today timeline was assembled. `<FinishSetupInvite />` is now mounted at the top of `dashboard/page.tsx` (`0c771bc`).

### The three defects it fixed

1. **A refresh at step 8 cost the student everything.** All nine steps lived in `useState`. Every answer now mirrors into `localStorage` under `vespor:onboarding:v1:<clerkId>`, restores on return with a "Picked up where you left off" toast, and is cleared **only** on a 2xx from the API.
2. **A 503 told the student "Saved — will sync once the database is connected", then navigated to `/dashboard`.** Nothing had been written and the state was gone. A 503 now says nothing was saved, keeps them on the page, and leaves the draft intact.
3. **Every 400's `error` string was discarded** by a bare `throw new Error()`, so "endTime must be after startTime" surfaced as "Couldn't save. Please try again." The response body's `error` is now surfaced verbatim.

Also fixed: `defaultTermDates()` used `toISOString().slice(0, 10)`, which set the term start to **yesterday** for every IST student onboarding before 05:30. `localDate()` reads the local calendar instead.

### Interaction cost: ~100 taps → ~25

The timetable step was four dropdowns per class. It is now a paint grid — pick a
subject, tap the hours it meets. 7 days × 11 hours = 77 cells, deliberately under
the API's `MAX_SLOTS = 80`, so a fully painted grid can never be rejected. Non-hour-aligned
times (09:30 starts) are out of scope by design; the hint points at `/timetable`
for fine-tuning.

The step rail also kills the 6-Back-6-Continue tax: every visited step is one tap
away, and steps beyond the furthest reached stay locked so a forward jump cannot
skip validation.

### `/api/universities` is fetched late and windowed

The old wizard fetched the whole university table the moment step 0 mounted. The
fetch is now deferred until the college step is reached, and the match list is
hand-windowed (fixed 44px rows, scroll-position slicing — no new dependency; the
repo has no virtualization library and this plan did not add one). The old
`slice(0, 5)` cap is gone, so every match is reachable by scrolling.

**Note for whoever owns `/api/universities`:** it still takes no query param, so
filtering is client-side over the full table. That is fine at current registry
size and was explicitly in scope-bounds here, but a search param would let the
picker stop downloading the whole table.

---

## Plan 10/Settings & Library (file: 2026-07-29-rebuild-10-settings-library.md) — landed 2026-07-31

- PROVIDED: `?tab=profile|plan|preferences|integrations` deep links into `/settings`. No consumer yet — support conversations and future in-app links are the point, particularly Integrations, where the Telegram/WhatsApp linking flows live. Unknown values fall back to `profile` rather than leaving every panel closed.
- PROVIDED: `/community` is titled **Library**. Nav-only rename per contracts §10.6 — the route is unchanged.

### The three entitlement/error bugs it fixed, all live before this

1. **`/community` misreported entitlement on failure.** `canUpload = data?.canUpload ?? false` turned any 503 into "Uploading is Pro" for a paying Pro user. `canUpload` is now `boolean | null`; while unknown, the action slot renders **neither** the Share button nor the Pro lamp, and the empty state only appends the Pro sentence on a *known* `false`.
2. **`/settings` misreported a Pro user's storage ceiling on failure.** `limit ?? 1_073_741_824` substituted the Free 1 GB cap whenever the files hook degraded — a confident, wrong statement about what someone paid for. There is no fallback limit any more; an unknown quota renders `ErrorCard`.
3. **`/settings` Storage panel had no loading or error state at all**, so a failed fetch rendered `0 B / 1 GB`. Four states now.

`digest-prefs.tsx` had the same shape of bug and got the same treatment — a failed prefs fetch used to render as "every channel switched off", which reads as a choice the student made.

### Deviation 20. `components/library/` is NOT dead — Task 4 resolved against the plan's premise

Plan 10 Task 4 says `library-item-row.tsx` / `library-item-dialog.tsx` "may be dead"
because `community/page.tsx` doesn't import them. They are live: **`app/(dashboard)/library/page.tsx`
imports both** (`LibraryItemRow` ×3, `LibraryItemDialog` ×1). That page is one of
the nine surfaces from the v2 feature merges, which landed *after* this plan corpus
was written — so the plan could not have known.

Consequence: nothing deleted, and `/community` keeps its inline rows (extracting a
component with one call site is churn). `components/library/` holds live components;
`components/community/` stays the empty `.gitkeep` stub, untouched — deleting it for
tidiness risks a conflict with Plan 06, which contracts also pointed at that path.
**Exactly one of the two directories holds live components, as Task 4 requires.**

### Deviation 21. `StatProgress` has a second consumer

Task 2's grep found `/files` (Plan 05's, already landed) also mounts `StatProgress`.
Its `color`-prop contract is unchanged, so `/files` is unaffected — recorded because
the plan asked for second consumers to be named.

### The digest picker promises what the cron cannot deliver

`vercel.json` still schedules `30 1 * * *` (daily, 07:00 IST), not the hourly run
DEC-035 specifies — Vercel's Hobby plan refuses sub-daily crons and the refusal
fails the whole deploy. The hour picker therefore stores a preference the
infrastructure does not honour. Rather than silently dropping the control, the
field now says briefings currently go out once each morning and that the chosen
hour applies when per-hour sending is on. **Founder decision still open:** move to
Vercel Pro and restore `0 * * * *`, or drive the endpoint from an external hourly
scheduler. `vercel.json` is in no plan's ownership, so it was not touched.

---

## Plan 09/Subjects list, card & dialog (file: 2026-07-29-rebuild-09-subjects-list.md) — landed 2026-07-31

- PROVIDED: the subject-color token migration is now complete at its **source**. `subject-dialog.tsx` writes `"subject-1"`…`"subject-6"`, never hex. No DB rows were rewritten and no backfill exists — a legacy-hex subject opens with the right swatch pre-selected (via `subjectColorKey`) and migrates itself the next time it is saved. Plan 04's Overview tab already wrote keys independently; the two agree.
- FIXED — the bug this plan existed for: `/subjects` had **no error state**. A failed `/api/subjects` fell through to "Add your first subject", telling a student with twelve subjects they had none and inviting them to re-create one. Four states now render in order.
- DELETED: `components/shared/mastery-ring.tsx` — grep-verified zero consumers (Plan 03 removed the dashboard usage and deleted `weakness-radar.tsx`; Task 2 here removed the last one).

### Deviation 18. The mastery meter was dropped, not rebuilt

Plan 09 Task 2 says to replace `MasteryRing` on the subject card with "a compact,
token-colored meter" so the information survives. It was removed outright instead.

`masteryScore` is `Float @default(0)` in the schema with **zero write paths** in
the entire app — `grep -rn masteryScore` finds only reads. Every card would
therefore render an identical 0% bar forever, which on a brand-new subject reads
as failure rather than as "no data". That is precisely the dead metric spec §9
names, and the sibling plans already acted on it: Plan 03 deleted the dashboard's
"Avg. mastery" tile, Plan 04 removed the subject hub's mastery gauge, and
`WeaknessRadar` died with `/planner`. Rebuilding the signal here would have
reintroduced, on the most-visited list in the app, the exact thing three other
plans removed.

**If mastery ever gets a write path, the card is where the meter belongs** — the
plan's `role="progressbar"` + `aria-valuenow` + never-color-alone spec still
stands and should be followed then.

### Deviation 19. Swatch selection uses `ring`, focus uses `outline`

Plan 09 Task 1 asks for a selection ring and "a visible focus ring distinct from
the selection ring". Both drawn with `ring-*` would collide — `focus-visible:ring-ring`
and `ring-subject-N` set the same property, so focusing the chosen swatch would
hide which swatch is chosen. Selection is `ring-2 ring-subject-N` (static local
map, since `lib/subject-colors.ts` is Plan 01's and read-only); focus is
`focus-visible:outline-2 outline-ring`. Different properties, both visible at once.

---

## Plan 04/Subjects & Life (file: 2026-07-29-rebuild-04-subjects-life.md) — landed 2026-07-31

Plan 04 says to record these in the PR body rather than here, because parallel
sessions own the tracker. That window is closed — this session is running the
plans in sequence — so the record lives with the others.

- PROVIDED: `?subject=` scoping on `/marks` and `/attendance` (the obligation Plan 03's hero chips and Plan 08's Life hub emit links against — both are now live end to end). Also the `?tab=overview|attendance|marks|notes|files|modules` deep-link contract on `/subjects/[id]`.
- SHARED, not duplicated: `components/marks/subject-marks-card.tsx` (mounted by `/marks` and the hub's Marks tab) and `components/attendance/subject-attendance-panel.tsx` (mounted by `/attendance` and the hub's Attendance tab).
- Subject-scoped upload uses a **component-local** `useMutation` in `subject-files-tab.tsx` because `src/hooks/*` is frozen (contracts §10.8). Same endpoint, same `["files", userId]` invalidation, plus the optional `subjectId` form field the API already accepts. **Follow-up:** fold into `use-files.ts` post-rebuild.
- DELETED: `components/subjects/marks-section.tsx` (read-only summary, superseded by `SubjectMarksTab`). Grep-verified: its only consumer was the old detail page. Note `components/life/marks-section.tsx` is a *different* file (Plan 08's) and is untouched.
- REMOVED, not redesigned: the mastery `Gauge` on the old subject detail page — `masteryScore` still has no write path (spec §9). The page-local `["subject", id]` query also died; the hub reads `useSubjects()` so `useUpdateSubject`'s invalidation refreshes the header for free.
- FIXED in passing: `/attendance` defaulted to the first subject on every visit (`useState` selection). The URL is now the single source, so refresh and back keep the subject.
- FIXED in passing: `/timetable` rendered MON–SAT only, so a Sunday class — saveable from both the dialog and onboarding — silently never appeared. The Sunday column now shows when it has classes.
- NOT TOUCHED (sibling plan 09 owns them): `subjects/page.tsx`, `subject-dialog.tsx`. The hub's Overview writes token keys independently; `subjectColorKey` renders either storage format, so landing order does not matter.
- DEFERRED by the plan: the `/marks` internal/external split branch stays (it renders from real data); past-date attendance marking stays with `CatchUp`.

---

## Plan 02/Today (file: 2026-07-29-rebuild-03-today.md) — landed 2026-07-30

- PROVIDED: `id="today-classes"` anchor on /dashboard (⌘K mark-attendance target) and `id="catch-up"` anchor (briefing link target).
- ORPHANED, not deleted (outside this plan's ownership): `src/hooks/use-dashboard-layout.ts`, `src/lib/dashboard-widgets.ts`, `src/app/api/dashboard-layout/route.ts` (customize feature retired; API deletions banned). They still reference each other, so nothing is dangling — the route just serves a layout no page reads.
- DELETED beyond the plan's list: `src/components/dashboard/study-heatmap.tsx` — it was Plan 05's temporary re-export shim whose stated delete condition ("once the pre-rebuild dashboard stops importing this path") this rewrite meets. The real component lives at `components/study/study-heatmap.tsx` and `components/study/focus-section.tsx` still mounts it.
- EMITTED forward links that need Plan 04: `/attendance?subject=<id>` (hero at-risk chips; param ignored until then). `/life?view=habits` (briefing habit rows) already resolves — Plan 08 landed.
- DEFERRED (spec §3.3 "row links to the item"): task rows link to /tasks — no per-task URL exists and adding one is a URL/API change, banned. Checkbox is the primary interaction.
- DEFERRED: briefing attendance warnings link to /attendance unscoped — the Digest payload carries no subjectId (API change banned).
- PENDING: mount `<FinishSetupInvite />` at the top of `dashboard/page.tsx` — Plan 06 has not landed, so `components/onboarding/finish-setup-invite.tsx` does not exist yet. One-line follow-up when it does.

---

## Plan 01 work still outstanding

**None — Tasks 3, 11, 13 and 14 landed 2026-07-30.** Plan 01 is complete and the
parallel window (Plans 02–10) is open. What each task actually shipped, and where
it deviated, is below.

---

## Deviations from contracts (Plan 01, part 2 — Tasks 3/11/13/14)

### 6. The degraded sweep covers 19 of 32 hook files, not all of them

Contracts §3.6 names 19 hook files; all 19 converted (every read hook in each,
32 read hooks total — `use-attendance.ts` alone has three, `use-ai.ts` four).

`src/hooks/` now holds **32** files. The other 13 arrived with the v2 feature
merges and still hand-roll the status swallow: `use-resume.ts`, `use-skills.ts`,
`use-certifications.ts`, `use-internship-applications.ts`, `use-expenses.ts`,
`use-schedule.ts`, `use-forum.ts`, `use-friends.ts`, `use-study-groups.ts`,
`use-library-items.ts`, `use-shared-notes.ts`, `use-note-shares.ts`,
`use-resource-links.ts`.

They feed the nine unowned surfaces, so converting them here would edit files
no plan owns. **Obligation on the unowned-surfaces plan:** same sweep, same
pattern. Task 3's grep gate therefore reads "`res.status === 401` survives only
in those 13", not "only in `use-user.ts`".

### 7. Three direct cache writes had to change with the envelope

Contracts §3 says mutation hooks are untouched. Three of them write a read
query's cache directly, which the envelope breaks — a bare payload written over
`{data, degraded}` reads back as `undefined`:

- `use-digest.ts` → `useUpdateNotificationPrefs`'s `setQueryData` now writes
  `{data, degraded: false}`.
- `use-habits.ts` → `useToggleHabitLog`'s optimistic write patches `.data`
  inside the envelope.
- `use-modules.ts` → `useUpdateLesson`'s optimistic write, same.

Every `invalidateQueries` key and every `mutationFn` is verbatim. Any future
`setQueryData` against a converted read key must wrap in the envelope.

### 8. Two of five Task 14 deletions were declined

Deletion law applied; both have live consumers:

- **`components/shared/stat-card.tsx` stays** — `app/(dashboard)/library/page.tsx`
  imports `StatCard` in three places. `/library` belongs to Plan 10.
  (`components/landing/hero-float-cards.tsx` defines its own local `StatCard`;
  unrelated.) **Obligation on Plan 10:** replace those three, then delete.
- **`store/app-store.ts` stays** — already recorded as deviation 4 (admin panel).

Deleted, zero consumers confirmed: `shared/verdict-badge.tsx`,
`shared/auth-not-configured.tsx`, `auth/floating-particles.tsx`.

### 9. `globals.css`: five classes pruned, six kept

Deleted (zero references): `.tilt-hover`, `.text-gradient`, and the `.cr-lamp` /
`.cr-scan` / `.cr-flicker` no-op block.

Kept despite being on contracts' delete list, because they are live: `.cr-boot`
(23 uses, admin panel), `.tick-corners` (14), `.grid-field` + `.scanlines`
(auth layout, `/launching-soon`, legal pages), `.glow-primary` (3),
`.text-glow` (2). A follow-up sweep can revisit once the marketing/auth/admin
surfaces are rebuilt.

### 10. The registry's `calendar.tsx` shipped Tailwind-4 syntax

`npx shadcn@2 add calendar` served the current (react-day-picker v9+/Tailwind 4)
component regardless of the pinned CLI. Retokened for Tailwind 3.4: `has-focus:`
→ `focus-within:`, `shadow-xs` → `shadow-sm`, and the two `rtl:**:[…]` chevron
flips dropped (the `**:` descendant variant does not exist in v3, and nothing
else in the app is RTL-aware). Bare `h-[--cell-size]` var shorthand is fine —
Tailwind 3.3+ supports it. `popover`/`switch`/`slider` came back as correct v2
output, token-based, unedited.

The same `add` run reformatted `ui/button.tsx` (a cosmetic `extends` reflow, no
class changes); reverted to keep the diff honest.

### 11. Three motion utilities were ambiguous and silently at risk

Task 9's shell shipped `duration-[--dur-fast] ease-[--ease-out]` in `topbar.tsx`,
`bottom-nav.tsx`, and `sidebar-nav.tsx`. Tailwind warned on every build: bare
`duration-`/`ease-` match both the transition and animation plugins. Rewritten
as `[transition-duration:var(--dur-fast)]` /
`[transition-timing-function:var(--ease-out)]`. **The build is now warning-free.**

---

## What Plan 01 could not verify by machine

`npm run lint`, `npx tsc --noEmit`, and `npm run build` are all clean, and every
shell page was smoke-hit on the dev server with no 500 and no runtime error in
the log. **`/dashboard` answers 307, not 200** — that is the documented dev-Clerk
handshake redirect, not a missing route.

Not verified, because signing in needs a human (Clerk's Turnstile cannot be
cleared headlessly): the ⌘K action list rendering five entries on an empty query,
the `bunk`/`att`/`digest` keyword probes, "New task" opening `TaskDialog` from an
arbitrary page, `DatePicker` keyboard behaviour and its selected-day contrast in
both themes, and the light/dark + reduce-motion + desktop→mobile passes. All of
Task 11's, 13's and 15's interactive checks are therefore **open**, and worth one
signed-in walkthrough before the parallel window closes.

---

## Fixed in passing

`main` could not build. Eight failures, all from the v2 feature merges, none
from rebuild work: a `Buffer`-as-`BodyInit` type error in
`api/resume/export/pdf`, six `react/no-unescaped-entities` errors, and one
unused variable. Fixed in `b055548`. Before that commit, `npm run build`
failed, which means **production could not be deployed**.
