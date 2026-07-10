# Code Review Checklist

**How we review PRs before merging.** Nisham reviews most PRs, but anyone reviewing uses this list. Goal: catch problems early, keep `main` shippable, and help each other improve.

> Be kind: review the **code, not the person**. Explain *why*, and suggest the fix. A review is a conversation, not a verdict.

---

## For the reviewer — check before approving

**Correctness**
- [ ] Does it actually do what the task/PRD says?
- [ ] Did you follow the "How to test" steps and confirm it works?
- [ ] Edge cases handled (empty input, errors, double-clicks)?

**Security & data (very important)**
- [ ] **No data leaks** — every query is scoped to the current user (one student can't read another's data — RLS/IDOR).
- [ ] **No secrets** in the code or committed files.
- [ ] Webhooks/payments verify their signature.
- [ ] Nothing sensitive exposed to the client (no `NEXT_PUBLIC_` secrets).

**Quality**
- [ ] `main` stays green — build + lint pass.
- [ ] Follows conventions: no hardcoded colors (design tokens), Prettier style (no semicolons, double quotes).
- [ ] Reasonable names; no dead/commented-out code left behind.
- [ ] Loading / empty / error states for UI.
- [ ] AI routes enforce the rate limit (free = 3/day).

**Size & clarity**
- [ ] PR is small and focused (ask to split if not).
- [ ] The description + screenshots make it easy to understand.

---

## For the author — self-review before requesting review
- [ ] I read my own diff line by line.
- [ ] I removed debug logs / leftover test code.
- [ ] I ran `npm run lint` + `npm run build` — both pass.
- [ ] I filled the PR template (what / how to test / screenshots).
- [ ] It's small enough to review quickly.

---

## How to give good review comments
- ✅ "This query isn't filtered by `userId` — could leak another user's data. Add `where: { userId }`."
- ✅ "Small thing: this color should use `bg-primary` instead of `#3525cd`."
- ❌ "This is wrong." (no — say *what* and *why* and *how to fix*).

## Before any production deploy
Run the full **Adversarial Review**: `/code-review high` + `/security-review`. Focus: auth gaps, RLS/IDOR, webhook signatures, secret leaks, AI rate-limit bypass.

---

*Vespor · Code Review Checklist · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
