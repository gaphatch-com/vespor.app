# Vespor iOS Native Rebuild — Design

2026-08-17 · Founder decision: mobile-first. iOS rebuilt from scratch in
`ios-native/` (old `mobile-native/` stays side-by-side, untouched). Android
mirrors this spec next; web/desktop after.

## Locked decisions

- SwiftUI + XcodeGen, iOS 17+, Clerk native SDK (dev `pk_test` instance, same
  as web), API base `https://vespor.app` — **reuse the live 66 Next.js routes**
- Ember v2 identity ported 1:1 from `frontend/src/app/globals.css` — real
  light + dark variants (old app was dark-locked). Fonts bundled as TTFs:
  Bricolage Grotesque / Hanken Grotesk / Instrument Serif / JetBrains Mono
- v1 scope: core loop + marks/GPA + AI study tools + community + digest
  screen + AI extras (transcription, PYQ, OCR). **No billing** (App Store IAP
  deferred), **no push** (APNs deferred — digest is in-app only)
- Transcription: Groq Whisper (`whisper-large-v3`); OCR: Groq LLaVA
  (`llava-v1.5-7b-4096-preview`). `GROQ_API_KEY` needed on Vercel
- Server limits mirrored in UI: FREE 5 subjects / 1 GB storage / community
  upload Pro-only / 3 AI generations per day / rate tiers with 429 retry-after

## What was built (all phases complete)

| Phase | Content |
|---|---|
| 0 | project.yml, Info.plist, Config, Theme (hsl-exact tokens), 6 TTFs, APIClient (bearer JWT, 30s memory cache, multipart), Models, RootView (splash→onboarding-gate→tabs), tab shell |
| 1 | 9-step onboarding wizard (draft persisted per clerkId), Today (verdict gauge, inline marking, tasks), Subjects + detail, Notes (debounced autosave), Files (meter, upload/download), Tasks, Bunk calculator (1:1 port of `lib/bunk-calculator.ts`) |
| 2 | Marks/GPA (server columns; `lib/marks.ts` ported to MarksCalculator.swift for optimistic recalcs), Flashcards, Quiz (answers revealed on completion), Explainer, AI usage badge |
| 3 | Community library (stream filter, search, Pro-gated upload hidden on FREE), Digest briefing (pull-to-refresh) |
| 4 | Backend: `lib/groq.ts` + 6 routes — `POST /api/ai/transcribe`, `GET/POST /api/pyq/papers`, `GET/DELETE /api/pyq/papers/[id]`, `POST /api/pyq/generate`, `GET/POST /api/ai/ocr`. iOS: Voice lecture (AVAudioRecorder), Pyq hub (upload/generate/detail), Screenshot OCR (PhotosPicker) |

## Correction to plan

The Plan agent claimed the `Lecture`/`LectureSegment`/`OcrCapture`/`PyqPaper`/
`PyqQuestion`/`DocumentEmbedding` tables were unmigrated. **Wrong** — all six
are in the `0_init` baseline migration (applied to prod since 2026-07-21), and
`0_init_rls` enumerates `pg_tables` dynamically, so RLS covers them. `migrate
diff` from the prod datasource confirms: **no migration, no RLS refresh
needed.** The only deployment step is pushing the frontend + `GROQ_API_KEY`
on Vercel.

## Not in v1

Billing (Apple IAP + App Store Server API backend), APNs push, admin, teacher/
institution modes, habits, timetable CRUD UI. All server routes exist where
relevant; iOS surfaces can add them later.

## Verification done

- `xcodebuild` clean (4 builds over the session; every phase compiled)
- Frontend: `tsc --noEmit` clean, `npm run lint` clean (new routes + groq.ts)
- App installed and launched on iPhone 17 Pro simulator
- End-to-end vs prod (dev Clerk sign-in → onboarding → screens) pending a
  real walkthrough with a signed-in device/simulator
