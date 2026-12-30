# Backend proposal: what serves the apps once the website is gone

VAS-137 · 29 December 2026 · **Status: option A chosen and built in `backend/`, on free plans. Not deployed.**

## The short version

- The website and the server share one project. Deleting all of it leaves both apps with no data.
- The apps use 57 of its 127 API routes. Three more run in the background. The other 67 go with the website.
- **Recommendation: option A.** Delete every web page and the 67 unused routes, and keep the 60 that remain as a server-only project. The apps need no changes to how they talk to it.
- Cost now: **nothing**. Paid plans (Vercel Pro $20 + Supabase Pro $25 a month) are only needed once the app earns money or outgrows the free limits.

## What has to survive

| Area | Routes | iPhone | Android |
| --- | --- | --- | --- |
| Account, setup | `user/me`, `onboarding/complete`, `grade-scales`, `notification-prefs`, `push-tokens`, `universities` | all but `universities` | `user/me`, `onboarding/complete`, `grade-scales`, `universities` |
| Subjects, marks | `subjects`, `subjects/[id]`, `subject-results/[subjectId]`, `marks`, `assessments`, `assessments/[id]` | all | `subjects`, `marks` |
| Attendance | `attendance`, `attendance/[id]`, `/day`, `/summary`, `/unmarked`, `/settings` | all | `attendance`, `/day`, `/summary` |
| Planning | `class-slots`, `class-slots/[id]`, `holidays`, `holidays/[id]`, `schedule`, `schedule/[id]`, `schedule/generate`, `tasks`, `tasks/[id]`, `habits`, `habits/[id]`, `habits/[id]/log/[date]`, `study-sessions`, `widget/today`, `search`, `digest` | all but `digest` | `tasks`, `tasks/[id]`, `digest` |
| Study | `ai/explain`, `ai/flashcards/generate`, `ai/quiz/generate`, `ai/study-plan`, `ai/usage`, `flashcards`, `flashcards/[id]`, `flashcards/review`, `flashcards/[id]/review`, `quiz/[id]`, `quiz/[id]/submit`, `pyq/generate`, `pyq/papers`, `pyq/papers/[id]`, `community`, `community/[id]/download` | all | all but `ai/study-plan` and the two review routes |
| Notes, files | `notes`, `notes/[id]`, `files`, `files/[id]`, `files/[id]/download`, `ai/ocr`, `ai/transcribe` | none | all |
| Background | `cron/digest`, `cron/reminders`, `webhooks/clerk` | needed by both | needed by both |

If AI and file upload are cut (VAS-69, VAS-112), the Study and Notes rows shrink. Decide that first, so nobody moves code that is about to be deleted.

Also needed, although neither app calls them:

- **Privacy policy and terms pages.** Both stores ask for a public privacy policy link, and the iPhone app links to `vespor.app/privacy` and `/terms`. Keep two plain pages.
- **A public account deletion page.** Google Play asks for a web link where someone can request deletion, as well as deletion inside the app.

## Options

### A. Keep the server code, delete the website around it (recommended)

Remove the pages, components and unused routes. What is left is a Next.js project with only API routes, moved to `backend/`, still on Vercel at the same address.

- **For:** the code that serves the apps does not change, so its tests, sign-in and security checks still hold. Smallest amount of work, and it can be undone.
- **Against:** it still uses Next.js, though nothing visual. Request limits are counted separately on each server copy, as today.

### B. Move the routes to a small Node server (Hono or Express)

Fill in the empty `backend/` project and run it as one always-on server, for example on Render in Singapore.

- **For:** a plain server with no web framework. One running copy, so request limits and scheduled jobs are simpler. The server itself is cheaper.
- **Against:** all 60 routes, the sign-in layer and the tests have to be moved and checked again. Every route that misses its user check would expose one student's data to another. That work competes with the January iPhone features.

### C. Let the apps talk to Supabase directly

- **For:** almost no server.
- **Against:** not realistic by 31 March. Today the server decides who sees what; the database rules only block outsiders. Attendance, GPA and AI limits would also have to be rewritten.

| | A. Server-only project | B. Node server | C. Direct to Supabase |
| --- | --- | --- | --- |
| Changes in the apps | None | Server address only | Most of the data code |
| Risk to student data | Low | Medium | High |
| Server, per month | $20 Vercel Pro | from $7 Render | $0 |
| Database, per month | $25 Supabase Pro | $25 | $25 |
| **Total, per month** | **$45** | **about $32** | **$25** |

Prices are list prices from [Vercel](https://vercel.com/pricing), [Render](https://render.com/hosting/nodejs) and [Supabase](https://supabase.com/pricing), checked on 29 December 2026, without tax or extra usage.

## Running it free

There is no budget for now (29 December 2026), so this uses the free plans:

- **Supabase Free pauses a database after a week without use.** A daily job in `.github/workflows/cron.yml` reads one row to keep it awake. It cannot wake a database that is already paused: that is done in the Supabase dashboard (VAS-129).
- **Supabase Free has no downloadable backups.** `npm run db:backup` saves a copy to `~/Vespor-backups` on the Mac. Nothing runs it for you.
- **Vercel Hobby runs scheduled jobs once a day at most**, so GitHub Actions keeps calling the hourly digest and the reminders.
- **Vercel Hobby is meant for non-commercial use.** Check its terms before charging for Student Pro. Student Pro stays hidden in the app until payments work.

## How sign-in and privacy carry over (option A)

1. **Sign-in:** the apps keep sending their Clerk token and the server keeps checking it. No student signs in again.
2. **Per-user checks:** every kept route already looks up the signed-in student and filters by them. These filters are the real protection, so any moved file keeps them, and the existing security tests stay in CI.
3. **Safe retries:** the apps resend a change with the same key after a dropped connection. The table behind that stays.
4. **Account deletion:** `user/me` and the Clerk webhook both stay, so deleting an account still removes everything.
5. **Database:** no change and no migration. Tables only the website used can stay empty for now.

## Steps for option A

1. Done: the kept routes and what they need are in `backend/`, checked against the website copy in CI.
2. Done: the iPhone app runs on it locally, and another student's data is refused on 26 of 26 attempts.
3. Next, needs your go-ahead: a separate test address with a test database.
4. Then, needs your go-ahead: point `vespor.app` at it. The old project stays for an instant switch back.
5. 21 February (VAS-138): delete the website, after Android also runs on this server.
