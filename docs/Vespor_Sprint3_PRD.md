# Vespor — Sprint 3 PRD
**Attendance + AI Study Tools**
*Jul 10 – Jul 16, 2026 · SCHOLV1 · Days 15–21*

---

## Sprint Overview

| Field | Value |
|-------|-------|
| Sprint | 3 of 5 |
| Name | Attendance + AI Study Tools |
| Dates | July 10 – July 16, 2026 |
| Jira Epic | VESPORV1-3 |
| Stories | VESPORV1-19 to VESPORV1-24 + VESPORV1-39 |
| Story Points | 40 SP total |
| Goal | Attendance tracker with bunk calculator live, plus three working AI study tools (flashcards, quiz, concept explainer) powered by Claude API |

### Sprint Goal
By end of Day 21, a student must be able to: mark attendance for each subject, see a "safe to bunk?" calculation with forward projection, generate AI flashcards from their notes, take an AI-generated quiz, and use the concept explainer — all working against real Supabase data with real Claude API calls.

### Definition of Done
- [ ] Attendance marking saves to `attendance_records` table
- [ ] Bunk calculator shows correct "safe to bunk" count based on 75% threshold
- [ ] Flashcard generator calls Claude API and saves deck + cards to DB
- [ ] Quiz builder generates MCQs and saves session to DB
- [ ] Concept explainer returns streaming AI response
- [ ] Free tier AI usage capped at 3 uses/day per feature
- [ ] All AI routes handle errors gracefully (rate limits, API failures)
- [ ] No TypeScript errors

### Prerequisites from Sprint 2
- Subjects exist in DB (needed for attendance and AI tools)
- Notes exist in DB (needed for AI flashcard generation)
- App shell working

---

## Day 15 — Jul 10 · Attendance Tracker
**SCHOLV1-19 · 5 SP**

### Objective
Build the attendance marking UI — mark each class as present, absent, or late — with per-subject records stored in the DB and a weekly timetable view.

### Tasks

#### 15.1 Attendance Page
`src/app/(dashboard)/attendance/page.tsx`

Layout:
- Subject selector at top (tabs or dropdown — each subject is its own attendance tracker)
- Attendance summary card per subject (see D16 for ring chart)
- History list — all past records for selected subject
- "Mark attendance" button for today

#### 15.2 Attendance API Routes
- `GET /api/attendance?subjectId=xxx` — list records for a subject
- `POST /api/attendance` — create record `{ subjectId, date, status }` where status is `present | absent | late`
- `PUT /api/attendance/[id]` — correct a past record
- `DELETE /api/attendance/[id]` — remove a record

#### 15.3 Mark Attendance Dialog
shadcn Dialog:
- Date picker (defaults to today)
- Status selector: Present (green) / Absent (red) / Late (amber) — large tap-friendly buttons
- Optional note (e.g. "Medical leave")
- Submit → `POST /api/attendance`
- Prevent duplicate: if record already exists for that date+subject → show "Update" instead

#### 15.4 Attendance History List
Per subject:
- Calendar-style list grouped by month
- Each row: date, day name, status badge (color-coded), optional note
- Edit icon → opens update dialog
- Delete icon with confirmation

#### 15.5 Weekly Timetable View
- 7-column grid (Mon–Sun)
- Shows which subjects had class each day (future: integrate with timetable slots)
- For now: show attendance records grouped by day of week
- Color-coded by status: green=present, red=absent, amber=late

#### 15.6 Attendance Settings
Per subject attendance settings (`attendance_settings` table):
- Minimum threshold % (default 75%)
- Total classes per week (for projection)
- Editable in subject detail page settings tab

#### 15.7 Attendance Tab in Subject Detail
Wire the Attendance tab in `/subjects/[id]` to show:
- Attendance ring (placeholder until D16)
- History list filtered to that subject
- "Mark attendance" button

