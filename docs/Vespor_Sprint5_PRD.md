# Vespor — Sprint 5 PRD
**Polish + Landing Page + Submit**
*Jul 24 – Aug 1, 2026 · SCHOLV1 · Days 29–35*

---

## Sprint Overview

| Field | Value |
|-------|-------|
| Sprint | 5 of 5 |
| Name | Polish + Landing Page + Submit |
| Dates | July 24 – August 1, 2026 |
| Jira Epic | VESPORV1-5 |
| Stories | VESPORV1-32 to VESPORV1-38 |
| Story Points | 34 SP total |
| Goal | Investor-quality landing page, full mobile pass, Sentry + PostHog live, transactional emails sending, rich demo account seeded, production deployed — Vespor Beta V1 released on August 1 |

### Sprint Goal
By August 1, Vespor must be live at a production URL with: a landing page investors can share, a demo account with rich pre-seeded data, all flows working on mobile, monitoring live, and emails sending. Every feature from Sprints 1–4 must work without errors.

### Definition of Done
- [ ] Landing page live at root domain (`/`)
- [ ] Lighthouse score ≥ 85 on landing page and dashboard
- [ ] All pages pass mobile viewport test at 375px
- [ ] Sentry capturing errors in production
- [ ] PostHog tracking key events
- [ ] Welcome email sends on new signup
- [ ] Demo account seeded with rich data (5 subjects, notes, attendance, flashcards)
- [ ] Final QA pass — every user flow works end-to-end
- [ ] Custom domain configured on Vercel
- [ ] Zero TypeScript errors
- [ ] 🚀 Released August 1

---

## Day 29 — Jul 24 · Landing Page
**SCHOLV1-32 · 8 SP**

### Objective
Build an investor-quality landing page — hero section, features grid, differentiators, pricing, testimonials (seeded), and waitlist CTA. SSR for SEO.

### Tasks

#### 29.1 Landing Page Route
`src/app/page.tsx` — update root page:
- If signed in → redirect to `/dashboard`
- If signed out → render landing page (SSR)

`src/app/(marketing)/page.tsx` — or keep in root `app/page.tsx` with conditional rendering.

#### 29.2 Section: Hero
Full-height section:
- Eyebrow: "Trusted by students at IIT, VTU, Anna University, and 17 more"
- Headline: **"Your academic second brain."** (Manrope 56px, bold)
- Subheadline: "Notes, attendance, AI study tools, and a WhatsApp bot — all in one place. Built for Indian college students."
- CTA buttons:
  - Primary: "Start for free →" → `/sign-up`
  - Secondary: "See how it works ↓" → scrolls to features
- Product screenshot/mockup (use a screenshot of the dashboard — placeholder image for now)

#### 29.3 Section: Social Proof Bar
Logo strip of universities: IIT Bombay, IIT Delhi, VTU, Anna University, Mumbai University, DU
"Used by students at India's top colleges"

#### 29.4 Section: Features Grid
3-column grid of 6 feature cards:
1. **Subject Library** — "All your notes, files, and links organized by subject"
2. **Attendance + Bunk Calc** — "Track attendance and know exactly how many you can skip"
3. **AI Flashcards** — "Generate flashcard decks from your notes in seconds"
4. **AI Quiz** — "Test yourself with AI-generated MCQs"
5. **Community Library** — "Access verified notes from your college batch"
6. **WhatsApp Bot** — "Save notes and ask AI — right from WhatsApp"

Each card: icon (Lucide), title, 1-line description, tag (FREE or PRO badge).

#### 29.5 Section: Differentiators
2-column layout highlighting the 4 unique features:
- WhatsApp Bot: "No other study platform has this. Text your notes directly to Vespor."
- Bunk Calculator: "The feature every Indian student wanted but nobody built."
- PYQ Intelligence: "Upload past papers — know exactly what to study."
- Screenshot OCR: "Snap your notes, we make them searchable."

#### 29.6 Section: Pricing
2 cards — Free vs Student Pro:
- Same as `/pricing` page, simplified
- "Get started free" + "Upgrade to Pro" CTAs

