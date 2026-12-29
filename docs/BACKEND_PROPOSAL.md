# Backend proposal: what serves the apps once the website is gone

VAS-137 · 29 December 2026 · **Status: waiting for your choice. Nothing here is built.**

## The short version

- The website and the server share one project. Deleting all of it leaves both apps with no data.
- The apps use 55 of its 127 API routes. Three more run in the background. The other 69 go with the website.
- **Recommendation: option A.** Delete every web page and the 69 unused routes, and keep the 58 that remain as a server-only project. The apps need no changes to how they talk to it.
- Expected cost at release: about **$45 a month** (Vercel Pro $20 + Supabase Pro $25), before AI usage and store fees.

## What has to survive

| Area | Routes | iPhone | Android |
| --- | --- | --- | --- |
| Account, setup | `user/me`, `onboarding/complete`, `grade-scales`, `notification-prefs`, `push-tokens`, `universities` | all but `universities` | `user/me`, `onboarding/complete`, `grade-scales`, `universities` |
| Subjects, marks | `subjects`, `subjects/[id]`, `subject-results/[subjectId]`, `marks`, `assessments`, `assessments/[id]` | all | `subjects`, `marks` |
| Attendance | `attendance`, `attendance/[id]`, `/day`, `/summary`, `/unmarked`, `/settings` | all | `attendance`, `/day`, `/summary` |
| Planning | `class-slots`, `class-slots/[id]`, `schedule`, `schedule/[id]`, `schedule/generate`, `tasks`, `tasks/[id]`, `habits`, `habits/[id]`, `habits/[id]/log/[date]`, `study-sessions`, `widget/today`, `search`, `digest` | all but `digest` | `tasks`, `tasks/[id]`, `digest` |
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
- **Against:** all 58 routes, the sign-in layer and the tests have to be moved and checked again. Every route that misses its user check would expose one student's data to another. That work competes with the January iPhone features.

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

## Can it run free until release?

Yes for testing, no for release.

- **Supabase Free pauses a project after a week without activity.** That matches what was reported in December (VAS-129). A paused database means neither app loads. Pro projects are not paused.
- **Vercel Hobby runs scheduled jobs at most once a day.** The digest is hourly and reminders run every 10 minutes, so GitHub Actions triggers them today. Vercel Pro can run them itself.
- Hobby is also meant for non-commercial use. Check Vercel's terms before charging for Student Pro.

## How sign-in and privacy carry over (option A)

1. **Sign-in:** the apps keep sending their Clerk token and the server keeps checking it. No student signs in again.
2. **Per-user checks:** every kept route already looks up the signed-in student and filters by them. These filters are the real protection, so any moved file keeps them, and the existing security tests stay in CI.
3. **Safe retries:** the apps resend a change with the same key after a dropped connection. The table behind that stays.
4. **Account deletion:** `user/me` and the Clerk webhook both stay, so deleting an account still removes everything.
5. **Database:** no change and no migration. Tables only the website used can stay empty for now.

## Steps for option A

1. Decide VAS-69 and VAS-112 (AI and files).
2. Copy the kept routes and what they need into `backend/`. Run the tests and both apps against it on this Mac.
3. Put it on a separate Vercel test address with a test database, and use the iPhone app against it.
4. Point `vespor.app` at it. The old project stays available for an instant switch back.
5. Delete the website code (VAS-138, planned for 21 February), after Android has also run on the new server.

Steps 3 and 4 touch Vercel and the live address, so each needs your go-ahead when we reach it.

## What I need from you

1. **A, B or C?** I recommend A. Moving to B later stays possible.
2. **Is about $45 a month from release acceptable?**
