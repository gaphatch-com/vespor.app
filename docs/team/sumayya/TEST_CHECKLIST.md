# Test Checklist — How to Test Scholr

**Use this to test the app like a real student.** Go through the flow, and for each step check: *did it do what it should?* If not → log it in the [`BUG_LOG.md`](./BUG_LOG.md).

> Test on **desktop AND phone** (Chrome). Try the "wrong" things too — empty inputs, double-clicks, going back — that's how you find bugs.

---

## How to run a test pass
1. Pick a section below.
2. Do each step in order.
3. Tick it if it works ✅; if not, log a bug with a screenshot.
4. Before a launch, do **every** section (a "full pass").

---

## 1. Sign-up & sign-in
- [ ] Sign up with email → receive/verify works
- [ ] Sign up with Google works
- [ ] Sign out, then sign back in works
- [ ] Wrong password shows a clear error (doesn't crash)

## 2. Onboarding
- [ ] After sign-up, onboarding starts automatically
- [ ] Choose mode → university → branch → year, each step works
- [ ] Can't continue with empty required fields
- [ ] Finishing onboarding lands on the dashboard

## 3. Dashboard
- [ ] Streak, mastery cards, activity chart, and task list all show
- [ ] Numbers look correct (not blank or "undefined")
- [ ] Works on phone (nothing cut off)

## 4. Subjects
- [ ] Create a subject (name, color) → it appears
- [ ] Edit a subject → changes save
- [ ] Delete a subject → it's removed (with a confirm)
- [ ] Open a subject → tabs (Notes / Files / Attendance / Tasks) all open

## 5. Notes
- [ ] Create a note → it auto-saves
- [ ] Edit, pin, and tag a note → all work
- [ ] Search finds the note
- [ ] Reopen later → the note is still there

## 6. Files
- [ ] Upload a PDF/image → it appears in the list
- [ ] The storage meter goes up
- [ ] Download/open the file works
- [ ] Very large file shows a clear limit message (not a crash)

## 7. Tasks
- [ ] Create a task with a due date and priority
- [ ] Mark it complete → it updates
- [ ] Overdue tasks are highlighted
- [ ] Tasks show on the dashboard

## 8. Attendance + Bunk Calculator ⭐
- [ ] Mark a class Present / Absent / Late → it saves
- [ ] The attendance % updates correctly
- [ ] Can't mark the same subject+date twice
- [ ] The ring chart color matches the % (green/amber/red)
- [ ] **Bunk calculator math is right** — check with pen & paper: e.g. 18 of 24 attended = 75%
- [ ] "What if I bunk N more?" shows the right projected %

## 9. AI flashcards ⭐
- [ ] Generate flashcards from a note → cards appear
- [ ] The flip animation works; prev/next works
- [ ] As a free user, the 4th AI use today is blocked with an upgrade message
- [ ] If the AI fails, there's a friendly error + retry (no crash)

## 10. AI quiz
- [ ] Generate a quiz → questions appear
- [ ] Answer through it → score and results show
- [ ] Review mode shows correct vs. your answers

## 11. Upgrade / billing
- [ ] Pricing page shows Free vs Pro
- [ ] "Upgrade" opens checkout
- [ ] After a test payment, the account becomes Pro
- [ ] Pro features unlock (unlimited AI)

## 12. Community library *(Beta)*
- [ ] Browse files; filter by university
- [ ] Download a file works
- [ ] Upload a file (Pro) works and shows the verified badge

## 13. Profile & settings
- [ ] Name/university/branch/year edit and save
- [ ] Plan status shows correctly
- [ ] Storage usage shows correctly
- [ ] Light/dark theme toggle works and sticks after refresh

## 14. WhatsApp bot *(Beta)*
- [ ] Link your number with the OTP
- [ ] "save note: ..." creates a note
- [ ] "ask: ..." returns an AI answer
- [ ] "bunk" returns your attendance

## 15. Mobile pass (do on a real phone)
- [ ] Every page fits the screen (nothing cut off or overlapping)
- [ ] Buttons are easy to tap
- [ ] Bottom navigation works

---

## Pre-release full pass (before MVP Jul 6 & Beta Aug 1)
- [ ] All sections above tested on **desktop**
- [ ] All sections tested on **phone**
- [ ] All 🔴 Blocker and 🟠 Major bugs fixed and re-tested
- [ ] Demo account looks good and works end-to-end

---

*Scholr · Test Checklist · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
