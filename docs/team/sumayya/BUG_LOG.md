# Bug Log — Template & Guide

**Your #1 tool.** Every time something doesn't work, it goes here. Recreate this as a **Google Sheet** (one row per bug).

> Golden rule: a developer should be able to **fix the bug just from your report** — without asking you anything. Always include a screenshot.

---

## The columns (make these the headers in your Google Sheet)

| Column | What to put |
|---|---|
| **ID** | BUG-001, BUG-002, … (just a number) |
| **Date** | When you found it |
| **What I did** | The exact steps you took |
| **What I expected** | What *should* have happened |
| **What actually happened** | What *did* happen (the problem) |
| **Where** | Page/screen + Desktop or Phone + browser (e.g. "Subjects page, phone, Chrome") |
| **Severity** | Blocker / Major / Minor (see below) |
| **Screenshot/Video** | Link to a screenshot or screen recording |
| **Assigned to** | Which dev should fix it (Affan / Ayham / Sarosh) |
| **Status** | New → In progress → Fixed → ✅ Re-tested (or ↩️ Reopened) |

---

## Severity guide (how bad is it?)

- **🔴 Blocker** — can't use the app or a whole feature is broken (e.g. can't sign up, page won't load). Tell the dev **immediately**, don't just log it.
- **🟠 Major** — an important thing is broken but there's a workaround (e.g. attendance saves but shows the wrong %).
- **🟡 Minor** — small/cosmetic (e.g. a button is the wrong color, a typo, slight misalignment).

---

## Examples (this is the quality to aim for)

| ID | Date | What I did | Expected | Actually happened | Where | Severity | Screenshot | Assigned | Status |
|---|---|---|---|---|---|---|---|---|---|
| BUG-001 | Jul 2 | Clicked "Add subject", typed "Maths", pressed Save | Subject appears in my list | Page froze, nothing saved | Subjects page · Desktop · Chrome | 🔴 Blocker | [link] | Ayham | New |
| BUG-002 | Jul 2 | Marked attendance "Absent" for today | Attendance % goes down | % didn't change | Attendance · Phone · Chrome | 🟠 Major | [link] | Ayham | New |
| BUG-003 | Jul 2 | Opened the dashboard | Title should read "Dashboard" | It says "Dashbord" (typo) | Dashboard · Desktop | 🟡 Minor | [link] | Affan | New |

---

## How to write a great bug report (the 3 questions)
Always answer these three, in order:
1. **What did you do?** (the steps)
2. **What did you expect?**
3. **What actually happened?**

Then add **where** (which screen, desktop/phone) and a **screenshot**. That's it.

## How to take a screenshot
- **Mac:** `Cmd + Shift + 4` then drag over the area.
- **Windows:** `Windows + Shift + S`.
- **Phone:** the usual screenshot buttons; for a video, use screen recording.
- Put the image in your **Scholr Ops → Bug Screenshots** Drive folder and paste the link in the sheet.

## Your bug workflow
1. Find a problem → **log it** with all columns filled + screenshot.
2. If it's a 🔴 Blocker → also **message the dev right away**.
3. Dev marks it **Fixed**.
4. You **re-test** → if it works, mark ✅ Re-tested; if not, ↩️ Reopen with a note.

---

*Scholr · Bug Log · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
