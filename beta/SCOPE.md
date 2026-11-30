# Beta scope proposal

Updated 2026-11-30. **All feature inclusions below are recommendations, not founder-approved scope**, except the explicit requirements identified in [README.md](README.md). No AI, public registration, web-first delivery and the 30-day no-card trial are confirmed.

## Recommended student feature set

| Candidate feature | Proposed beta boundary | Existing source / readiness qualification |
|---|---|---|
| Sign-in, profile and guided setup | Public registration; verified account; academic setup; settings and account deletion | Auth/user/onboarding API source exists; student setup pages are retired |
| Today | Classes, deadlines and attendance actions with real loading/error/empty states | Supporting APIs/native screens exist; student web UI needs implementation |
| Subjects and semesters | Personal courses, term dates, credits and configurable academic rules | Subjects/semesters APIs exist; caps unresolved |
| Weekly timetable | Manual recurring class slots; day/time/room editing and exceptions | Class-slot APIs exist; import/extraction is not assumed |
| Attendance and bunk calculator | Present/absent/cancelled, unmarked catch-up, thresholds and explainable projections | Attendance API/calculator source exists; reconcile older PRD statuses before approval |
| Tasks and planner | Manual tasks, priorities, deadlines, completion and study blocks | Tasks/schedule APIs exist; conflict and save behavior need web acceptance |
| Rich-text notes and private files | Subject-linked notes, autosave, upload/download/delete with private authorization | Notes/files APIs exist; student web editor/file manager absent |
| Manual academic results | Marks, grade rules, credits, SGPA/CGPA; explain rounding and incomplete results | Marks/assessment/result helpers exist; grading policies need approval |
| **Focus Mode** | Focus timer plus study-session history | Study-session API exists; timer lifecycle and session rules are open |
| **Life Track** | Habits and basic manual expense tracking | Habits and expenses API/helpers exist; currencies, history and privacy need agreement |
| Heatmap and streaks | Derive activity from agreed qualifying actions | Qualifying actions, timezone and corrections are not defined |
| Help, feedback and support | Reachable help, safe feedback submission, support contact and acknowledgement | Public help page source exists but is redirected away today |

These are candidate functional outcomes, not a commitment to recreate every historical dashboard, endpoint or native screen. Expense tracking is a personal ledger; bank linking, investment advice and automatic imports are not implied. Focus Mode does not imply OS-wide notification blocking or restrictions on other apps.

## Recommended deferrals — not yet approved

- Community library, forums, chat/groups and friends.
- Career tools, shared notes, borrowed-book tracking and toolbox utilities.
- CSV marks import and dashboard customization.
- WhatsApp/Telegram bots and browser push.
- Live payments.

Whether email deadline reminders belong in this beta is open. Operational account/security/trial notices must be designed separately from optional digest/reminder features. AI generation, chat, flashcards, quizzes, OCR, transcription, AI planning and bot AI are excluded by the **confirmed no-AI decision**, not merely by the deferral recommendation. Manual marks and manual notes remain candidates.

## Scope reconciliation with existing authorities

| Existing reference | Difference for this planning round | Required next decision |
|---|---|---|
| [Beta V1 PRD §5–6, §9](../docs/Vespor_PRD_BetaV1.md) | Includes AI, community, payments/bots, historical tier prices and limits | Record no-AI/web-first as explicit founder changes; approve remaining feature reductions and revised entitlements |
| [Sprint 1](../docs/Vespor_Sprint1_PRD.md) | Historical sign-up/onboarding/dashboard journey | Re-specify public website provisioning and registration recovery |
| [Sprint 2](../docs/Vespor_Sprint2_PRD.md) | Subjects, notes, files and tasks still relevant | Revalidate web implementation and privacy, not historic completion checkmarks |
| [Sprint 3](../docs/Vespor_Sprint3_PRD.md) | Attendance/bunk stays proposed; AI must not ship | Agree attendance statuses and cancel/unmarked math |
| [Sprint 4](../docs/Vespor_Sprint4_PRD.md) | Community, billing and bots were central | Deferral requires approval; isolate their existing routes if excluded |
| [Sprint 5](../docs/Vespor_Sprint5_PRD.md) | Old dates, mobile delivery and broad readiness claims | Replace release acceptance with the January web evidence checklist |

Life Track, Focus Mode, timetable, planner and manual results need an approved addendum with boundaries and criteria where the original PRD is incomplete. Existing API/native code is reuse evidence only.

## Open scope choices

Approve the full candidate list or choose a smaller release; define each feature's Free/trial availability; decide offline editing versus explicit connection-required saves; decide file types/sizes and reminders; establish grades/timezones/streak rules. Define launch-critical versus later polish so the January target does not silently remove reliable saves or privacy protections.

Detailed website requirements: [WEBSITE.md](WEBSITE.md). Trial decisions: [TRIAL_AND_LIMITS.md](TRIAL_AND_LIMITS.md). Approval register: [DECISIONS.md](DECISIONS.md).
