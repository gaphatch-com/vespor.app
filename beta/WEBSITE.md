# Public and student website requirements

Updated 2026-11-30. **Confirmed:** mobile-friendly student website first, desktop supported, public registration, no AI, native apps later after traction. The detailed page map below is recommended, pending scope approval.

## Verified current source readiness

Inspection is of repository source, not a fresh authenticated production walkthrough.

| Evidence | Observed fact | Beta consequence |
|---|---|---|
| [Next configuration](../frontend/next.config.mjs) | Former student routes including dashboard, subjects, attendance, notes, files, tasks, timetable, marks, focus, life and onboarding redirect to `/launching-soon` | Student website is **not launch-ready**; removing redirects alone will not restore missing pages |
| `frontend/src/app` page inventory | Public marketing/legal, sign-in, waitlist and admin pages remain; former student dashboard/onboarding pages are absent | API/native feature presence is not web feature completion |
| [Marketing configuration](../frontend/src/features/marketing/marketing.ts) | Default site mode is teaser; CTA configuration is oriented to waitlist/store links | Public registration and native-later copy need a future coordinated change |
| Same configuration / marketing components | Current source advertises a historical paid price and AI/native previews | Do not republish those claims as approved beta pricing/features |
| [Next configuration](../frontend/next.config.mjs) | `/sign-up` redirects to `/waitlist`; `/faq`, `/support`, `/contact` redirect home | Public registration and reachable support still require implementation/verification |
| [Middleware](../frontend/src/middleware.ts), [launch gate](../frontend/src/lib/auth/launch-gate.ts) | Auth gate/allowlist logic exists and can prevent general users from entering | Verify the public-beta policy across UI and API, without weakening per-user authorization |
| [Subscription model](../database/prisma/schema.prisma) | Generic plan/status/expiry fields exist | This does not prove a working 30-day no-card trial |

A read-only unauthenticated public HTTP check on 2026-11-30 also confirmed: [home](https://vespor.app/) returned 200; requesting [subjects](https://vespor.app/subjects) ended at `/launching-soon` (200); requesting [sign-up](https://vespor.app/sign-up) ended at `/waitlist` (200). A 200 at the destination is not a working subjects page or public registration. These checks used no account and did not test an authenticated journey or provider configuration.

No authenticated web beta or requested capacity has been verified by this documentation task. Consult [PROJECT_STATUS.md](../docs/PROJECT_STATUS.md) for the prior stabilization snapshot; it predates the new web-first direction.

## Recommended public website

- Clear explanation of the student problem and what this web beta actually does.
- Real, current feature previews; label unbuilt concepts clearly and exclude AI promises.
- Public beta registration and sign-in, with working routes rather than a waitlist-only funnel.
- Honest 30-day no-card trial explanation, transition to Free, and approved benefit/limit disclosures. Do not invent a future subscription price or imply automatic charging.
- FAQ, reachable support, feedback channel, privacy and terms. Refund wording only where applicable; payments are a recommended deferral, not an approved beta feature.
- Native iOS/Android described as **coming later**, without download CTAs implying current availability.
- Accessible headings, keyboard operation, focus states, readable typography, reduced-motion behavior and usable mobile navigation. No QR-only desktop handoff: desktop must support the student website.

## Recommended authenticated student website

Map the approved subset of [SCOPE.md](SCOPE.md) into Today; Subjects/Semesters; Timetable/Attendance; Tasks/Planner; Notes/Files; Marks; **Focus Mode**; **Life Track**; Settings/Help. This is an information architecture proposal, not approved navigation labels or a design/theme selection.

For every approved feature require loading, empty, partial failure, retry and permission states. Users must see whether a change is pending, durably saved or failed; an optimistic update alone must never be presented as a durable save. Define stale-write conflicts for two tabs/devices. Retry interrupted creates using stable operation identifiers and verify deduplication against persistent storage.

Mobile requirements include browser keyboard behavior, touch targets, safe areas, file pickers, orientation and narrow layouts. Desktop requirements include keyboard access, readable bounded layouts, complete task flows and multiple-tab behavior. Choose supported browser/OS versions and breakpoint matrix before acceptance. Detailed UI design remains founder-guided and undecided.

## Critical journeys to accept

1. New student registers publicly → verifies account → completes setup → sees their own data.
2. Returning student signs in during a burst → reaches usable Today content, with understandable provider failures and retries.
3. Student edits notes/tasks/attendance → sees a truthful saved state → refreshes or signs in on another device → confirms the accepted data persisted.
4. Student uploads a private file → monitors progress → retries an interruption safely → downloads it; another account is denied access.
5. Student starts/pauses/completes Focus Mode → history is accurate after backgrounding or reconnecting under the approved timer policy.
6. Student logs Life Track habits/expenses → sees correct dates/currency → edits/deletes without duplication or accidental exposure.
7. Trial expires → server and website apply Free consistently, using the approved over-limit policy without silent data deletion.
8. Student requests help or account deletion → receives accurate confirmation, with recovery/retry behavior and retention obligations explained.

## No-AI boundary

In a future implementation, enforce beta eligibility on server routes/jobs as well as UI. Hiding AI cards is insufficient while AI, OCR, transcription, PYQ generation, AI plans or bot commands remain callable. Legacy endpoints may need to remain for other clients; the compatibility and access policy is an open architecture decision, not permission to delete them now.

Acceptance evidence and failure scenarios: [CAPACITY_AND_TESTING.md](CAPACITY_AND_TESTING.md). Public opening and policy changes: [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md).
