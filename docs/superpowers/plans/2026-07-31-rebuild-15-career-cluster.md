# Career cluster rebuild — `/resume`, `/skills`, `/placements` — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split the corpus' two largest remaining page files, give all three Career surfaces the four states, and make `/placements` reachable from the destination that owns it.

**Architecture:** Career has no hub page — `/resume` **is** the destination's landing surface (Plan 01 deviation 2), so it carries the cross-links. `/resume` (706 lines, five inline components) splits into `components/resume/*`; `/skills` (383, five inline components) into `components/skills/*`; `/placements` (96) keeps its shape and gains the states it never had.

**Tech Stack:** Next.js 14 App Router, TanStack Query v5, Tailwind 3.4, shadcn/ui, lucide-react, sonner.

## Global Constraints

- Prettier: **no semicolons**, double quotes, 2-space indent, `trailingComma: es5`.
- Bar: `npm run lint` (**zero warnings** — the Campus cluster cleared the last one; do not reintroduce), `npx tsc --noEmit`, `npm run build`.
- **No API route, Zod schema, or Prisma model changes.**
- `cr-boot`, `tick-corners` banned. Extractions are verbatim moves except where a step says otherwise.
- Never `git add -A`.

## The defects this cluster fixes

1. **`/placements` has no empty-vs-error distinction and no error branch at all.** It is the thinnest of the nine surfaces and the only one whose failure mode renders a full-page invitation to "Track your first application" — to a student who may have fifteen in flight.
2. **`/resume` navigates with `window.location.href = "/skills"`** (line 640), a full document reload inside an SPA: the whole React tree, Clerk session and query cache are thrown away and rebuilt to move between two pages of the same destination.
3. **`/placements` is unreachable from its own destination.** `lib/nav.ts` puts `/skills` and `/placements` under Career, whose href is `/resume`; `/resume` links `/skills` but never `/placements`.
4. **Every read on all three pages renders its empty state on failure** — `/resume`'s four ("No education added yet", "No experience added yet — internships count", "No projects added yet", "Nothing logged yet"), `/skills`' two, `/placements`' one.
5. **PDF export has no error surface of its own.** It is a network call whose failure currently produces a toast and nothing else; a student who tried twice cannot tell whether the second attempt ran.

## File Structure

| File | Change |
| --- | --- |
| `frontend/src/components/resume/resume-pdf.ts` | create — `downloadResumePdf()`, `fmtMonth()` |
| `frontend/src/components/resume/profile-form.tsx` | create — move + error branch |
| `frontend/src/components/resume/education-section.tsx` | create — move + error branch |
| `frontend/src/components/resume/experience-section.tsx` | create — move + error branch |
| `frontend/src/components/resume/projects-section.tsx` | create — move + error branch |
| `frontend/src/components/resume/skills-summary.tsx` | create — move, router push, `/placements` link |
| `frontend/src/app/(dashboard)/resume/page.tsx` | modify — composition + export action |
| `frontend/src/components/skills/cert-format.ts` | create — `STATUS_TONE`, `STATUS_LABEL`, `formatDate()` |
| `frontend/src/components/skills/skill-chip.tsx` | create — move, `tick-corners` out |
| `frontend/src/components/skills/skills-panel.tsx` | create — move + error branch |
| `frontend/src/components/skills/add-cert-form.tsx` | create — verbatim move |
| `frontend/src/components/skills/cert-row.tsx` | create — verbatim move |
| `frontend/src/components/skills/certifications-panel.tsx` | create — move + error branch |
| `frontend/src/app/(dashboard)/skills/page.tsx` | modify — composition |
| `frontend/src/app/(dashboard)/placements/page.tsx` | modify — states, `cr-boot` out |

---

### Task 1: `components/resume/*` — the five sections come out

**Files:**
- Create: `resume-pdf.ts`, `profile-form.tsx`, `education-section.tsx`, `experience-section.tsx`, `projects-section.tsx`, `skills-summary.tsx` under `frontend/src/components/resume/`

**Interfaces:**
- Produces: `downloadResumePdf(): Promise<void>` · `fmtMonth(iso: string | null): string` · `ProfileForm()` · `EducationSection()` · `ExperienceSection()` · `ProjectsSection()` · `SkillsSummary()`

- [ ] **Step 1: `resume-pdf.ts`** — `downloadResumePdf` and `fmtMonth` moved verbatim from the page's lines 34–57.

- [ ] **Step 2: Each section moves verbatim, then its `isLoading` branch becomes the ladder**

For each of `ProfileForm`, `EducationSection`, `ExperienceSection`, `ProjectsSection`, destructure `{ data, isPending, isError, degraded, refetch }` and replace

```tsx
        {isLoading ? (
          <Skeleton className="h-14 w-full rounded-md" />
        ) : !rows?.length ? (
```

with

```tsx
        {isPending ? (
          <Skeleton className="h-14 w-full rounded-md" />
        ) : isError || degraded ? (
          <ErrorCard onRetry={() => void refetch()} />
        ) : !rows?.length ? (
```

`ProfileForm`'s early `if (isLoading)` return becomes `if (isPending)`, with an `if (isError || degraded) return <ErrorCard … />` after it. **Keep `ProfileForm`'s render-phase hydration block** (`if (profile && !hydrated) { … setHydrated(true) }`) exactly as written — it is a deliberate render-phase sync that React supports for deriving state from props, and rewriting it into an effect would introduce a flash of empty inputs.

