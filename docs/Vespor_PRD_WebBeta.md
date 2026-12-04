# PRD: Vespor web beta, 1 January 2027

Status: draft for founder review, 4 December 2026. For this release it narrows
[Vespor_PRD_BetaV1.md](./Vespor_PRD_BetaV1.md). Technical side:
[Vespor_TRD_WebBeta.md](./Vespor_TRD_WebBeta.md).

## Dates

| Release | Target |
| --- | --- |
| Web app beta | 1 January 2027 (fixed; scope is cut before the date moves) |
| Mobile app | 31 January 2027, started after the web launch |

## Problem

College students keep notes, deadlines, timetables and attendance in separate
places, and worry about whether they can miss the next class.

## Users

College students aged about 17-25, India first. Teachers and institutions are
not part of this release.

## Goal

An invited student can sign up, set up their account, and use Vespor every day
for classes, attendance, notes and tasks.

## Requirements

| ID | Feature | Accepted when | State in code on `main` (`a41f63e`, 4 Dec) |
| --- | --- | --- | --- |
| P1 | Sign up and sign in | Google and email work in production; an uninvited user is turned away; an existing account relinks without duplicate rows or lost data | Sign-in works. `/sign-up` redirects to `/waitlist` in production. Uninvited denial and relink are not verified on production |
| P2 | Onboarding | Full and quick setup save profile and subjects; full setup also saves term, attendance target and classes; running it again erases nothing | Merged (PR #252), not deployed. `/onboarding` is still closed in production |
| P3 | Today and timetable | Today's classes show from the timetable; classes can be added and edited | `/workspace`; to validate (VAS-59) |
| P4 | Subjects and notes | Create, edit, delete; notes save automatically; a student sees only their own | `/workspace`; to validate |
| P5 | Attendance and bunk calculator | Mark present, absent or cancelled; marks survive reload; unmarked is never counted as absent; the margin is stated in words | `/workspace`; to validate |
| P6 | Tasks | Create, set due date and priority, complete, delete | `/workspace`; to validate |
| P7 | Account | Preferences can be changed; a student can delete their account | Delete API exists (`DELETE /api/user/me`). No delete control found in the web workspace |
| P8 | Trust | Privacy and terms pages live; a feedback route exists | Pages exist and still mention AI and uploads. Feedback is an email link |
| P9 | Operations | Errors and product events are visible to the founder | PostHog and Sentry code is guarded; live keys not verified |

## Out of scope

File upload, AI study tools, payments, community and study groups, bots, marks
and GPA import, voice, OCR, past-paper (PYQ) tools, daily digest, and native
apps until after the web launch. Cut features are hidden, not deleted.

## Quality bar

- Usable from 320 px wide.
- No cross-account data access.
- Clear empty, loading and error states. A failed load never reads as "no data".

## Success measures

The original PRD names Weekly Active Subjects as the north star. Beta targets
are not set.

## Open questions

- Target numbers for the beta.
- Size of the invited cohort (VAS-62) and how they sign up.
- Scope of the 31 January mobile app.