#### 29.7 Section: Testimonials (Seeded)
3 testimonial cards with student names, colleges, and quotes. Use realistic fictional students.

Example:
> "The bunk calculator alone is worth it. I finally know exactly which classes I can skip without getting detained."
> — Rahul M., 3rd year, VTU Bangalore

#### 29.8 Section: CTA Footer
- Headline: "Your academic second brain. Start today."
- Email waitlist input (stores to a simple `waitlist` table in Supabase)
- CTA: "Join the waitlist →"
- Sign up link: "Already have an account? Sign in"

#### 29.9 Navigation Bar
- Vespor logo (left)
- Nav links: Features · Pricing · Community (center)
- "Sign in" + "Get started" (right)
- Sticky on scroll with blur backdrop
- Mobile: hamburger menu

#### 29.10 SEO Meta Tags
In `src/app/layout.tsx`:
```ts
export const metadata = {
  title: 'Vespor — Your Academic Second Brain',
  description: 'Notes, attendance tracking, AI flashcards, and a WhatsApp bot — all in one platform. Built for Indian college students.',
  openGraph: {
    title: 'Vespor — Your Academic Second Brain',
    description: '...',
    images: [{ url: '/og-image.png' }],
  },
  twitter: { card: 'summary_large_image' },
}
```

### Acceptance Criteria
- Landing page renders correctly at `localhost:3000` when signed out
- All 6 sections render without overflow issues
- CTA "Start for free" → `/sign-up`
- Waitlist email form submits and shows success message
- Page is SSR (view source shows content, not just a `<div id="root">`)
- Mobile renders correctly at 375px

---

## Day 30 — Jul 25 · Mobile + Responsiveness
**SCHOLV1-33 · 5 SP**

### Objective
Full mobile responsiveness pass on all pages — bottom navigation for mobile, touch gesture improvements, viewport testing.

### Tasks

#### 30.1 Mobile Bottom Navigation
`src/components/layout/MobileNav.tsx` — shows at < 768px, hidden on desktop:
```tsx
// Fixed bottom bar with 5 icons
const navItems = [
  { icon: Home, label: 'Home', href: '/dashboard' },
  { icon: BookOpen, label: 'Subjects', href: '/subjects' },
  { icon: Calendar, label: 'Attendance', href: '/attendance' },
  { icon: Brain, label: 'AI Tools', href: '/study-tools' },
  { icon: Users, label: 'Community', href: '/community' },
]
```

Style: white background, 1px top border, 64px height, icons centered with label below.

#### 30.2 Sidebar Mobile Behavior
- Desktop (≥ 1024px): sidebar always visible (260px)
- Tablet (768–1023px): sidebar collapsible, hamburger in topbar
- Mobile (< 768px): sidebar hidden, bottom nav shown instead

#### 30.3 Page-by-Page Mobile Fixes

**Dashboard:** stat cards → 2x2 grid, chart full width, scrollable
**Subject library:** cards → 1 column, "Add subject" FAB bottom-right
**Subject detail:** tabs → scroll horizontally, content full width
**Attendance:** ring chart smaller, bunk calculator stacks vertically
**Study tools:** hub cards → single column
**Flashcard study:** card takes 90vw width, flip on tap
**Quiz:** options full width, large tap targets (min 48px height)
**Community:** file grid → 1 column on mobile
**Profile:** sections stack vertically, no side-by-side layout

#### 30.4 Touch Targets
All interactive elements must be ≥ 44px × 44px (Apple HIG + Google Material minimum).
Audit and fix:
- Checkbox in task list (increase to 24px)
- Tag chips in notes (increase padding)
- Calendar days in date picker

#### 30.5 Viewport Meta
Verify `<meta name="viewport" content="width=device-width, initial-scale=1">` in root layout.

#### 30.6 Test Devices
Test at these breakpoints in Chrome DevTools:
- iPhone SE (375px)
- iPhone 14 (390px)
- Pixel 7 (412px)
- iPad Mini (768px)
- iPad Pro (1024px)
- Desktop (1280px)

