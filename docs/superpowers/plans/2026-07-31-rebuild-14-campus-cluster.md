# Campus cluster rebuild — `/forum`, `/friends` — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split `/forum`'s six inline components out, give both Campus surfaces the four states, and link them from `/community` — the destination that claims to absorb them.

**Architecture:** `/forum` is 615 lines holding two tabs, six components and a `timeAgo` helper; they move to `components/forum/*` and the page becomes a header plus `Tabs`. `/friends` keeps its shape but gains the error branch, loses `cr-boot`/`tick-corners`, and has its standing lint warning fixed at the source. `/community` is a full page rather than a hub-of-sections, so it gains two compact `HubSection` cards above its library content.

**Tech Stack:** Next.js 14 App Router, TanStack Query v5, shadcn/ui (Tabs, Sheet), Tailwind 3.4, lucide-react, sonner.

## Global Constraints

- Prettier: **no semicolons**, double quotes, 2-space indent, `trailingComma: es5`.
- Bar: `npm run lint`, `npx tsc --noEmit`, `npm run build` clean from the repo root.
- **No API route, Zod schema, or Prisma model changes.**
- `cr-boot`, `tick-corners` banned. Semantic tokens only.
- Extractions are **verbatim moves** unless a step says otherwise. Do not "improve" logic in transit — a move plus a rewrite in one commit is unreviewable.
- Never `git add -A`.

## The defects this cluster fixes

1. **No error branch on either surface.** `/forum`'s Q&A tab renders "No questions yet" and its Groups tab "No groups yet" when a fetch fails — an outage reported as an empty campus. `/friends` renders "No friends yet" the same way. All three hooks have carried `degraded` since Plan 11 and nothing reads it.
2. **`PostSheet` and `GroupChatSheet` treat "loading" and "failed" as one state.** `isLoading || !post` renders a skeleton forever when the fetch errors — a spinner that never resolves, with no retry.
3. **A standing lint warning in `/friends`.** `react-hooks/exhaustive-deps` on line 29: `friends` is a logical expression recomputed every render, so the `useMemo` it feeds never actually memoizes. It has been the only warning in the repo's lint output all session.

## File Structure

| File | Change |
| --- | --- |
| `frontend/src/components/forum/time-ago.ts` | create — `timeAgo(iso)` |
| `frontend/src/components/forum/ask-question-form.tsx` | create — verbatim move |
| `frontend/src/components/forum/post-row.tsx` | create — verbatim move |
| `frontend/src/components/forum/post-sheet.tsx` | create — move + error branch |
| `frontend/src/components/forum/qa-tab.tsx` | create — move + state ladder |
| `frontend/src/components/forum/create-group-form.tsx` | create — verbatim move |
| `frontend/src/components/forum/group-chat-sheet.tsx` | create — move + error branch |
| `frontend/src/components/forum/group-row.tsx` | create — verbatim move |
| `frontend/src/components/forum/groups-tab.tsx` | create — move + state ladder |
| `frontend/src/app/(dashboard)/forum/page.tsx` | modify — header + Tabs only |
| `frontend/src/app/(dashboard)/friends/page.tsx` | modify — states, memo fix, classes |
| `frontend/src/components/campus/forum-section.tsx` | create — hub card |
| `frontend/src/components/campus/friends-section.tsx` | create — hub card |
| `frontend/src/app/(dashboard)/community/page.tsx` | modify — mount both cards |

---

### Task 1: Extract `timeAgo` and the three stateless Q&A pieces

**Files:**
- Create: `frontend/src/components/forum/time-ago.ts`, `ask-question-form.tsx`, `post-row.tsx`

**Interfaces:**
- Produces: `timeAgo(iso: string): string` · `AskQuestionForm()` · `PostRow({ post, onOpen }: { post: ForumPostSummary; onOpen: () => void })`

- [ ] **Step 1: `time-ago.ts`**

```ts
export function timeAgo(iso: string) {
  const ms = Date.now() - new Date(iso).getTime()
  const mins = Math.round(ms / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}
```

- [ ] **Step 2: Move `AskQuestionForm` and `PostRow` verbatim**

Each gets `"use client"`, its own imports, and `export function`. `PostRow` imports `timeAgo` from `@/components/forum/time-ago`. No behavior change.

