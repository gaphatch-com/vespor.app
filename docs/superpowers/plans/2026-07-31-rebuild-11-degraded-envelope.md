# Degraded envelope across the nine surfaces' hooks — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every hook behind the nine unowned surfaces returns `degraded: true` when a fetch is swallowed, so their pages can tell "you have nothing" apart from "the service is down".

**Architecture:** `lib/degraded.ts` already exports `fetchDegradable<T>(url, fallback, init?)` returning `{ data, degraded }`, and `use-tasks.ts` is the reference consumer: the hook spreads the query, then re-exposes `data: query.data?.data` and `degraded: query.data?.degraded ?? false`. This plan applies that same shape to the seventeen query functions across eleven hook files. Mutations are untouched. Page components are untouched — they keep reading `data` with the same type, and `degraded` simply becomes available for the cluster plans that follow.

**Tech Stack:** TanStack Query v5, TypeScript, Next.js 14 App Router.

## Global Constraints

- Prettier: **no semicolons**, double quotes, 2-space indent, `trailingComma: es5`. Match it exactly.
- There is no test suite in this repo. The correctness bar is `npm run lint`, `npx tsc --noEmit`, and `npm run build` — all clean, run from the repo root `/Users/nishhaamm/Desktop/projects/vespor`.
- **Do not change any API route, Zod schema, or Prisma model.** This plan is client-side only.
- **Do not change a hook's exported `data` type.** `useSkills().data` must stay `Skill[] | undefined` after the change, exactly as before.
- Swallowed statuses are **not** uniform. `fetchDegradable` swallows 401/404/503. Two functions in this codebase deviate and must keep their behavior — noted inline in Tasks 9 and 11.
- Never use `git add -A` in this repo. Parallel sessions share the working tree. Stage the exact paths listed.

## File Structure

| File | Query functions to convert | Responsibility after |
| --- | --- | --- |
| `frontend/src/hooks/use-expenses.ts` | `fetchExpenses`, `fetchSummary` | unchanged surface, flagged degradation |
| `frontend/src/hooks/use-forum.ts` | `fetchPosts`, `fetchPost` | ” |
| `frontend/src/hooks/use-friends.ts` | `fetchFriends` | ” |
| `frontend/src/hooks/use-library-items.ts` | `fetchLibraryItems` | ” |
| `frontend/src/hooks/use-internship-applications.ts` | `fetchApplications` | ” |
| `frontend/src/hooks/use-resume.ts` | `fetchProfile`, `fetchEducation`, `fetchExperience`, `fetchProjects` | ” |
| `frontend/src/hooks/use-schedule.ts` | `fetchSchedule` | ” |
| `frontend/src/hooks/use-shared-notes.ts` | `fetchSharedNotes`, `fetchSharedNote` | ” |
| `frontend/src/hooks/use-skills.ts` | `fetchSkills` | ” |
| `frontend/src/hooks/use-certifications.ts` | `fetchCertifications` | ” |
| `frontend/src/hooks/use-study-groups.ts` | `fetchGroups`, `fetchMessages` | ” |

Reference implementation to copy the shape from: `frontend/src/hooks/use-tasks.ts:29-47`.

## The transformation, once

Every conversion is the same three edits. Read this once; each task then names only what is specific to it.

**Edit A — the import.** Add to the existing import block at the top of the hook:

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

**Edit B — the fetch function.** Replace the hand-rolled swallow:

```tsx
async function fetchThings(): Promise<Thing[]> {
  const res = await fetch("/api/things")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load things")
  return res.json()
}
```

with the envelope call:

```tsx
async function fetchThings() {
  return fetchDegradable<Thing[]>("/api/things", [])
}
```

The explicit `Promise<Thing[]>` return annotation goes away — `fetchDegradable<Thing[]>` already fixes the type as `Promise<Degradable<Thing[]>>`, and leaving the old annotation is a type error.

**Edit C — the hook body.** Replace the bare `return useQuery({...})`:

```tsx
export function useThings() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["things", user?.id],
    queryFn: fetchThings,
    staleTime: 60 * 1000,
  })
}
```

with the unwrapping form:

```tsx
export function useThings() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["things", user?.id],
    queryFn: fetchThings,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

Keep the existing `queryKey`, `staleTime`, `enabled`, and every other option **exactly as they are**. Only the `queryFn` result handling changes.

---

### Task 1: `use-skills.ts` — the smallest conversion, and the shape check

**Files:**
- Modify: `frontend/src/hooks/use-skills.ts:29-43`

**Interfaces:**
- Consumes: `fetchDegradable<T>(url: string, fallback: T, init?: RequestInit): Promise<{ data: T; degraded: boolean }>` from `@/lib/degraded`
- Produces: `useSkills(): { data: Skill[] | undefined; degraded: boolean; isLoading: boolean; isError: boolean; ... }` — consumed by `/skills`, `/resume`, and Task 13's cluster work.

- [ ] **Step 1: Add the import**

In the import block at the top of `frontend/src/hooks/use-skills.ts`, after the `@tanstack/react-query` and `@clerk/nextjs` imports:

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

- [ ] **Step 2: Replace the fetch function**

Replace:

```tsx
async function fetchSkills(): Promise<Skill[]> {
  const res = await fetch("/api/skills")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load skills")
  return res.json()
}
```

with:

```tsx
async function fetchSkills() {
  return fetchDegradable<Skill[]>("/api/skills", [])
}
```

- [ ] **Step 3: Unwrap in the hook**

Replace the `useSkills` body with the Edit C form, preserving its existing `queryKey` and `staleTime` verbatim:

```tsx
export function useSkills() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["skills", user?.id],
    queryFn: fetchSkills,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

- [ ] **Step 4: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0, no output. A failure here means a consumer was reading something off the query object that the spread no longer provides — read the error, do not widen the return type to `any`.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/hooks/use-skills.ts
git commit -m "refactor(hooks): use-skills onto the degraded envelope"
```

---

### Task 2: `use-certifications.ts`

**Files:**
- Modify: `frontend/src/hooks/use-certifications.ts:27-41`

**Interfaces:**
- Consumes: `fetchDegradable` from `@/lib/degraded`
- Produces: `useCertifications(): { data: Certification[] | undefined; degraded: boolean; ... }`

- [ ] **Step 1: Add the import**

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

- [ ] **Step 2: Replace the fetch function**

Replace:

```tsx
async function fetchCertifications(): Promise<Certification[]> {
  const res = await fetch("/api/certifications")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load certifications")
  return res.json()
}
```

with:

```tsx
async function fetchCertifications() {
  return fetchDegradable<Certification[]>("/api/certifications", [])
}
```

- [ ] **Step 3: Unwrap in the hook**

```tsx
export function useCertifications() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["certifications", user?.id],
    queryFn: fetchCertifications,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

- [ ] **Step 4: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/hooks/use-certifications.ts
git commit -m "refactor(hooks): use-certifications onto the degraded envelope"
```

---

### Task 3: `use-library-items.ts`

**Files:**
- Modify: `frontend/src/hooks/use-library-items.ts:42-56`

**Interfaces:**
- Produces: `useLibraryItems(): { data: LibraryItem[] | undefined; degraded: boolean; ... }` — Task 12's `/library` error card depends on this flag.

- [ ] **Step 1: Add the import**

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

- [ ] **Step 2: Replace the fetch function**

```tsx
async function fetchLibraryItems() {
  return fetchDegradable<LibraryItem[]>("/api/library-items", [])
}
```

- [ ] **Step 3: Unwrap in the hook**

```tsx
export function useLibraryItems() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["library-items", user?.id],
    queryFn: fetchLibraryItems,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

