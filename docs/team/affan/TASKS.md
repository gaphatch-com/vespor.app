# Affan — My Tasks

**My personal task list** (frontend & backend UI). Full context: [`README.md`](./README.md). Live board: [`../../project-space/`](../../project-space/README.md) · your area: [`areas/frontend.md`](../../project-space/areas/frontend.md).

**Status:** ⬜ To do · 🔄 Doing · 👀 In review · ✅ Done · ⛔ Blocked
_Updated: 2026-07-04 · MVP 2026-07-06 · Beta 2026-08-01._

---

## ✅ Done (shipped)
- [x] Onboarding wizard — now **5 steps** (mode → **stream** → college → branch → year)
- [x] App shell — sidebar / topbar / responsive layout
- [x] Subjects UI — list, progress cards, create/edit dialog, color picker; **detail page** (Notes/Files/Attendance/Tasks tabs)
- [x] Dashboard UI — streak, mastery, Recharts activity chart, task widget
- [x] Notes editor (TipTap) · File upload UI + storage meter · Task tracker (board + calendar)
- [x] ⭐ Attendance UI + `AttendanceRing` + `BunkCalculator` (safe-to-bunk projection)
- [x] ⭐ AI study-tools hub + flashcards + quiz + explainer + mindmap UIs + free-usage banner
- [x] Pricing + landing + settings + waitlist pages
- [x] Mobile pass (responsive)
- [x] **Streams UI:** `stream-picker` (shared), settings Stream card, community stream filter + badge
- [x] Admin panel UI (Clerk-gated)

## 🔴 Now — before MVP (Jul 6)
- [ ] **Re-verify all screens** after the production Clerk key swap (sign-in/out, protected routes)
- [ ] Help with the full authenticated **E2E pass** on prod
- [ ] Audit loading / empty / error states across pages; confirm no hardcoded colors (design tokens only)

## 🔵 Before Beta (Aug 1)
- [ ] Medical-mode UI polish (copy, branch chips, examples) — streams infra already shipped
- [ ] Community polish (verify badge/flow) with Nisham
- [ ] Perf: help hit Lighthouse ≥ 85; cross-browser pass (Chrome/Safari/Firefox, mobile)

---

> Every screen: loading + empty + error states, mobile-friendly (375px), design tokens (no hardcoded hex). Log any bug you find in [`../../project-space/BUGS.md`](../../project-space/BUGS.md).