### Acceptance Criteria
- Marking attendance creates a row in `attendance_records` table
- Duplicate prevention works (can't mark same subject + date twice)
- History list shows all records sorted by date desc
- Status badges are color-coded correctly
- Attendance settings save to `attendance_settings` table

---

## Day 16 — Jul 11 · Bunk Calculator ⭐
**SCHOLV1-20 · 8 SP**

### Objective
Build the bunk calculator — the hero differentiator feature. Per-subject attendance ring chart, "safe to bunk?" counter, configurable threshold, and forward projection showing exactly how many classes can be missed.

### Tasks

#### 16.1 Attendance Ring Chart Component
`src/components/attendance/AttendanceRing.tsx`

SVG ring chart:
- Outer ring: colored arc showing current attendance %
- Center: large % number (Manrope bold, 32px)
- Below number: "X of Y classes attended"
- Color coding:
  - Green (`#005338`) if % ≥ threshold
  - Amber (`#9d4300`) if % is within 5% of threshold
  - Red (`#dc2626`) if % < threshold

#### 16.2 Bunk Calculator Logic
`src/lib/bunk-calculator.ts`:

```ts
interface BunkCalcResult {
  currentPercentage: number
  threshold: number
  totalClasses: number
  attended: number
  canBunk: number          // how many more can be skipped
  mustAttend: number       // how many must attend to recover
  projectedPercentage: (futureBunks: number) => number
}

export function calculateBunk(
  attended: number,
  total: number,
  threshold: number = 75
): BunkCalcResult {
  const current = (attended / total) * 100
  // To maintain threshold after bunking N more:
  // (attended) / (total + N) >= threshold/100
  // N <= (attended / (threshold/100)) - total
  const canBunk = Math.max(0, Math.floor(attended / (threshold / 100) - total))
  // To recover if below threshold:
  // (attended + M) / (total + M) >= threshold/100
  // M >= (threshold * total - 100 * attended) / (100 - threshold)
  const mustAttend = current < threshold
    ? Math.ceil((threshold * total - 100 * attended) / (100 - threshold))
    : 0
  return { currentPercentage: current, threshold, totalClasses: total,
           attended, canBunk, mustAttend,
           projectedPercentage: (n) => (attended / (total + n)) * 100 }
}
```

#### 16.3 Bunk Calculator UI Component
`src/components/attendance/BunkCalculator.tsx`:

Layout:
- Attendance ring chart (top center)
- Large callout box:
  - If can bunk: "✅ You can bunk **X more classes** and stay above 75%"
  - If at risk: "⚠️ Attend **X more classes** to get back above 75%"
  - If critical: "🚨 You're at X%. Attend all remaining classes."
- Threshold configurator: slider 60%–85% (default 75%), updates calculation live
- "What if I bunk N more?" simulator: input number → shows projected %
- "What if I attend all remaining?" button → shows projected %

#### 16.4 Subject-level Integration
Show `BunkCalculator` in:
- Attendance tab of subject detail page
- Attendance page (per selected subject)
- Dashboard quick summary card

#### 16.5 Attendance Summary API
`GET /api/attendance/summary?subjectId=xxx` — returns:
```json
{
  "attended": 18,
  "total": 24,
  "percentage": 75.0,
  "canBunk": 0,
  "mustAttend": 0
}
```

#### 16.6 Notification Threshold
If attendance drops below threshold → show persistent banner on dashboard:
"⚠️ Your [Subject] attendance is at 68% — below 75% threshold"

### Acceptance Criteria
- Attendance ring renders correctly for 0%, 50%, 75%, 100%
- "Can bunk" count is mathematically correct (verify manually with pen + paper)
- Threshold slider updates calculation live without API call
- "What if" simulator shows correct projected percentages
- Warning banner shows on dashboard if any subject below threshold

---

## Day 17 — Jul 12 · AI Flashcard Generator ⭐
**SCHOLV1-21 · 8 SP**

### Objective
Build the AI flashcard generator powered by Claude API — generate flashcard decks from notes or pasted text, deck management UI, spaced repetition flip interface.

### Tasks

#### 17.1 Flashcard Generator API
`POST /api/ai/flashcards/generate`

Request:
```json
{
  "subjectId": "uuid",
  "sourceText": "string",  // pasted text or selected notes content
  "deckTitle": "string",
  "cardCount": 10
}
```

Claude prompt:
```
You are an expert study assistant. Generate {cardCount} flashcards from the following text.
Return ONLY valid JSON in this exact format:
{
  "cards": [
    { "front": "Question or term", "back": "Answer or definition" }
  ]
}
Text: {sourceText}
```

Response handling:
1. Parse Claude JSON response
2. Create `flashcard_decks` row
3. Create `flashcards` rows (batch insert)
4. Increment `ai_usage_logs` for rate limiting
5. Return `{ deckId, cards }`

#### 17.2 Rate Limiting
`src/lib/ai-rate-limit.ts`:
- Free users: 3 flashcard generations per day
- Pro users: unlimited
- Check `ai_usage_logs` table: `COUNT(*) WHERE userId = ? AND feature = 'flashcard' AND createdAt > today`
- If limit hit → return 429 with `{ error: "Daily limit reached", upgradeRequired: true }`

#### 17.3 Flashcard Generator UI
`src/app/(dashboard)/study-tools/flashcards/page.tsx`

Step 1 — Source:
- Tab: "From notes" (select a note from dropdown) or "Paste text"
- Subject selector
- Card count slider: 5–20 cards
- Deck title input
- "Generate" button → shows loading spinner

Step 2 — Preview:
- Show generated cards in a scrollable list
- Each card: front on left, back on right, separated by divider
- "Regenerate" button (uses another AI credit)
- Edit any card inline before saving
- "Save deck" button → saves to DB

#### 17.4 Flashcard Deck Management
`src/app/(dashboard)/study-tools/flashcards/decks/page.tsx`:
- Grid of deck cards: title, card count, subject, created date
- Open deck → enters study mode
- Delete deck (with confirmation)

#### 17.5 Flashcard Flip UI
`src/components/flashcards/FlashcardStudy.tsx`:

Study mode:
- Single card takes full viewport (max 600px centered)
- Front shown by default
- Click/tap or spacebar → flip to back (CSS 3D flip animation)
- Navigation: Previous / Next arrows
- Progress: "Card 3 of 10"
- "Mark difficult" button → flags card for review
- Session complete screen: "Well done! Studied X cards"

#### 17.6 AI Tools Page Integration
Add "Flashcards" as the primary featured card on `/study-tools` page.

### Acceptance Criteria
- Flashcard generation calls Claude API and returns valid JSON
- Free tier limit enforced at 3 per day
- Deck saved to `flashcard_decks` + cards to `flashcards` tables
- Flip animation works on desktop and mobile
- Loading state shown during generation (typically 3–8 seconds)
- Error handled if Claude API fails (show retry option)

### Environment Variables Needed
```env
ANTHROPIC_API_KEY=sk-ant-...
```

---

## Day 18 — Jul 13 · AI Quiz Builder
**SCHOLV1-22 · 8 SP**

### Objective
Build the AI quiz builder — generate MCQ quizzes from subject materials, full quiz session flow with scoring, results screen, and review mode.

### Tasks

#### 18.1 Quiz Generator API
`POST /api/ai/quiz/generate`

Request:
```json
{
  "subjectId": "uuid",
  "sourceText": "string",
  "questionCount": 10,
  "difficulty": "easy | medium | hard"
}
```

Claude prompt:
```
Generate {count} multiple-choice questions from this text.
Difficulty: {difficulty}
Return ONLY valid JSON:
{
  "questions": [
    {
      "question": "string",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A",
      "explanation": "string"
    }
  ]
}
Text: {sourceText}
```

Response handling:
1. Parse Claude JSON
2. Create `quiz_sessions` row with `status: "pending"`
3. Create `quiz_questions` rows (batch insert)
4. Return `{ sessionId, questions (without correct answers) }`

#### 18.2 Quiz Session Flow

**Setup screen:**
- Source: from notes or paste text
- Question count: 5 / 10 / 15 / 20
- Difficulty: Easy / Medium / Hard
- Subject
- "Generate quiz" → loading state

**Quiz screen:**
- One question at a time
- Question text (large, readable)
- 4 option buttons (A B C D)
- Progress bar: "Question 3 of 10"
- Timer (optional, no time limit by default)
- Click option → highlights selection, shows Next button
- No going back to previous questions

**Results screen:**
- Score: "7 / 10 — 70%"
- Pass/fail indicator (pass = 60%+)
- Score ring chart (reuse attendance ring component)
- "Review answers" button
- "Try again" button (new quiz from same source)

**Review mode:**
- Shows all questions with: your answer, correct answer, explanation
- Color coding: green for correct, red for wrong

#### 18.3 Quiz Session Save
`POST /api/ai/quiz/[sessionId]/submit`

Receives: `{ answers: { questionId: string, answer: string }[] }`

Actions:
1. Compare each answer to `correct_answer` in DB
2. Update `quiz_questions.userAnswer` + `isCorrect` for each
3. Update `quiz_sessions.score`, `correctQ`, `status: "completed"`, `completedAt`
4. Return `{ score, correctCount, totalCount }`

#### 18.4 Quiz History
Show past quiz sessions in study-tools page:
- Subject, date, score, question count
- "Review" button → opens review mode for past session

### Acceptance Criteria
- Quiz generates via Claude API and saves to DB
- Session flow works: setup → quiz → results → review
- Answers saved correctly to `quiz_questions` table
- Score calculated correctly
- Free tier limit shared with flashcard count (3 AI uses/day total)

---

## Day 19 — Jul 14 · AI Concept Explainer
**SCHOLV1-23 · 5 SP**

### Objective
Build the Feynman-style AI concept explainer and bring together all three AI tools on the `/study-tools` hub page.

### Tasks

#### 19.1 Concept Explainer API
`POST /api/ai/explain`

Request:
```json
{
  "concept": "string",
  "mode": "simple | detailed | feynman",
  "subjectId": "uuid"
}
```

Claude prompts by mode:
- **simple** — "Explain [concept] in 3–4 sentences using plain language. No jargon."
- **detailed** — "Give a thorough explanation of [concept] including definition, how it works, examples, and common misconceptions."
- **feynman** — "Explain [concept] as if I'm 12 years old with no prior knowledge. Use an analogy from everyday life."

Response: streaming text (use Claude streaming API)

#### 19.2 Streaming Response UI
`src/app/(dashboard)/study-tools/explain/page.tsx`:
- Concept input (text field)
- Mode selector: Simple / Detailed / Feynman
- Subject context (optional — gives Claude context about the field)
- "Explain" button
- Streaming output renders word-by-word as Claude responds
- "Copy" button once complete
- "Save as note" button → creates a new note in selected subject with the explanation

#### 19.3 Streaming Implementation
Use `ReadableStream` in the API route to pipe Claude's streaming response to the client:
```ts
import Anthropic from '@anthropic-ai/sdk'
const stream = anthropic.messages.stream({ ... })
return new Response(stream.toReadableStream())
```

Client uses `EventSource` or `fetch` with `ReadableStream` to consume.

#### 19.4 Study Tools Hub Page
`src/app/(dashboard)/study-tools/page.tsx` — brings together all AI tools:

Layout (bento grid):
- **Hero card** (full width): AI Flashcard Generator — "Turn your notes into flashcards in seconds" — primary CTA
- **Medium card**: Quiz Builder — "Test yourself with AI-generated MCQs"
- **Medium card**: Concept Explainer — "Understand anything in plain English"
- **Small stat card**: "X flashcard decks created"
- **Small stat card**: "X quizzes taken"
- **Small stat card**: "X AI uses today / 3 free"

#### 19.5 Free Tier Usage Banner
If user is on free plan and has used 2/3 daily AI credits:
"⚠️ 2 of 3 free AI uses today. Upgrade to Student Pro for unlimited."

If 3/3 used:
"You've used all 3 free AI uses for today. Come back tomorrow or upgrade to Student Pro."

### Acceptance Criteria
- Concept explainer streams response word-by-word
- All three modes produce appropriately styled responses
- Study tools hub page renders all tool cards correctly
- Daily usage counter shows correct count
- "Save as note" creates a note in DB

---

## Days 20–21 — Jul 15–16 · AI Polish + Rate Limiting
**SCHOLV1-24 · 3 SP + SCHOLV1-39 · 3 SP**

### Objective
Polish all three AI features — add proper streaming, rate limit enforcement, error handling, loading states, and pro unlock prompts. Run Sprint 3 E2E test.

### Tasks

#### 20.1 Rate Limit Middleware
`src/lib/ai-rate-limit.ts` — centralized rate limit checker:
- Feature: `flashcard | quiz | explainer`
- Free: 3 total AI uses per day (across all features)
- Pro: unlimited
- Logic: query `ai_usage_logs` for today's count

Apply to all three AI API routes.

#### 20.2 Pro Unlock Prompt Component
`src/components/ai/ProUpgradePrompt.tsx`:
- Shown when free limit hit
- "Upgrade to Student Pro" → `/pricing`
- Shows: "₹99/month · Unlimited AI · WhatsApp bot · 10GB storage"
- Dismiss button

#### 20.3 Streaming Error Handling
If Claude API call fails mid-stream:
- Show: "Something went wrong. Please try again."
- Retry button
- Log error to Sentry

#### 20.4 Loading States
- Flashcard generation: skeleton cards while waiting
- Quiz generation: "Building your quiz..." progress message
- Explainer: "Thinking..." before stream starts

#### 20.5 Input Validation
- Minimum text length for generation: 100 characters
- Maximum text length: 8000 characters (fit in Claude context)
- Show character count + min/max guidance

#### 20.6 E2E Sprint 3 Test
Manual test sequence:
1. Mark attendance for 2 subjects over 3 days
2. Verify bunk calculator shows correct numbers
3. Generate a flashcard deck from a note (use real note from Sprint 2)
4. Study the flashcard deck
5. Generate a quiz from the same note
6. Complete the quiz and view results
7. Use the concept explainer
8. Verify `ai_usage_logs` has 3 entries for today
9. Try a 4th AI use → see limit message

#### 20.7 Jira Sprint 3 Close
Move all Sprint 3 stories to Done in SCHOLV1 board.

### Acceptance Criteria
- Rate limit blocks free users after 3 AI uses per day
- Pro users can use AI tools unlimited times
- All three AI features handle Claude API errors gracefully
- Loading states render correctly
- Input validation prevents very short or very long inputs
- E2E test passes completely

---

## Sprint 3 — New Environment Variables

```env
ANTHROPIC_API_KEY=sk-ant-...
```

## Sprint 3 — Files Created

```
src/
├── app/
│   ├── (dashboard)/
│   │   ├── attendance/page.tsx
│   │   └── study-tools/
│   │       ├── page.tsx                  # hub page
│   │       ├── flashcards/
│   │       │   ├── page.tsx              # generator
│   │       │   └── decks/page.tsx        # deck list
│   │       ├── quiz/
│   │       │   ├── page.tsx              # generator + session
│   │       │   └── [sessionId]/page.tsx  # review
│   │       └── explain/page.tsx          # explainer
│   └── api/
│       ├── attendance/
│       │   ├── route.ts                  # GET list, POST create
│       │   ├── [id]/route.ts             # PUT, DELETE
│       │   └── summary/route.ts          # GET summary per subject
│       └── ai/
│           ├── flashcards/
│           │   ├── generate/route.ts
│           │   └── [deckId]/route.ts
│           ├── quiz/
│           │   ├── generate/route.ts
│           │   └── [sessionId]/
│           │       ├── route.ts
│           │       └── submit/route.ts
│           └── explain/route.ts
├── components/
│   ├── attendance/
│   │   ├── AttendanceRing.tsx
│   │   ├── BunkCalculator.tsx
│   │   └── AttendanceHistory.tsx
│   ├── flashcards/
│   │   ├── FlashcardStudy.tsx
│   │   └── DeckCard.tsx
│   ├── quiz/
│   │   ├── QuizSession.tsx
│   │   └── QuizResults.tsx
│   └── ai/
│       └── ProUpgradePrompt.tsx
└── lib/
    ├── bunk-calculator.ts
    └── ai-rate-limit.ts
```

---

*Vespor · Sprint 3 PRD · Beta V1 · July 2026 · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