### Acceptance Criteria
- Mobile bottom nav shows on all dashboard pages at < 768px
- Sidebar hides correctly on mobile
- All pages render correctly at 375px without horizontal scroll
- All tap targets ≥ 44px
- Flashcard flip works on touch

---

## Day 31 — Jul 26 · Performance + Monitoring
**SCHOLV1-34 · 5 SP**

### Objective
Set up Sentry error tracking, PostHog product analytics, loading skeletons on all data-dependent pages, error boundaries, and achieve Lighthouse score ≥ 85.

### Tasks

#### 31.1 Install Sentry
```bash
npm install @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```

Configure `sentry.client.config.ts` + `sentry.server.config.ts`:
- DSN from Sentry dashboard
- `tracesSampleRate: 1.0` (100% for Beta V1 — lower in production scale)
- Source maps: `hideSourceMaps: false` (turn on for readable stack traces)

#### 31.2 Sentry Error Boundaries
`src/components/ErrorBoundary.tsx`:
```tsx
import * as Sentry from '@sentry/nextjs'
export default Sentry.withErrorBoundary(({ children }) => children, {
  fallback: <div>Something went wrong. <button onClick={() => window.location.reload()}>Reload</button></div>
})
```

Wrap: dashboard pages, AI tool pages, community page.

#### 31.3 Install PostHog
```bash
npm install posthog-js posthog-node
```

`src/lib/posthog.ts` — PostHog client with project API key.

Provider: `src/components/layout/PostHogProvider.tsx` — wrap app with `<PHProvider>`.

#### 31.4 PostHog Events
Track key events in the codebase:

| Event | Where triggered |
|-------|-----------------|
| `subject_created` | After POST /api/subjects |
| `note_saved` | After auto-save (debounced) |
| `file_uploaded` | After successful Storage upload |
| `attendance_marked` | After POST /api/attendance |
| `flashcards_generated` | After AI generation success |
| `quiz_completed` | After quiz submit |
| `whatsapp_linked` | After OTP verified |
| `subscription_upgraded` | After Stripe/Razorpay webhook |
| `page_viewed` | PostHog autocapture (enabled by default) |

```ts
import posthog from 'posthog-js'
posthog.capture('subject_created', { subjectId, userId, plan: user.subscription.plan })
```

#### 31.5 Loading Skeletons Audit
Verify all these pages have skeletons:
- Dashboard stats row ✅ (Sprint 2)
- Subject grid ✅ (Sprint 2)
- Attendance ring (add skeleton ring SVG)
- Flashcard deck list (add card skeletons)
- Community file grid (add file card skeletons)
- Profile page sections (add section skeletons)

#### 31.6 Lighthouse Audit
```bash
npx lighthouse https://your-vercel-url.vercel.app --view
```

Target scores:
- Performance: ≥ 85
- Accessibility: ≥ 90
- Best Practices: ≥ 90
- SEO: ≥ 90

Common fixes:
- Add `width` + `height` to all `<Image>` tags
- Add `alt` text to all images
- Reduce unused JavaScript (check with bundle analyzer)
- Add proper ARIA labels to icon-only buttons

#### 31.7 Image Optimization
Use Next.js `<Image>` component everywhere (not `<img>`).
Add og-image.png (1200×630) for social sharing.

### Acceptance Criteria
- Sentry DSN configured, test error appears in Sentry dashboard
- PostHog project has events flowing in from the app
- All major pages have loading skeletons
- Lighthouse ≥ 85 on landing page
- Lighthouse ≥ 80 on dashboard (more JS, slightly lower expected)
- Zero `<img>` tags without `width`/`height`

### Environment Variables Needed
```env
NEXT_PUBLIC_SENTRY_DSN=https://...@sentry.io/...
SENTRY_AUTH_TOKEN=...
NEXT_PUBLIC_POSTHOG_KEY=phc_...
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com
```

---

