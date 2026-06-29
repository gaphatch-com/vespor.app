# Pull Request Template

**Copy this into the description of every PR.** It makes review fast and keeps quality high.

> Want it to appear automatically? Save this content as `.github/pull_request_template.md` in the repo root and GitHub will pre-fill every new PR. *(Check if one already exists there first — don't overwrite it without asking Nisham.)*

---

```markdown
## What & why
- What does this PR do? (1–3 lines)
- Which task/PRD item does it cover? (link or ID)

## How to test
1. …
2. …
(What should the reviewer click/check to confirm it works?)

## Screenshots / recording
(For any UI change — before/after or a short clip. Mobile too if relevant.)

## Checklist
- [ ] Matches the PRD / acceptance criteria
- [ ] `npm run lint` and `npm run build` pass
- [ ] No secrets committed; no hardcoded colors (used design tokens)
- [ ] Data is scoped to the right user (backend — no data leaks)
- [ ] Errors/loading/empty states handled (frontend)
- [ ] I self-reviewed my own diff
- [ ] PR is small (split if it grew too big)

## Notes for the reviewer
(Anything tricky, any decision you want a second opinion on, or "none".)
```

---

## Tips
- **Keep PRs small** — a focused PR gets reviewed in minutes; a giant one sits for days.
- **Fill "How to test"** every time — it's the part reviewers rely on most.
- **Draft PRs are welcome** — open one early to get feedback before it's "done".

---

*Scholr · PR Template · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
