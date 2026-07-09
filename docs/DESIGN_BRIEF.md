# Scholr — Design Brief

> Paste this whole file into Claude (or any AI design tool) as the prompt/context for generating Scholr's designs — landing page, waitlist page, the web app, the iOS app, and the Android app. It carries everything needed to design on-brand, consistent screens without seeing the codebase: what the product is, who it's for, the exact design tokens, and a full page/screen checklist per platform.

---

## 1. What to design

Generate a complete visual design system and page set for **Scholr**, covering:

1. **Marketing site** — landing page + waitlist page (public, SEO-facing, conversion-focused)
2. **Web app** — the signed-in product (dashboard, subjects, notes, attendance, AI tools, community, settings)
3. **iOS app** — native SwiftUI app, same feature set as the web app's core surface
4. **Android app** — native Jetpack Compose (Material 3) app, same feature set as iOS

All four should read as **one product family** — same colors, same type system, same iconography, same tone — adapted to each platform's native conventions (web = shadcn/ui component shapes; iOS = SF Symbols + iOS navigation patterns; Android = Material 3 components + Android navigation patterns).

---

## 2. What Scholr is

**One-line pitch:** The all-in-one academic platform where students save everything, attend smarter, and study with AI.

Scholr is an **academic second brain** for college students — one place where a student's entire academic life lives: every subject, note, file, deadline, and attendance record, organized, searchable, and made useful by AI. It meets students where they already are, including a **WhatsApp bot**, so core actions need no app install at all. India-first (₹99/month), global ambition.

**Who it's for:** College students, 17–25, all streams. Primary persona: an engineering/medical student in India juggling scattered notes, attendance-percentage anxiety, and exam prep from past-year papers. Secondary (later phases): teachers, then institutions.

**The problem it solves:** Students don't lack tools — they drown in them. Notes in one app, files in another, deadlines in a third, study aids in a fourth, and most of their real academic life happening in chaotic, scrolling-away WhatsApp groups. Scholr collapses that into one organized, intelligent home.

**The four differentiators (the moat — design these to feel special, not generic):**
- 🟣 **Bunk Calculator** — real-time "safe to bunk?" counter with a ring/progress visualization, configurable threshold, forward projection. This is the flagship, viral, most-loved feature — give it the most design attention anywhere it appears.
- 🤖 **AI study tools over your own material** — flashcards, quizzes, and a Feynman-style explainer generated from the student's own notes.
- 💬 **WhatsApp Bot** — save notes / ask AI / check bunk status from WhatsApp, zero install.
- 🌐 **College-specific community** — a verified library of notes and PYQs filtered to the student's own university and branch.

**Tone:** Modern, clean, calm, trustworthy, a little playful — built for students, not enterprise software. Confident but not corporate. Think "the app a student is proud to show a friend," not "a college portal."

Full product context (vision, competitors, business model) is in the companion file `ABOUT.md` if more depth is needed.

---

## 3. Design system — use these exact tokens

### Brand colors (light mode — primary theme, used everywhere unless dark mode is specified)

| Token | Hex | Usage |
|---|---|---|
| **Primary** | `#3525cd` (deep indigo/violet) | CTAs, active states, links, primary buttons, focus rings |
| **Secondary** | `#9d4300` (warm burnt orange) | Accents, highlights, secondary actions |
| **Tertiary** | `#005338` (deep green) | Success states, positive indicators, "present"/submit actions |
| **Surface** | `#f7f7fb` (near-white, cool) | Page background, card surfaces, subtle fills |
| **Card / Background** | `#ffffff` | Cards, modals, elevated surfaces |
| **Text primary** | `#0f0e1a` (near-black, cool) | Headings, body text, primary content |
| **Text secondary** | `#5b5a6e` (muted purple-gray) | Supporting text, descriptions, captions |
| **Text tertiary** | `#9998aa` | Hints, placeholders, metadata |
| **Border** | `#e4e3ef` | Card outlines, dividers, input borders |
| **Destructive** | `#dc2626` | Errors, delete actions, absent/danger states |

### Dark mode palette (true-black, warm accent — Claude-style, not blue-tinted)

| Token | Value | Usage |
|---|---|---|
| Background | near-black `#0a0a0a` | App background |
| Surface / Card | `#0f0f0f` / `#141414` | Slightly lifted panels |
| Foreground | warm off-white `#f0ede8` | Text |
| Primary | warm coral (`hsl(14 63% 57%)`) | CTAs, active states — **not blue** in dark mode |
| Secondary | warm amber (`hsl(28 68% 46%)`) | Accents |
| Tertiary | muted green (`hsl(161 45% 42%)`) | Success |
| Muted foreground | warm gray (`hsl(40 6% 64%)`) | Secondary text |
| Border | dark warm gray | Dividers |

Chart palette (for activity graphs, attendance history, mastery charts): indigo `#3525cd`, burnt orange `#9d4300`, deep green `#005338`, plus two supporting hues — violet `hsl(262 60% 50%)` and terracotta `hsl(24 75% 40%)`.

### Typography

| Role | Font | Weights | Usage |
|---|---|---|---|
| **Display** | **Manrope** | 600, 700, 800 | Headings (H1–H3), dashboard numbers/stats, hero text, the logo/wordmark |
| **Body** | **Inter** | 400, 500 | Body copy, labels, descriptions, captions, all UI chrome |

Both are Google Fonts, loaded as variable fonts. Numerals (attendance %, streak counts, prices) should always render in Manrope — they're a visual signature of the product.

### Shape & elevation