- [ ] **Step 4: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/hooks/use-library-items.ts
git commit -m "refactor(hooks): use-library-items onto the degraded envelope"
```

---

### Task 4: `use-internship-applications.ts`

**Files:**
- Modify: `frontend/src/hooks/use-internship-applications.ts:43-57`

**Interfaces:**
- Produces: `useInternshipApplications(): { data: InternshipApplication[] | undefined; degraded: boolean; ... }`

- [ ] **Step 1: Add the import**

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

- [ ] **Step 2: Replace the fetch function**

```tsx
async function fetchApplications() {
  return fetchDegradable<InternshipApplication[]>(
    "/api/internship-applications",
    []
  )
}
```

- [ ] **Step 3: Unwrap in the hook**

```tsx
export function useInternshipApplications() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["internship-applications", user?.id],
    queryFn: fetchApplications,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

- [ ] **Step 4: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/hooks/use-internship-applications.ts
git commit -m "refactor(hooks): use-internship-applications onto the degraded envelope"
```

---

### Task 5: `use-schedule.ts` — a parameterized query

**Files:**
- Modify: `frontend/src/hooks/use-schedule.ts:30-44`

**Interfaces:**
- Produces: `useSchedule(date: string): { data: ScheduleBlock[] | undefined; degraded: boolean; ... }`

The `queryFn` here is an arrow closing over `date`. Only the inner function changes; the closure stays.

- [ ] **Step 1: Add the import**

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

- [ ] **Step 2: Replace the fetch function**

```tsx
async function fetchSchedule(date: string) {
  return fetchDegradable<ScheduleBlock[]>(`/api/schedule?date=${date}`, [])
}
```

Copy the exact URL and query-string shape from the function you are replacing — do not retype it from this plan if it differs; the plan's version is the expected one but the file is authoritative.

- [ ] **Step 3: Unwrap in the hook**

```tsx
export function useSchedule(date: string) {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["schedule", user?.id, date],
    queryFn: () => fetchSchedule(date),
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

Preserve the file's existing `staleTime` value if it differs from `60 * 1000`.

- [ ] **Step 4: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/hooks/use-schedule.ts
git commit -m "refactor(hooks): use-schedule onto the degraded envelope"
```

---

### Task 6: `use-friends.ts` — an object fallback, not an array

**Files:**
- Modify: `frontend/src/hooks/use-friends.ts:27-41`

**Interfaces:**
- Produces: `useFriends(): { data: FriendsResponse | undefined; degraded: boolean; ... }`

This hook's fallback is a module-level `EMPTY` constant of type `FriendsResponse`, not `[]`. Pass that same constant to `fetchDegradable` — do not inline a fresh object literal, because a new object identity on every call defeats referential stability in consumers.

- [ ] **Step 1: Add the import**

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

- [ ] **Step 2: Replace the fetch function**

```tsx
async function fetchFriends() {
  return fetchDegradable<FriendsResponse>("/api/friends", EMPTY)
}
```

- [ ] **Step 3: Unwrap in the hook**

```tsx
export function useFriends() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["friends", user?.id],
    queryFn: fetchFriends,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

- [ ] **Step 4: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/hooks/use-friends.ts
git commit -m "refactor(hooks): use-friends onto the degraded envelope"
```

---

### Task 7: `use-expenses.ts` — two queries, one with a `null` fallback

**Files:**
- Modify: `frontend/src/hooks/use-expenses.ts:56-86`

**Interfaces:**
- Produces: `useExpenses(): { data: Expense[] | undefined; degraded: boolean; ... }` and `useExpenseSummary(granularity: Granularity): { data: ExpenseSummary | null | undefined; degraded: boolean; ... }`

- [ ] **Step 1: Add the import**

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

- [ ] **Step 2: Replace both fetch functions**

```tsx
async function fetchExpenses() {
  return fetchDegradable<Expense[]>("/api/expenses", [])
}

async function fetchSummary(granularity: Granularity) {
  return fetchDegradable<ExpenseSummary | null>(
    `/api/expenses/summary?granularity=${granularity}`,
    null
  )
}
```

Take the summary URL verbatim from the function being replaced.

- [ ] **Step 3: Unwrap both hooks**

```tsx
export function useExpenses() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["expenses", user?.id],
    queryFn: fetchExpenses,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useExpenseSummary(granularity: Granularity) {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["expenses-summary", user?.id, granularity],
    queryFn: () => fetchSummary(granularity),
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

Preserve each hook's existing `staleTime` if it differs.

- [ ] **Step 4: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0. `/expenses` reads `summary?.total` style optional chains, so the extra `| undefined` from the unwrap is absorbed — if a non-optional read errors, add the `?.`, do not cast.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/hooks/use-expenses.ts
git commit -m "refactor(hooks): use-expenses onto the degraded envelope"
```

---

### Task 8: `use-resume.ts` — four queries in one file

**Files:**
- Modify: `frontend/src/hooks/use-resume.ts:30-44, 85-99, 158-172, 225-239`

**Interfaces:**
- Produces: `useResumeProfile(): { data: ResumeProfile | undefined; degraded: boolean; ... }`, `useResumeEducation(): { data: ResumeEducation[] | undefined; degraded: boolean; ... }`, `useResumeExperience(): { data: ResumeExperience[] | undefined; degraded: boolean; ... }`, `useResumeProjects(): { data: ResumeProject[] | undefined; degraded: boolean; ... }`

`ResumeProfile` is already a nullable type in this file (`fetchProfile` returns `null` on a swallow while annotated `Promise<ResumeProfile>`). Keep `null` as the fallback value and let `fetchDegradable<ResumeProfile>` carry the type.

- [ ] **Step 1: Add the import**

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

- [ ] **Step 2: Replace all four fetch functions**

```tsx
async function fetchProfile() {
  return fetchDegradable<ResumeProfile>("/api/resume/profile", null)
}

async function fetchEducation() {
  return fetchDegradable<ResumeEducation[]>("/api/resume/education", [])
}

async function fetchExperience() {
  return fetchDegradable<ResumeExperience[]>("/api/resume/experience", [])
}

async function fetchProjects() {
  return fetchDegradable<ResumeProject[]>("/api/resume/projects", [])
}
```

If `fetchDegradable<ResumeProfile>(..., null)` fails to typecheck, the `ResumeProfile` alias does not include `null`; in that case write `fetchDegradable<ResumeProfile | null>("/api/resume/profile", null)` and leave the alias itself alone.

- [ ] **Step 3: Unwrap all four hooks**

Apply the Edit C form to `useResumeProfile`, `useResumeEducation`, `useResumeExperience`, and `useResumeProjects`, each keeping its own `queryKey` and `staleTime`. For example:

```tsx
export function useResumeEducation() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["resume-education", user?.id],
    queryFn: fetchEducation,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

- [ ] **Step 4: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0. This is the file most likely to surface a consumer error — `/resume` reads all four.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/hooks/use-resume.ts
git commit -m "refactor(hooks): use-resume's four queries onto the degraded envelope"
```

---

### Task 9: `use-shared-notes.ts` — one query deviates on purpose

**Files:**
- Modify: `frontend/src/hooks/use-shared-notes.ts:24-53`

**Interfaces:**
- Produces: `useSharedNotes(): { data: SharedNoteSummary[] | undefined; degraded: boolean; ... }` and `useSharedNote(id: string): { data: SharedNoteDetail | null | undefined; degraded: boolean; ... }`

**The deviation:** `fetchSharedNote` swallows **only 404** today — `if (res.status === 404) return null`. A 404 on a single shared note means "this note is not shared with you", which is a real answer, not a degradation. `fetchDegradable` would also swallow 401 and 503 there, which is an improvement for the error card, but it would then flag a legitimate 404 as `degraded`. Resolve it this way: use the envelope for the list, and leave `fetchSharedNote` hand-rolled but extended, so a genuine "not shared with you" stays distinguishable from an outage.

- [ ] **Step 1: Add the import**

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

- [ ] **Step 2: Replace the list fetch**

```tsx
async function fetchSharedNotes() {
  return fetchDegradable<SharedNoteSummary[]>("/api/shared-notes", [])
}
```

- [ ] **Step 3: Extend the detail fetch by hand**

Replace:

```tsx
async function fetchSharedNote(id: string): Promise<SharedNoteDetail | null> {
  const res = await fetch(`/api/shared-notes/${id}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error("Failed to load note")
  return res.json()
}
```

with:

```tsx
// 404 here is an answer, not an outage: the note simply is not shared with
// you. So it returns `degraded: false` with null data, and only 401/503 —
// the real "we could not ask" cases — raise the flag.
async function fetchSharedNote(
  id: string
): Promise<{ data: SharedNoteDetail | null; degraded: boolean }> {
  const res = await fetch(`/api/shared-notes/${id}`)
  if (res.status === 404) return { data: null, degraded: false }
  if (res.status === 401 || res.status === 503) {
    return { data: null, degraded: true }
  }
  if (!res.ok) throw new Error("Failed to load note")
  return { data: (await res.json()) as SharedNoteDetail, degraded: false }
}
```

- [ ] **Step 4: Unwrap both hooks**

```tsx
export function useSharedNotes() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["shared-notes", user?.id],
    queryFn: fetchSharedNotes,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useSharedNote(id: string) {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["shared-note", user?.id, id],
    queryFn: () => fetchSharedNote(id),
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

Preserve each hook's existing options (`enabled`, `staleTime`) verbatim.

- [ ] **Step 5: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 6: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/hooks/use-shared-notes.ts
git commit -m "refactor(hooks): use-shared-notes onto the degraded envelope, 404 kept as an answer"
```

---

### Task 10: `use-forum.ts` — list plus detail

**Files:**
- Modify: `frontend/src/hooks/use-forum.ts:32-64`

**Interfaces:**
- Produces: `useForumPosts(subjectId?: string): { data: ForumPostSummary[] | undefined; degraded: boolean; ... }` and `useForumPost(id: string | null): { data: ForumPostDetail | null | undefined; degraded: boolean; ... }`

- [ ] **Step 1: Add the import**

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

- [ ] **Step 2: Replace both fetch functions**

`fetchPosts` builds its URL conditionally from `subjectId`. Keep that construction exactly as the file has it and pass the resulting URL into the envelope:

```tsx
async function fetchPosts(subjectId?: string) {
  const url = subjectId ? `/api/forum?subjectId=${subjectId}` : "/api/forum"
  return fetchDegradable<ForumPostSummary[]>(url, [])
}

async function fetchPost(id: string) {
  return fetchDegradable<ForumPostDetail | null>(`/api/forum/${id}`, null)
}
```

- [ ] **Step 3: Unwrap both hooks**

```tsx
export function useForumPosts(subjectId?: string) {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["forum-posts", user?.id, subjectId ?? null],
    queryFn: () => fetchPosts(subjectId),
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

and the same form for `useForumPost`, keeping its `enabled` option (it is gated on `id`) verbatim.

- [ ] **Step 4: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/hooks/use-forum.ts
git commit -m "refactor(hooks): use-forum onto the degraded envelope"
```

---

### Task 11: `use-study-groups.ts` — the 403 case

**Files:**
- Modify: `frontend/src/hooks/use-study-groups.ts:25-39, 112-131`

**Interfaces:**
- Produces: `useStudyGroups(): { data: StudyGroup[] | undefined; degraded: boolean; ... }` and `useGroupMessages(groupId: string | null): { data: GroupMessage[] | undefined; degraded: boolean; ... }`

**The deviation:** `fetchMessages` swallows **401 / 403 / 503** — not 404. The 403 is "you are not a member of this group", which is an answer. `fetchDegradable` does not swallow 403, so converting it blindly would turn a non-member view into a thrown error. Keep it hand-rolled, flagged the same way Task 9 does.

- [ ] **Step 1: Add the import**

```tsx
import { fetchDegradable } from "@/lib/degraded"
```

- [ ] **Step 2: Replace the groups fetch**

```tsx
async function fetchGroups() {
  return fetchDegradable<StudyGroup[]>("/api/study-groups", [])
}
```

- [ ] **Step 3: Extend the messages fetch by hand**

```tsx
// 403 is an answer — you are not a member of this group — so it does not
// raise the degraded flag. 401/503 do: those mean we could not ask.
async function fetchMessages(
  groupId: string
): Promise<{ data: GroupMessage[]; degraded: boolean }> {
  const res = await fetch(`/api/study-groups/${groupId}/messages`)
  if (res.status === 403) return { data: [], degraded: false }
  if (res.status === 401 || res.status === 503) {
    return { data: [], degraded: true }
  }
  if (!res.ok) throw new Error("Failed to load messages")
  return { data: (await res.json()) as GroupMessage[], degraded: false }
}
```

Take the URL verbatim from the function being replaced.

- [ ] **Step 4: Unwrap both hooks**

Apply the Edit C form to `useStudyGroups` and `useGroupMessages`, preserving `useGroupMessages`'s existing `enabled` and `refetchInterval` options exactly — the chat sheet polls, and dropping that option silently breaks live messages.

- [ ] **Step 5: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 6: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/hooks/use-study-groups.ts
git commit -m "refactor(hooks): use-study-groups onto the degraded envelope, 403 kept as an answer"
```

---

### Task 12: Full gate

**Files:**
- Modify: none (verification only, plus the note append)
- Modify: `docs/project-space/rebuild-cross-plan-notes.md` (append)

- [ ] **Step 1: Confirm no hand-rolled swallow survives in the eleven files**

Run:

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
grep -n "res.status === 401" frontend/src/hooks/use-expenses.ts frontend/src/hooks/use-forum.ts frontend/src/hooks/use-friends.ts frontend/src/hooks/use-library-items.ts frontend/src/hooks/use-internship-applications.ts frontend/src/hooks/use-resume.ts frontend/src/hooks/use-schedule.ts frontend/src/hooks/use-shared-notes.ts frontend/src/hooks/use-skills.ts frontend/src/hooks/use-certifications.ts frontend/src/hooks/use-study-groups.ts
```

Expected: exactly two hits — `use-shared-notes.ts` (Task 9's deliberate 401/503 branch) and `use-study-groups.ts` (Task 11's). Any other hit is an unconverted query function.

- [ ] **Step 2: Confirm every converted hook exposes the flag**

Run:

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
grep -c "degraded: query.data?.degraded ?? false" frontend/src/hooks/use-expenses.ts frontend/src/hooks/use-forum.ts frontend/src/hooks/use-friends.ts frontend/src/hooks/use-library-items.ts frontend/src/hooks/use-internship-applications.ts frontend/src/hooks/use-resume.ts frontend/src/hooks/use-schedule.ts frontend/src/hooks/use-shared-notes.ts frontend/src/hooks/use-skills.ts frontend/src/hooks/use-certifications.ts frontend/src/hooks/use-study-groups.ts
```

Expected counts: `use-resume.ts` 4 · `use-expenses.ts` 2 · `use-forum.ts` 2 · `use-shared-notes.ts` 2 · `use-study-groups.ts` 2 · every other file 1. Total 18 — one per query function, including the two that stay hand-rolled.

- [ ] **Step 3: Lint**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor && npm run lint`
Expected: exit 0. One pre-existing `react-hooks/exhaustive-deps` warning in `friends/page.tsx` is known and is not introduced by this plan.

- [ ] **Step 4: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 5: Build**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor && npm run build`
Expected: exit 0, all routes compiled.

- [ ] **Step 6: Append to the cross-plan notes**

Add a section to `docs/project-space/rebuild-cross-plan-notes.md`, above the most recent existing section, recording: which eleven hooks converted, the two deliberate deviations (shared-note 404, group-messages 403) and why each stayed hand-rolled, and that Plan 01 Task 3's sweep is now complete at 32 of 32 files.

- [ ] **Step 7: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add docs/project-space/rebuild-cross-plan-notes.md
git commit -m "docs(rebuild): degraded envelope complete across all 32 hook files"
```