## Day 32 — Jul 27 · Transactional Emails (Resend)
**SCHOLV1-35 · 5 SP**

### Objective
Set up Resend for transactional emails — welcome email on signup, task reminder digest, pro upgrade confirmation, and attendance alert.

### Tasks

#### 32.1 Install Resend
```bash
npm install resend
```

#### 32.2 Resend Setup
- Create Resend account at resend.com
- Add and verify domain (use `mail.vespor.app` or similar subdomain)
- Get API key

#### 32.3 Email Templates
`src/emails/` — React Email components:

**Welcome Email** (`welcome.tsx`):
- Subject: "Welcome to Vespor 👋"
- Content: greeting, 3 steps to get started (add a subject, upload a file, try AI flashcards), CTA "Go to dashboard"
- Footer: Vespor branding in `#3525cd`

**Pro Upgrade Confirmation** (`pro-upgrade.tsx`):
- Subject: "You're now on Student Pro 🎉"
- Content: list of unlocked features, billing info, "Explore Pro features" CTA

**Task Reminder Digest** (`task-reminder.tsx`):
- Subject: "You have X tasks due this week 📋"
- Content: table of upcoming tasks (name, subject, due date), "View all tasks" CTA
- Sent: every Monday 8 AM via Vercel Cron

**Attendance Alert** (`attendance-alert.tsx`):
- Subject: "⚠️ [Subject] attendance is below 75%"
- Content: current %, subjects affected, how many classes to attend, link to attendance page

#### 32.4 Email Send Functions
`src/lib/email.ts`:
```ts
import { Resend } from 'resend'
const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendWelcomeEmail(to: string, name: string) {
  await resend.emails.send({
    from: 'Vespor <hello@vespor.app>',
    to,
    subject: 'Welcome to Vespor 👋',
    react: WelcomeEmail({ name }),
  })
}
```

#### 32.5 Trigger Points

| Email | Trigger |
|-------|---------|
| Welcome | Clerk webhook `user.created` |
| Pro upgrade | Stripe/Razorpay webhook on `subscription.activated` |
| Task digest | Vercel Cron `0 8 * * 1` (Monday 8 AM) |
| Attendance alert | Vercel Cron `0 9 * * *` (daily 9 AM, if below threshold) |

#### 32.6 Cron Routes
`src/app/api/cron/weekly-digest/route.ts` — sends task digest to all users with tasks due in next 7 days.

`src/app/api/cron/attendance-alert/route.ts` — finds users where any subject attendance is below threshold, sends alert.

Update `vercel.json`:
```json
{
  "crons": [
    { "path": "/api/cron/send-reminders", "schedule": "0 8 * * *" },
    { "path": "/api/cron/weekly-digest", "schedule": "0 8 * * 1" },
    { "path": "/api/cron/attendance-alert", "schedule": "0 9 * * *" }
  ]
}
```

### Acceptance Criteria
- Welcome email sends within 30 seconds of new user signup
- Pro upgrade email sends within 60 seconds of payment webhook
- Email renders correctly in Gmail and Apple Mail
- Resend dashboard shows sent emails
- Cron routes are registered in vercel.json

### Environment Variables Needed
```env
RESEND_API_KEY=re_...
EMAIL_FROM=hello@vespor.app
```

---

## Day 33 — Jul 28 · Seed Data + Demo Account
**SCHOLV1-36 · 5 SP**

### Objective
Create a rich demo account with pre-seeded data that makes the app look alive for investors — 5 subjects, notes, attendance history, AI-generated flashcards, quiz history, and a walkthrough script.

### Tasks

#### 33.1 Demo Account Credentials
Create a Clerk user with:
- Email: `demo@vespor.app`
- Password: `VesporDemo2026!`
- Name: Arjun Sharma
- University: IIT Bombay
- Branch: Computer Science Engineering
- Year: 3rd
- WhatsApp: linked (mock)

#### 33.2 Seed Script
`prisma/demo-seed.ts` — run after connecting to production DB:

**5 Subjects:**
| Subject | Code | Color | Credit Hours |
|---------|------|-------|-------------|
| Data Structures & Algorithms | CS301 | #3525cd | 4 |
| Operating Systems | CS302 | #9d4300 | 3 |
| Computer Networks | CS303 | #005338 | 3 |
| Database Management Systems | CS401 | #6b35cd | 4 |
| Machine Learning | CS501 | #c2410c | 3 |

**Notes (3 per subject = 15 total):**
- Each note has a realistic title and content (2–4 paragraphs from that subject)
- 2 notes pinned per subject
- Tags: "important", "exam", "revision", "lab"

**Attendance (30 records per subject = 150 total):**
- 28 present, 2 absent per subject (93% attendance)
- Spread over last 60 days
- All at 8 AM slot

**Flashcard Decks (2 per subject = 10 decks):**
- Each deck has 10 cards
- Realistic Q&A pairs for each subject
- e.g. "What is a binary search tree?" / "A BST is a tree data structure where each node has at most two children..."

**Quiz Sessions (2 per subject = 10 sessions):**
- Each session: 10 questions, 7–9 correct
- Score range: 70–90%
- All completed

**Tasks (10 total):**
- Mix of pending and completed
- Due dates: some overdue, some upcoming
- Linked to subjects

**Community Files (5 uploaded):**
- "IIT Bombay CS301 PYQ 2023.pdf" (from this demo user)
- All verified

#### 33.3 Run Seed
```bash
SEED_MODE=demo npx ts-node prisma/demo-seed.ts
```

#### 33.4 Investor Walkthrough Script
`WALKTHROUGH.md` — step-by-step demo script for investors:

```markdown
# Vespor Demo Walkthrough — 5 Minutes

## Sign in
1. Go to vespor.app
2. Sign in with demo@vespor.app / VesporDemo2026!

## Dashboard (30 seconds)
- Point to: 12-day streak, 93% avg attendance, 5 active subjects
- Point to: task list showing upcoming deadlines
- Point to: Recharts activity chart

## Bunk Calculator (60 seconds)
1. Go to Attendance
2. Select "Data Structures & Algorithms"
3. Show: 93%, can bunk 3 more classes
4. Drag threshold to 80% — recalculates live
5. "This is the feature every Indian student dreams of"

## AI Flashcards (60 seconds)
1. Go to Study Tools → Flashcards
2. Show existing deck "Operating Systems Concepts" (10 cards)
3. Start studying — flip a few cards
4. Show generation: paste a paragraph, click Generate
5. "Claude generates 10 cards in about 6 seconds"

## WhatsApp Bot (30 seconds)
1. Open WhatsApp on phone
2. Text: "bunk OS" → show reply with attendance %
3. Text: "ask: What is deadlock?" → show AI reply
4. "No other study app has this"

## Community Library (30 seconds)
- Show 5 uploaded files from IIT Bombay
- "Students share notes and PYQs — completely free"

## Pricing (30 seconds)
- Show pricing page: ₹99/month, ₹799/year
- "That's less than a textbook for unlimited AI"
```

### Acceptance Criteria
- Demo account signs in with provided credentials
- Dashboard shows 5 subjects, streak, tasks
- Bunk calculator shows correct % for all subjects
- Flashcard deck list shows 10 decks
- Attendance history shows 30 records per subject
- Community files show 5 uploaded files

---

## Day 34 — Jul 29–30 · Final QA + Production Deploy
**SCHOLV1-37 · 5 SP**

### Objective
Complete final QA pass across every user flow, fix all blocking bugs, deploy to production with custom domain.

### Tasks

#### 34.1 Full QA Checklist

**Auth flows:**
- [ ] Sign up with email → verification email → confirm → onboarding
- [ ] Sign in with email
- [ ] Sign in with Google
- [ ] Sign out
- [ ] Forgot password (Clerk handles this)
- [ ] Delete account

**Subject flows:**
- [ ] Create subject (free user: max 5, pro user: unlimited)
- [ ] Edit subject name, color
- [ ] Delete subject (soft delete)
- [ ] View subject detail — all 4 tabs

