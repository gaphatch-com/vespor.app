# Vespor — Sprint 1 PRD
**Foundation + Auth + Onboarding**
*Jun 26 – Jul 2, 2026 · SCHOLV1 · Days 1–7*

---

## Sprint Overview

| Field | Value |
|-------|-------|
| Sprint | 1 of 5 |
| Name | Foundation + Auth + Onboarding |
| Dates | June 26 – July 2, 2026 |
| Jira Epic | VESPORV1-1 |
| Stories | VESPORV1-6 to VESPORV1-11 |
| Story Points | 34 SP total |
| Goal | Fully working Next.js app deployed on Vercel with auth, DB, and onboarding complete |

### Sprint Goal
By end of Day 7, a new user must be able to: sign up → complete onboarding → land on the dashboard. The codebase must be on GitHub, deployed on Vercel, and the full 39-table schema must exist in Supabase.

### Definition of Done
- [ ] `npm run dev` runs without errors
- [ ] `npm run build` passes with zero TypeScript errors
- [ ] All 39 tables exist in Supabase (verified via Prisma Studio)
- [ ] Clerk webhook fires on sign-up and creates a user + subscription row in DB
- [ ] Onboarding writes to `student_profiles` table
- [ ] App is live on a Vercel production URL
- [ ] GitHub repo has at least 5 commits (one per day)

---

## Day 1 — Jun 26 · Project Scaffold
**SCHOLV1-6 · 5 SP**

### Objective
Create the Next.js 14 project from scratch, configure the design system, set up the folder structure, connect to GitHub, and deploy to Vercel.

### Tasks

#### 1.1 Create Next.js App
```bash
npx create-next-app@14 scholr-beta-v1 \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir \
  --import-alias "@/*" \
  --no-git
cd scholr-beta-v1
```

#### 1.2 Install All Sprint 1 Dependencies
```bash
npm install \
  @clerk/nextjs \
  @supabase/supabase-js \
  @prisma/client \
  prisma \
  zustand \
  @tanstack/react-query \
  @tanstack/react-query-devtools \
  lucide-react \
  clsx \
  tailwind-merge \
  class-variance-authority \
  next-themes

npm install -D prettier eslint-config-prettier @types/node
```

#### 1.3 Install shadcn/ui
```bash
npx shadcn-ui@latest init
npx shadcn-ui@latest add button card input badge dialog sheet tabs avatar dropdown-menu separator skeleton toast
```

#### 1.4 Folder Structure
```
src/
├── app/
│   ├── (auth)/           # sign-in, sign-up
│   ├── (dashboard)/      # protected app routes
│   ├── (onboarding)/     # onboarding flow
│   └── api/              # API routes
├── components/
│   ├── ui/               # shadcn primitives
│   ├── layout/           # sidebar, topbar, providers
│   └── shared/           # reusable app components
├── hooks/                # custom React hooks
├── lib/                  # supabase, prisma, utils
├── store/                # zustand stores
├── styles/               # global CSS
└── types/                # TypeScript interfaces
```

#### 1.5 Tailwind Config — MD3 Color Tokens
Replace `tailwind.config.ts` with Vespor design tokens:
- Primary: `#3525cd`
- Secondary: `#9d4300`
- Tertiary: `#005338`
- Surface: `#f7f7fb`
- Fonts: Manrope (display), Inter (body)

#### 1.6 globals.css
- Import Google Fonts: Manrope (400–800) + Inter (400–500)
- CSS variables for light/dark mode
- Base layer: `body { font-family: Inter }`, headings `{ font-family: Manrope }`

#### 1.7 Core Utility Files
- `src/lib/utils.ts` — `cn()` helper (clsx + tailwind-merge)
- `src/lib/supabase.ts` — client-side Supabase client
- `src/lib/supabase-server.ts` — server-side admin client
- `src/store/app-store.ts` — Zustand store (sidebar state)

