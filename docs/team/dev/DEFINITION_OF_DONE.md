# Definition of Done

**A task is not "done" until all of this is true.** Same bar for everyone — this is what keeps quality high and `main` shippable.

> "It works on my machine" is **not** done. Use this list before you move a card to Done.

---

## ✅ Every task
- [ ] Does what the **PRD / acceptance criteria** says.
- [ ] Works on **real data** (or agreed mock data) — actually tested, not just written.
- [ ] `npm run lint` + `npm run build` **pass** (build also type-checks).
- [ ] **No secrets** committed.
- [ ] Follows conventions (design tokens, Prettier style).
- [ ] **PR opened, reviewed, and merged** to `main`.
- [ ] Board card moved to **Done**.

## ➕ Frontend tasks also need
- [ ] **Responsive** — works on desktop **and** phone (375px).
- [ ] **Loading, empty, and error states** handled (no blank screens, no crashes).
- [ ] Uses **design tokens** — no hardcoded hex colors.

## ➕ Backend tasks also need
- [ ] Every query **scoped to the current user** — no data leaks (RLS/IDOR safe).
- [ ] Input **validated**; clear error responses (401/400/etc.).
- [ ] Response shape matches what frontend agreed on (in `src/types`).

## ➕ AI tasks also need
- [ ] **Rate limit** enforced (free = 3/day, Pro unlimited).
- [ ] **Errors handled** gracefully (AI can fail/timeout) — friendly message + retry.
- [ ] Cheapest capable model used (cost discipline).

## ➕ Anything user-facing also needs
- [ ] **Tested by Sumayya** (QA) — she's run it and logged/cleared any bugs.

---

## The one-line version
> Done = **meets the spec, tested, green build, reviewed & merged, on `main`** — and for UI, **mobile + states**; for backend, **no data leaks**.

---

*Vespor · Definition of Done · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