**Notes:**
- [ ] Create note from subject detail
- [ ] TipTap formatting (bold, italic, lists, headings)
- [ ] Auto-save (wait 1.5s, check DB)
- [ ] Pin/unpin note
- [ ] Add/remove tags
- [ ] Search notes
- [ ] Delete note

**Files:**
- [ ] Upload PDF file
- [ ] Upload image file
- [ ] File appears in subject detail Files tab
- [ ] Download file (signed URL works)
- [ ] Storage meter updates
- [ ] Block upload at 1GB (test with mock large file)

**Attendance:**
- [ ] Mark present for today
- [ ] Mark absent for yesterday
- [ ] Edit an existing record
- [ ] Bunk calculator math is correct
- [ ] Threshold slider updates calculation
- [ ] Warning banner shows if below threshold

**AI Tools (free tier):**
- [ ] Generate flashcards (uses 1 credit)
- [ ] Take quiz (uses 1 credit)
- [ ] Use explainer (uses 1 credit)
- [ ] 4th attempt → rate limit message

**Billing:**
- [ ] Stripe checkout with test card
- [ ] Plan updates to Pro in DB
- [ ] AI tools become unlimited after upgrade
- [ ] Stripe portal works
- [ ] Razorpay checkout with test UPI

**WhatsApp:**
- [ ] Link phone via OTP
- [ ] "save note:" command creates note
- [ ] "ask:" command gets AI reply
- [ ] "bunk" command lists attendance
- [ ] Unlink phone from profile

**Community:**
- [ ] Browse files by university
- [ ] Upload a file
- [ ] Download a file (counter increments)

**Profile:**
- [ ] Edit name, university, branch, year
- [ ] Toggle dark/light mode
- [ ] Storage usage shows correct values

**Email:**
- [ ] Welcome email received on new signup
- [ ] Check email renders in Gmail

**Mobile:**
- [ ] Bottom nav shows on mobile
- [ ] All pages scroll without horizontal overflow
- [ ] Attendance ring renders on mobile
- [ ] Flashcard flip works on touch

#### 34.2 Custom Domain
1. Buy domain (e.g. `vespor.app`) — not required for Beta V1 if cost is concern
2. In Vercel: Settings → Domains → Add `vespor.app` and `www.vespor.app`
3. Update DNS records per Vercel instructions
4. Wait for SSL certificate (usually < 1 hour)
5. Update `NEXT_PUBLIC_APP_URL` env var to `https://vespor.app`
6. Update Clerk allowed origins + redirect URLs to new domain
7. Update Stripe/Razorpay webhook URLs to new domain
8. Update WhatsApp webhook URL to new domain
9. Update Meta verified domain

#### 34.3 Production Environment Variables
Audit that all environment variables are set in Vercel Production:
```
NEXT_PUBLIC_SUPABASE_URL ✅
NEXT_PUBLIC_SUPABASE_ANON_KEY ✅
SUPABASE_SERVICE_ROLE_KEY ✅
DATABASE_URL ✅
DIRECT_URL ✅
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ✅
CLERK_SECRET_KEY ✅
CLERK_WEBHOOK_SECRET ✅
ANTHROPIC_API_KEY ✅
STRIPE_SECRET_KEY ✅
STRIPE_WEBHOOK_SECRET ✅
RAZORPAY_KEY_ID ✅
RAZORPAY_KEY_SECRET ✅
RAZORPAY_WEBHOOK_SECRET ✅
WHATSAPP_ACCESS_TOKEN ✅
WHATSAPP_PHONE_NUMBER_ID ✅
WHATSAPP_VERIFY_TOKEN ✅
RESEND_API_KEY ✅
NEXT_PUBLIC_SENTRY_DSN ✅
NEXT_PUBLIC_POSTHOG_KEY ✅
NEXT_PUBLIC_APP_URL=https://vespor.app ✅
```

#### 34.4 Final Deploy
```bash
git add . && git commit -m "D34: Final QA fixes"
git push
npx vercel --prod
```