- [ ] **Step 3: `SkillsSummary` loses the full page reload and gains the missing link**

```tsx
          action={{
            label: "Go to Skills",
            onClick: () => router.push("/skills"),
          }}
```

with `const router = useRouter()` from `next/navigation`. Below the summary line, add the Career cross-link `/resume` never had:

```tsx
          <p className="text-muted-foreground">
            Tracking applications?{" "}
            <Link href="/placements" className="text-primary hover:underline">
              Placements
            </Link>{" "}
            keeps every company and stage in one board.
          </p>
```

- [ ] **Step 4: Typecheck and commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/resume/
git commit -m "feat(resume): extract five sections, each with an error state"
```

---

### Task 2: `/resume` becomes composition, with a real export state

**Files:**
- Modify: `frontend/src/app/(dashboard)/resume/page.tsx`

- [ ] **Step 1: Reduce the page to its header, the export action, and five children.** 706 lines become roughly 70.

- [ ] **Step 2: The export button keeps its `downloading` state and toast**, and gains an inline failure line so a student can see the last attempt failed without having caught the toast:

```tsx
  const [exportError, setExportError] = useState<string | null>(null)
```

set on catch, cleared at the start of each attempt, rendered under the header as `text-sm text-critical` when non-null.

- [ ] **Step 3: Typecheck, lint, commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/app/\(dashboard\)/resume/page.tsx
git commit -m "refactor(resume): page is composition, 706 lines to ~70"
```

---

### Task 3: `components/skills/*`

**Files:**
- Create: `cert-format.ts`, `skill-chip.tsx`, `skills-panel.tsx`, `add-cert-form.tsx`, `cert-row.tsx`, `certifications-panel.tsx` under `frontend/src/components/skills/`
- Modify: `frontend/src/app/(dashboard)/skills/page.tsx`

**Interfaces:**
- Produces: `STATUS_TONE: Record<CertStatus, LampTone>` · `STATUS_LABEL: Record<CertStatus, string>` · `formatDate(iso: string | null): string | null` · `SkillChip({ skill })` · `SkillsPanel()` · `AddCertForm()` · `CertRow({ cert })` · `CertificationsPanel()`

- [ ] **Step 1: `cert-format.ts`** — the two lookup maps and `formatDate`, moved verbatim.
- [ ] **Step 2: `SkillChip`** — verbatim except `panel tick-corners group` → `panel group`.
- [ ] **Step 3: `SkillsPanel` and `CertificationsPanel`** — same ladder substitution as Task 1.
- [ ] **Step 4: `AddCertForm`, `CertRow`** — verbatim moves.
- [ ] **Step 5: The page becomes a header plus the two panels.**
- [ ] **Step 6: Typecheck, lint, commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/skills/ frontend/src/app/\(dashboard\)/skills/page.tsx
git commit -m "feat(skills): extract chips, panels and cert form, each with an error state"
```

---

### Task 4: `/placements` — the states it never had

**Files:**
- Modify: `frontend/src/app/(dashboard)/placements/page.tsx`

- [ ] **Step 1: Ladder.** `{ data, isPending, isError, degraded, refetch }`; `PageSkeleton rows={3}` → `ErrorCard` → the existing hand-rolled empty panel → `ApplicationBoard`.
- [ ] **Step 2: The hand-rolled empty block becomes `EmptyState`** with `icon={Briefcase}`, the same title and description, and `action={{ label: "Add application", onClick: openCreate }}` — one empty-state component across the nine surfaces rather than a bespoke panel here.
- [ ] **Step 3: `cr-boot` out of the wrapper.**
- [ ] **Step 4: Typecheck, lint, commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/app/\(dashboard\)/placements/page.tsx
git commit -m "feat(placements): four states, shared EmptyState, cr-boot out"
```

---

### Task 5: Cluster gate and corpus close-out

- [ ] **Step 1: Grep gates**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
grep -rn "cr-boot\|tick-corners" frontend/src/app frontend/src/components
grep -rn "window.location.href" frontend/src/app frontend/src/components
```

Expected: no hits in either (any `cr-boot` left in `globals.css` is the keyframe definition, which Plan 01 kept — page usage is what this gate covers).

- [ ] **Step 2: Full bar** — lint (zero warnings), `tsc --noEmit`, build.

- [ ] **Step 3: Confirm every one of the nine surfaces now reads `degraded`**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
grep -rln "degraded" frontend/src/app/\(dashboard\)/{expenses,forum,friends,library,placements,resume,schedule,shared-notes,skills} frontend/src/components/{expenses,forum,resume,skills,library,shared-notes,campus,life,study}
```

- [ ] **Step 4: Browser verification** — signed in, all three Career surfaces render four states; a forced failure produces `ErrorCard` on each; `/resume` reaches `/skills` and `/placements` without a document reload.

- [ ] **Step 5: Append the cluster note AND a corpus close-out section** to `docs/project-space/rebuild-cross-plan-notes.md`: the nine unowned surfaces are owned, the "Pending obligations" table's last unassigned row can be struck, and what remains unverified.