#### 1.8 Root Layout
- Wrap with `ClerkProvider`
- Wrap with `QueryProvider` (TanStack Query)
- Wrap with `ThemeProvider` (next-themes)

#### 1.9 Prettier Config
`.prettierrc` — semi: false, singleQuote: false, tabWidth: 2, trailingComma: es5

#### 1.10 Git + Vercel
```bash
git init && git add . && git commit -m "D1: Next.js 14 scaffold"
git remote add origin https://github.com/YOUR_USERNAME/scholr-beta-v1.git
git push -u origin main
npx vercel --prod
```

### Acceptance Criteria
- `localhost:3000` loads without errors
- Tailwind primary color `#3525cd` renders correctly on a test element
- Vercel URL is live and accessible
- Google Fonts load (Manrope + Inter visible in browser)

### Environment Variables Needed
```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Day 2 — Jun 27 · Supabase + Prisma
**SCHOLV1-7 · 8 SP**

### Objective
Set up the Supabase project, enable pgvector, run the full 39-table Prisma schema migration, apply RLS policies, set up Supabase Storage, and seed 20 Indian universities.

### Tasks

#### 2.1 Supabase Setup
- Create project `scholr-beta` at supabase.com
- Note down: Project URL, Anon key, Service role key, DB connection string
- Go to SQL Editor → run: `create extension if not exists vector;`

#### 2.2 Install Prisma + Init
```bash
npx prisma init
```

#### 2.3 Prisma Schema
Full 39-table schema in `prisma/schema.prisma`:

**Core (5 tables):** users, student_profiles, universities, subscriptions, storage_files

**Student Mode (27 tables):** subjects, notes (with vector embedding), tasks, attendance_records, attendance_settings, flashcard_decks, flashcards, quiz_sessions, quiz_questions, ai_usage_logs, streaks, community_files, whatsapp_accounts, bot_messages, reminders, lectures, lecture_segments, ocr_captures, pyq_papers, pyq_questions, document_embeddings, ai_conversations, forum_posts, forum_replies, study_groups, group_members, achievements

**Teacher Mode (8 tables):** teacher_profiles, courses, course_materials, course_enrollments, assignments, submissions, timetable_slots, announcements

**Institution Mode (4 tables):** institutions, departments, institution_members, institution_analytics

Key schema note: `notes.embedding` uses `Unsupported("vector(1536)")` for pgvector.

#### 2.4 Run Migration
```bash
npx prisma migrate dev --name init
npx prisma generate
```

#### 2.5 Prisma Client Singleton
`src/lib/prisma.ts` — singleton pattern to prevent connection exhaustion in development.

#### 2.6 RLS Policies
Apply in Supabase SQL Editor — enable RLS on all 19 core tables, create policies so users can only read/write their own data. Community files: public read, owner-only write.

#### 2.7 Supabase Storage
Create bucket `scholr-files`:
- Private bucket (no public access)
- File size limit: 50MB
- Allowed types: `image/*, application/pdf, application/vnd.openxmlformats-officedocument.*`

#### 2.8 University Seed
`prisma/seed.ts` — seed 20 Indian universities:
IIT Bombay, IIT Delhi, IIT Madras, IISc Bangalore, University of Mumbai, Delhi University, Anna University, VTU, JNU, SPPU, Osmania University, Calcutta University, MAHE Manipal, SRMIST, VIT Vellore, Amity University, Christ University, Symbiosis, LPU, Chandigarh University.

```bash
npx prisma db seed
```

#### 2.9 Verify
```bash
npx prisma studio
```
All 39 tables visible. Universities table has 20 rows.

### Acceptance Criteria
- `npx prisma migrate dev` runs without errors
- All 39 tables visible in Prisma Studio
- pgvector extension enabled (verify: `select * from pg_extension where extname = 'vector';`)
- 20 universities seeded
- RLS enabled on all tables (verify in Supabase dashboard → Table Editor → each table shows RLS badge)
- Storage bucket `scholr-files` exists

### Environment Variables Needed
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
DATABASE_URL=your_postgres_pooling_connection_string
DIRECT_URL=your_postgres_direct_connection_string
```

---

## Day 3 — Jun 28 · Clerk Auth
**SCHOLV1-8 · 8 SP**

### Objective
Integrate Clerk authentication — sign-up and sign-in pages, route protection middleware, webhook handler to sync new users to Supabase, and the user API endpoint.

### Tasks

#### 3.1 Install Clerk Webhook Dependency
```bash
npm install svix
```

#### 3.2 Middleware
`src/middleware.ts` — use `clerkMiddleware` with `createRouteMatcher` to protect all routes except `/`, `/sign-in`, `/sign-up`, and `/api/webhooks/*`.

#### 3.3 Sign-in Page
`src/app/(auth)/sign-in/[[...sign-in]]/page.tsx`
- Full-page centered layout
- Gradient background using primary-50
- Vespor logo mark (V in rounded square)
- "Welcome back to Vespor" headline
- Clerk `<SignIn>` component with custom appearance (primary color, rounded card)

#### 3.4 Sign-up Page
`src/app/(auth)/sign-up/[[...sign-up]]/page.tsx`
- Same layout as sign-in
- "Join Vespor" headline
- Clerk `<SignUp>` component

#### 3.5 Auth Layout
`src/app/(auth)/layout.tsx` — minimal wrapper, no sidebar.

#### 3.6 Clerk Webhook Handler
`src/app/api/webhooks/clerk/route.ts`

Handles three events:
- `user.created` → create row in `users` table + create `subscriptions` row with `plan: "free"`
- `user.updated` → update email, name, avatar in `users` table
- `user.deleted` → delete user row (cascades to all related tables via FK)

Uses `svix` to verify the webhook signature before processing.

#### 3.7 User Context Hook
`src/hooks/use-user.ts` — combines Clerk user (client-side) with DB user (from `/api/user/me`), returns both. Used throughout the app.

#### 3.8 User API Route
`src/app/api/user/me/route.ts` — GET endpoint, auth-protected via Clerk, returns user row with profile and subscription included.

#### 3.9 Dashboard Layout Guard
`src/app/(dashboard)/layout.tsx` — server component, checks auth, redirects to `/sign-in` if unauthenticated, redirects to `/onboarding` if no profile yet.

#### 3.10 Onboarding Layout Guard
`src/app/(onboarding)/layout.tsx` — checks auth, redirects to `/sign-in` if unauthenticated.

#### 3.11 Root Page
`src/app/page.tsx` — server component. If signed out → redirect `/sign-in`. If signed in but no profile → redirect `/onboarding`. If signed in with profile → redirect `/dashboard`.

#### 3.12 Placeholder Pages
- `src/app/(dashboard)/dashboard/page.tsx` — "Dashboard coming D8"
- `src/app/(onboarding)/onboarding/page.tsx` — "Onboarding coming D4"

#### 3.13 Set Up Clerk Webhook in Dashboard
- Go to Clerk Dashboard → Webhooks → Add Endpoint
- URL: `https://your-vercel-url.vercel.app/api/webhooks/clerk`
- Events: `user.created`, `user.updated`, `user.deleted`
- Copy signing secret → add to `.env.local` as `CLERK_WEBHOOK_SECRET`

### Acceptance Criteria
- Visiting `localhost:3000` redirects to `/sign-in`
- New user can sign up with email
- Webhook fires → `users` row created in Supabase
- `subscriptions` row created with `plan: "free"`
- `/dashboard` is inaccessible without auth (redirects to `/sign-in`)
- `/api/user/me` returns current user JSON when authenticated

### Environment Variables Needed
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
CLERK_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/onboarding
```

---

## Day 4 — Jun 29 · Onboarding Flow
**SCHOLV1-9 · 5 SP**

### Objective
Build the multi-step onboarding flow that captures a new user's mode, university, branch, and year — then writes their profile to the `student_profiles` table and redirects to the dashboard.

### Tasks

#### 4.1 Onboarding Page Structure
`src/app/(onboarding)/onboarding/page.tsx` — client component with step state.

4 steps:
1. **Mode select** — Student / Teacher / Institution (cards with icons, Beta V1 only enables Student)
2. **University** — searchable dropdown from seeded universities list, + "Other" option
3. **Branch** — text input or common branch selector (CS, EC, ME, Civil, etc.)
4. **Year** — 1st / 2nd / 3rd / 4th / PG (radio buttons)

#### 4.2 Step UI
- Progress indicator (4 dots, active step highlighted in primary)
- Back/Next buttons
- Skip available for university/branch/year (not for mode)
- Smooth CSS transition between steps (slide in from right)

#### 4.3 Onboarding API Route
`src/app/api/onboarding/complete/route.ts` — POST endpoint.

Receives: `{ mode, universityId, branch, year }`

Actions:
1. Get current user from Clerk
2. Find user in `users` table by `clerk_id`
3. Upsert `student_profiles` row with the form data
4. Return `{ success: true }`

#### 4.4 Redirect on Complete
After successful API call → `router.push("/dashboard")`

#### 4.5 Dashboard Guard Update
Update `src/app/(dashboard)/layout.tsx` to check for `student_profiles` row — if missing, redirect to `/onboarding`.

### Acceptance Criteria
- All 4 steps render and navigate correctly
- Back button works between steps
- Submitting step 4 → POST to `/api/onboarding/complete`
- `student_profiles` row appears in DB after submission
- User is redirected to `/dashboard` on completion
- Re-visiting `/onboarding` when profile exists → redirect to `/dashboard`

---

## Day 5 — Jun 30 · App Shell + Component Library
**SCHOLV1-10 · 5 SP**

### Objective
Build the persistent app shell (sidebar + topbar), configure the component library, and set up global state so the rest of the app has a consistent layout to build inside.

### Tasks

#### 5.1 Sidebar Component
`src/components/layout/Sidebar.tsx` — fixed left nav, 260px wide.

Nav items:
- Home (dashboard icon) → `/dashboard`
- Subjects (book icon) → `/subjects`
- Attendance (calendar-check icon) → `/attendance`
- Study Tools (brain icon) → `/study-tools`
- Community (users icon) → `/community`
- Profile (user icon) → `/profile`

Features:
- Active route highlighted with primary-50 background + primary text
- Collapsible on mobile (hidden by default, toggled by hamburger)
- Vespor logo at top
- User avatar + name at bottom with upgrade CTA if free plan

#### 5.2 Topbar Component
`src/components/layout/TopBar.tsx` — sticky top, full width minus sidebar.

Contains:
- Page title (dynamic, passed as prop)
- Search button (opens command palette — placeholder for now)
- Notification bell (placeholder)
- UserButton (Clerk's pre-built avatar/dropdown)

#### 5.3 Dashboard Layout Wrapper
`src/app/(dashboard)/layout.tsx` — wraps all dashboard pages with sidebar + topbar + main content area.

```tsx
<div className="flex h-screen">
  <Sidebar />
  <div className="flex-1 flex flex-col">
    <TopBar />
    <main className="flex-1 overflow-auto p-6 bg-surface">
      {children}
    </main>
  </div>
</div>
```

#### 5.4 Zustand Store
`src/store/app-store.ts`:
```ts
interface AppState {
  sidebarOpen: boolean
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
}
```

#### 5.5 TanStack Query Config
`src/components/layout/providers.tsx` — QueryClientProvider with staleTime: 60s, refetchOnWindowFocus: false.

#### 5.6 shadcn/ui Theme
Update `src/app/globals.css` CSS variables to match Vespor tokens:
- `--primary: 247 72% 47%` (HSL for #3525cd)
- `--secondary: 26 100% 31%` (HSL for #9d4300)
- `--radius: 0.75rem`

#### 5.7 TypeScript Types
`src/types/index.ts` — interfaces for: User, StudentProfile, University, Subscription, Subject, Note, Task, AttendanceRecord, FlashcardDeck, Flashcard, QuizSession, CommunityFile.

#### 5.8 Dashboard Placeholder Page
Update `src/app/(dashboard)/dashboard/page.tsx` with real layout shell to confirm sidebar + topbar render correctly.

### Acceptance Criteria
- Sidebar renders on all `/dashboard/*` routes
- Active route is highlighted
- Topbar shows page title and user avatar
- Sidebar collapses on mobile (< 768px)
- `useAppStore()` returns sidebar state correctly
- No TypeScript errors

---

## Days 6–7 — Jul 1–2 · Buffer + Review
**SCHOLV1-11 · 3 SP**

### Objective
Fix any issues from D1–D5, run end-to-end tests of the auth + onboarding flow, ensure the app is clean and deployable.

### Tasks

#### 6.1 E2E Flow Test
Manually test this exact sequence:
1. Visit `localhost:3000` → redirects to `/sign-in`
2. Sign up with a new email → Clerk sends verification
3. After verification → redirects to `/onboarding`
4. Complete all 4 onboarding steps
5. Verify `student_profiles` row in Supabase
6. Verify `subscriptions` row with `plan: "free"`
7. Redirect to `/dashboard` with sidebar visible
8. Sign out → redirects to `/sign-in`
9. Sign back in → goes directly to `/dashboard` (skips onboarding)

#### 6.2 TypeScript Audit
Run `npx tsc --noEmit` — fix all type errors.

#### 6.3 ESLint Pass
Run `npm run lint` — fix all warnings and errors.

#### 6.4 Mobile Check
Test on Chrome DevTools mobile viewport (375px):
- Sign-in page renders correctly
- Onboarding steps fit on screen
- Dashboard sidebar is hidden, hamburger visible

#### 6.5 Vercel Staging Deploy
```bash
npx vercel
```
Test all flows on the staging URL. Add all environment variables to Vercel dashboard.

#### 6.6 Production Deploy
```bash
npx vercel --prod
```

#### 6.7 Week 1 Debrief
- Note any issues found and solutions applied
- Update Jira — move all Sprint 1 stories to Done
- Write brief summary of what was built and what was tricky

### Acceptance Criteria
- Full sign-up → onboarding → dashboard flow works on production URL
- Zero TypeScript errors
- Zero ESLint errors
- Mobile layout doesn't break
- All Sprint 1 Jira stories moved to Done

---

## Sprint 1 — Environment Variables Complete List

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

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Sprint 1 — Files Created

```
src/
├── app/
│   ├── (auth)/
│   │   ├── layout.tsx
│   │   ├── sign-in/[[...sign-in]]/page.tsx
│   │   └── sign-up/[[...sign-up]]/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   └── dashboard/page.tsx
│   ├── (onboarding)/
│   │   ├── layout.tsx
│   │   └── onboarding/page.tsx
│   ├── api/
│   │   ├── webhooks/clerk/route.ts
│   │   ├── onboarding/complete/route.ts
│   │   └── user/me/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   └── providers.tsx
│   └── ui/               # shadcn components
├── hooks/
│   └── use-user.ts
├── lib/
│   ├── prisma.ts
│   ├── supabase.ts
│   ├── supabase-server.ts
│   └── utils.ts
├── store/
│   └── app-store.ts
└── types/
    └── index.ts
prisma/
├── schema.prisma         # 39-table schema
└── seed.ts               # 20 universities
middleware.ts
tailwind.config.ts
.env.local
.prettierrc
```

---

*Vespor · Sprint 1 PRD · Beta V1 · June 2026 · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
