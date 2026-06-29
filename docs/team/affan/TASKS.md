# Affan — My Tasks

**My personal task list** (frontend & backend UI). Mirrors the board; tick as you go. Full context: [`README.md`](./README.md).

**Status:** ⬜ To do · 🔄 Doing · 👀 In review · ✅ Done · ⛔ Blocked
**Tip:** build each screen against **mock data** first, then wire the real API. Don't wait on backend.

---

## 🟡 M1 — Onboarding + shell
- [ ] Finish onboarding wizard (mode→university→branch→year) → `/api/onboarding/complete`
- [ ] Polish sidebar / topbar / app layout (responsive)

## 🟢 M2 — Dashboard + subjects
- [ ] Agree subjects + dashboard API shapes with Ayham (write types in `src/types`)
- [ ] Subject library UI — list, progress cards, create/edit dialog, color picker, filter/sort
- [ ] Subject detail page — tabs: Notes / Files / Attendance / Tasks
- [ ] Dashboard UI — streak, mastery cards, Recharts activity chart, task widget

## 🟢 M3 — Notes + files + tasks
- [ ] Notes editor (TipTap) — rich text, auto-save, pin, tags, search
- [ ] File upload UI — drag-drop, file list, storage meter
- [ ] Task tracker UI — create/edit, due, priority, overdue highlights

## ⭐ M4 — Attendance + bunk calculator
- [ ] Attendance UI — mark present/absent/late, history list
- [ ] `AttendanceRing` component — SVG ring, color by threshold
- [ ] `BunkCalculator` UI — "can bunk X" / "attend X more", threshold slider, "what if" simulator

## ⭐ M5 — AI study tools UI
- [ ] Study-tools hub page (bento grid) + free-usage banner
- [ ] Flashcards — generator form → preview → flip study UI
- [ ] Quiz — setup → question flow → results (score ring) → review mode

## 💳 M6 / 🚀 M7
- [ ] Pricing page (with Nisham)
- [ ] Landing page (with Nisham)
- [ ] Mobile pass — every screen at 375px, bottom nav

---

> Every screen needs: loading + empty + error states, mobile-friendly, design tokens (no hardcoded colors).