### Acceptance Criteria
- All QA checklist items pass (no blocking bugs)
- Custom domain resolves with valid SSL
- All webhook URLs updated to production domain
- All 22 environment variables set in Vercel production
- Production deploy completes without build errors

---

## Day 35 — Aug 1 · 🚀 Submit
**SCHOLV1-38 · 1 SP**

### Objective
Submit Vespor Beta V1. Prepare and deliver all submission assets.

### Tasks

#### 35.1 Final Smoke Test
Morning of August 1 — run this checklist on production:
1. Visit vespor.app → landing page loads
2. Sign up with a new email → complete onboarding
3. Create a subject, add a note, mark attendance
4. Generate flashcards (verifies Claude API in production)
5. Text WhatsApp bot (verifies bot in production)

If anything is broken — fix immediately. This is a hard stop.

#### 35.2 Demo Video
Record a 3–5 minute Loom/screen recording:
1. Open vespor.app → show landing page
2. Sign in as demo@vespor.app
3. Show dashboard with streak + subjects
4. Show bunk calculator (30 sec)
5. Generate a flashcard deck live (60 sec)
6. Show WhatsApp bot reply on phone (30 sec)
7. Show pricing page

#### 35.3 Investor One-Pager
Create a 1-page PDF:
- Product: Vespor — The Academic Second Brain
- Problem: Indian students use 5+ apps for what Vespor does in one
- Solution: Notes + attendance + AI + WhatsApp bot in one platform
- Market: 50M+ Indian college students, ₹99/mo → ₹5B TAM
- Traction: [waitlist count] signups, Beta V1 live
- Team: Nisham (founder) + Gaphatch
- Ask: [if raising] / "Looking for early beta users and feedback"

#### 35.4 GitHub Repo
- Make sure repo is clean (no .env files committed)
- README.md is up to date
- Add screenshots to README
- Tag the release: `git tag v0.1.0-beta && git push --tags`

#### 35.5 Waitlist Open
- Ensure waitlist form on landing page works
- Share the link

#### 35.6 Jira Sprint 5 Close
Move all Sprint 5 stories to Done. Close Sprint 5 in Jira.

#### 35.7 Submit
Share with investor:
1. **Live URL:** https://vespor.app
2. **Demo credentials:** demo@vespor.app / VesporDemo2026!
3. **Demo video:** [Loom link]
4. **One-pager:** [PDF link]
5. **GitHub:** [private repo link, add investor as viewer]

### Final Deliverables Checklist
- [ ] https://vespor.app is live
- [ ] Demo account works
- [ ] 3–5 min demo video recorded
- [ ] Investor one-pager PDF
- [ ] GitHub repo tagged v0.1.0-beta
- [ ] Waitlist is open
- [ ] All Jira sprints closed

---

## Complete Environment Variables — All Sprints

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=
DIRECT_URL=

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
CLERK_WEBHOOK_SECRET=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/onboarding

# Claude / Anthropic
ANTHROPIC_API_KEY=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_MONTHLY=
STRIPE_PRICE_YEARLY=

# Razorpay
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
RAZORPAY_PLAN_MONTHLY=
RAZORPAY_PLAN_YEARLY=
NEXT_PUBLIC_RAZORPAY_KEY_ID=

# WhatsApp
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_VERIFY_TOKEN=
WHATSAPP_APP_SECRET=

# Resend
RESEND_API_KEY=
EMAIL_FROM=hello@vespor.app

# Monitoring
NEXT_PUBLIC_SENTRY_DSN=
SENTRY_AUTH_TOKEN=
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com

# App
NEXT_PUBLIC_APP_URL=https://vespor.app
```

---

> **What ships on August 1:** A fully working product at a live URL — real auth, real database, real AI features, real payments, and a WhatsApp bot any investor can actually text. Not a prototype. Not a Figma mockup. An actual product any student can sign up for and use today.

---

*Vespor · Sprint 5 PRD · Beta V1 · July 2026 · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