- [ ] **Step 3: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/forum/
git commit -m "refactor(forum): extract timeAgo, ask form and post row"
```

---

### Task 2: `PostSheet` — a failed fetch stops looking like a slow one

**Files:**
- Create: `frontend/src/components/forum/post-sheet.tsx`

**Interfaces:**
- Consumes: `useForumPost(id)` (carries `isPending`/`isError`/`degraded`/`refetch` since Plan 11), `useCreateReply`, `useVotePost`, `useDeletePost`
- Produces: `PostSheet({ postId, onClose }: { postId: string | null; onClose: () => void })`

- [ ] **Step 1: Move the component, then replace its one loading branch**

Replace:

```tsx
        {isLoading || !post ? (
          <Skeleton className="h-40 w-full" />
        ) : (
```

with:

```tsx
        {isPending ? (
          <PageSkeleton rows={3} />
        ) : isError || degraded ? (
          // `isLoading || !post` rendered a skeleton forever when the fetch
          // failed: a spinner that never resolves and offers no way out.
          <ErrorCard onRetry={() => void refetch()} />
        ) : !post ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            This question was deleted.
          </p>
        ) : (
```

destructuring the hook as `const { data: post, isPending, isError, degraded, refetch } = useForumPost(postId)`.

- [ ] **Step 2: Drop `tick-corners` from the reply card**

```tsx
                  <div key={r.id} className="panel rounded-md p-3 text-sm">
```

- [ ] **Step 3: Typecheck and commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/forum/post-sheet.tsx
git commit -m "feat(forum): post sheet distinguishes a failed fetch from a slow one"
```

---

### Task 3: The two tabs get state ladders; the group pieces move

**Files:**
- Create: `frontend/src/components/forum/qa-tab.tsx`, `create-group-form.tsx`, `group-chat-sheet.tsx`, `group-row.tsx`, `groups-tab.tsx`

**Interfaces:**
- Produces: `QaTab()` · `GroupsTab()` · `CreateGroupForm()` · `GroupRow({ group }: { group: StudyGroup })` · `GroupChatSheet({ group, onClose }: { group: StudyGroup | null; onClose: () => void })`

- [ ] **Step 1: `QaTab` ladder**

```tsx
  const { data: posts, isPending, isError, degraded, refetch } = useForumPosts()
```

and inside the "Recent questions" panel:

```tsx
        {isPending ? (
          <PageSkeleton rows={2} />
        ) : isError || degraded ? (
          <ErrorCard onRetry={() => void refetch()} />
        ) : !posts?.length ? (
          ...existing EmptyState...
        ) : (
          ...existing list...
        )}
```

- [ ] **Step 2: `GroupsTab` ladder** — identical shape against `useStudyGroups()`.

- [ ] **Step 3: `GroupChatSheet`** — move verbatim except the message-list branch, which gains `isError || degraded → ErrorCard` between the skeleton and the "No messages yet" copy. Keep the `bottomRef` scroll effect and its `[messages?.length]` dependency exactly as they are: the chat polls every 4s and that effect is what keeps it pinned to the newest message.

- [ ] **Step 4: `CreateGroupForm`, `GroupRow`** — verbatim moves.

- [ ] **Step 5: Typecheck and commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/forum/
git commit -m "feat(forum): both tabs and the chat sheet render an error state"
```

---

### Task 4: `/forum` becomes a header and two tabs

**Files:**
- Modify: `frontend/src/app/(dashboard)/forum/page.tsx`

- [ ] **Step 1: Replace the file**

```tsx
"use client"

import { PageHeader } from "@/components/layout/page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { GroupsTab } from "@/components/forum/groups-tab"
import { QaTab } from "@/components/forum/qa-tab"

export default function ForumPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Forum & groups"
        subtitle="Ask questions, share answers, and chat inside a study group."
      />

      <Tabs defaultValue="qa">
        <TabsList>
          <TabsTrigger value="qa">Q&amp;A</TabsTrigger>
          <TabsTrigger value="groups">Study groups</TabsTrigger>
        </TabsList>
        <TabsContent value="qa" className="mt-4">
          <QaTab />
        </TabsContent>
        <TabsContent value="groups" className="mt-4">
          <GroupsTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
```

615 lines become ~33.

- [ ] **Step 2: Typecheck, lint, commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/app/\(dashboard\)/forum/page.tsx
git commit -m "refactor(forum): page is a header and two tabs, 615 lines to ~33"
```

---

### Task 5: `/friends` — error state, the memo fix, dead classes out

**Files:**
- Modify: `frontend/src/app/(dashboard)/friends/page.tsx`

- [ ] **Step 1: Fix the `useMemo` at its source**

Replace:

```tsx
  const friends = data?.friends ?? []
  const incoming = data?.incomingRequests ?? []
  const outgoing = data?.outgoingRequests ?? []

  const ranked = useMemo(() => {
    if (!me) return []
    const entrants: StreakEntrant[] = [
      { id: me.id, name: "You", streak: me.streak },
      ...friends.map((f) => ({ id: f.id, name: f.name, streak: f.streak })),
    ]
    return rankByStreak(entrants, me.id)
  }, [me, friends])
```

with:

```tsx
  const incoming = data?.incomingRequests ?? []
  const outgoing = data?.outgoingRequests ?? []

  // `data?.friends ?? []` built a new array every render, so the memo below
  // never actually memoized — the repo's one standing lint warning. Reading
  // `data` inside the callback fixes the dependency instead of silencing it.
  const ranked = useMemo(() => {
    if (!me) return []
    const friends = data?.friends ?? []
    const entrants: StreakEntrant[] = [
      { id: me.id, name: "You", streak: me.streak },
      ...friends.map((f) => ({ id: f.id, name: f.name, streak: f.streak })),
    ]
    return rankByStreak(entrants, me.id)
  }, [me, data])
```

- [ ] **Step 2: Add the ladder to the leaderboard**

Destructure `const { data, isPending, isError, degraded, refetch } = useFriends()` and replace the leaderboard's `isLoading ?` skeleton branch with the standard three-way: `PageSkeleton rows={2}` → `ErrorCard` on `isError || degraded` → existing content/empty split.

- [ ] **Step 3: Dead classes and numerals**

Wrapper drops `cr-boot`. The rival banner drops `tick-corners`. Streak counts and rank numbers get `tabular-nums` so a leaderboard does not jitter as figures change.

- [ ] **Step 4: Typecheck, lint (expect a clean run with zero warnings), commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/app/\(dashboard\)/friends/page.tsx
git commit -m "fix(friends): error state, real memoization, dead classes out"
```

---

### Task 6: `/community` links the two surfaces Campus absorbs

**Files:**
- Create: `frontend/src/components/campus/forum-section.tsx`, `friends-section.tsx`
- Modify: `frontend/src/app/(dashboard)/community/page.tsx`

`/community` is a full library page, not a hub-of-sections, so the two cards mount **above** its search-and-filter block: a student landing on Campus sees the three things Campus contains before scrolling into one of them.

- [ ] **Step 1: `forum-section.tsx`** — `HubSection` titled "Forum", `href="/forum"`, header count of open questions, body listing the three most recent question titles with their reply counts, empty state offering "Ask a question". Own hook, own four states.

- [ ] **Step 2: `friends-section.tsx`** — `HubSection` titled "Friend streaks", `href="/friends"`, header showing the student's own streak, body listing the top three by streak with `tabular-nums`, empty state explaining a friend is added by email. Own hook, own four states.

- [ ] **Step 3: Mount both in a `grid gap-4 md:grid-cols-2` directly after `/community`'s `PageHeader`.**

- [ ] **Step 4: Typecheck, lint, commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/campus/ frontend/src/app/\(dashboard\)/community/page.tsx
git commit -m "feat(campus): community links the forum and friend streaks"
```

---

### Task 7: Cluster gate

- [ ] **Step 1: Grep gates**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
grep -rn "cr-boot\|tick-corners" frontend/src/app/\(dashboard\)/forum frontend/src/app/\(dashboard\)/friends frontend/src/components/forum frontend/src/components/campus
```

Expected: no hits.

- [ ] **Step 2: Full bar** — `npm run lint` (expect **zero** warnings now), `npx tsc --noEmit`, `npm run build`.

- [ ] **Step 3: Browser verification** — signed in: both `/forum` tabs, the post sheet, the group chat sheet, and `/friends` render all four states; a forced failure produces `ErrorCard` rather than an empty campus; `/community` shows both cards and each navigates in one click.

- [ ] **Step 4: Append to the cross-plan notes, then commit.**