- **Border radius:** `0.75rem` (12px) as the base radius — cards, buttons, inputs, modals all round to this scale (buttons/chips can go smaller, ~8px; large containers/sheets slightly larger, ~16–20px).
- **Elevation:** Mostly flat design with soft, low-contrast borders (`#e4e3ef`) rather than heavy shadows. Reserve shadow for floating/overlay elements (modals, dropdowns, the mobile bottom nav, toasts).
- **Iconography:** Material Symbols, **outlined** variant only (no filled/rounded) on web/Android. iOS uses SF Symbols in a matching outlined weight for visual parity. Icon sizes: 20px inline (in text/buttons), 24px decorative/standalone.

### Component language

- Web: shadcn/ui (new-york style) — Button, Card, Input, Badge, Dialog, Sheet, Tabs, Avatar, DropdownMenu, Separator, Skeleton, Toast — all skinned with the tokens above.
- iOS: native SwiftUI components (NavigationStack, TabView, List, sheets) styled to the same palette/typography — should feel like a "real" iOS app, not a web view.
- Android: Material 3 components (Jetpack Compose) — should feel like a "real" Android app, using M3 dynamic-adjacent theming built from the tokens above, not a literal reskin of iOS.

---

## 4. Pages & screens to design

### A. Marketing site (public)

1. **Landing page** (`/`) — hero (one-line pitch + CTA), problem framing ("academic chaos"), feature highlights (lead with Bunk Calculator, AI tools, WhatsApp bot, Community), how-it-works, pricing teaser, testimonials (placeholder/seeded), footer. SSR-friendly, SEO-first, mobile-responsive.
2. **Waitlist page** (`/waitlist`) — focused single-purpose page: value prop, email capture form, social proof/counter ("X students already joined"), minimal nav, strong single CTA. This is a conversion page, not a full site — keep it tight and fast.
3. **Pricing page** (`/pricing`) — Free vs. Student Pro comparison table, FAQ, checkout CTA (Razorpay for India / Stripe international). Free: 5 subjects, 1GB, community browse, 3 AI uses/day. Pro: ₹99/mo or ₹799/yr — unlimited subjects, unlimited AI, WhatsApp bot, 10GB, community upload.

### B. Web app — signed-in product

4. **Sign in / Sign up** (`/sign-in`, `/sign-up`) — Clerk-powered, email + Google, branded wrapper around Clerk's UI.
5. **Onboarding** (`/onboarding`) — multi-step flow: mode select → university → branch → year → done. Progress indicator, one question per screen, encouraging tone.
6. **Home dashboard** (`/dashboard`) — daily streak, subject mastery cards, weekly activity chart, task list widget, "continue learning" shortcuts. This is the daily-open screen — should feel alive and personal.
7. **Subject library** (`/subjects`) — grid/list of subject cards with progress indicators, color-coded, CRUD (create/edit/delete), filter and sort.
8. **Subject detail** (`/subjects/[id]`) — grade/mastery display up top, tabbed layout: Notes / Files / Attendance / Tasks / PYQs.
9. **Attendance tracker** (`/attendance`) — per-subject attendance marking (present/absent/late), weekly timetable view, and the **Bunk Calculator** as the hero element — a ring/radial progress chart showing current % against the threshold, with forward-projection copy ("bunk 2 more and you're at 72%").
10. **AI study tools hub** (`/study-tools`) — flashcard generator (deck list + flip-card UI), quiz builder (MCQ session flow with scoring + review), concept explainer ("explain like I'm 5" mode).
11. **Community library** (`/community`) — file grid filtered by college/branch, upload flow, download counters, verification badges, university filter.
12. **Profile & settings** (`/profile`) — account info, plan/billing status, WhatsApp link flow, storage usage meter, theme/appearance toggle, danger zone.

### C. iOS app (native SwiftUI)

Same core surface as web, adapted to iOS idiom (tab bar, NavigationStack, sheets, pull-to-refresh):

13. Sign-in (Clerk iOS SDK, native feel)
14. Dashboard (home tab)
15. Subjects list + Subject detail
16. Attendance + **Bunk Calculator** (should be an iOS-native ring chart — this is the screen to make beautiful)
17. Tasks
18. Notes
19. Settings

### D. Android app (native Jetpack Compose / Material 3)

Same core surface as iOS, adapted to Android idiom (bottom nav, Material 3 components, edge-to-edge):

20. Sign-in (Clerk Android SDK)
21. Dashboard (home)
22. Subjects list + Subject detail
23. Attendance + **Bunk Calculator** (Material 3 circular progress treatment)
24. Tasks
25. Notes
26. Settings

---

## 5. Cross-platform consistency checklist

When designing, make sure these carry through **every** platform and page:

- [ ] Same primary/secondary/tertiary colors and their meaning (primary = action, tertiary = success/present, destructive = absent/delete)
- [ ] Manrope for all numbers and headings; Inter for everything else
- [ ] The Bunk Calculator's ring/radial visual language is the same shape logic on web, iOS, and Android — it's the product's signature moment
- [ ] Empty states, loading states (skeletons), and error states designed for every list-based screen (subjects, notes, tasks, community, attendance history)
- [ ] Light and dark mode for every screen (dark = true-black + warm coral accent, not a blue-tinted "dark mode default")
- [ ] Mobile-responsive web layouts in addition to the native iOS/Android apps (the web app must also work well on a phone browser)
- [ ] Consistent iconography meaning across platforms (same icon = same action everywhere)

---

## 6. What NOT to design

- Teacher Mode and Institution Mode screens — these are Phase 2/3, out of scope.
- Lecture recording, PYQ intelligence pipeline UI, Screenshot OCR flow — roadmap items, not in the current build; skip unless explicitly asked.
- Anything implying non-India payment flows as primary (Razorpay/UPI is the lead payment surface; Stripe is secondary/international).
