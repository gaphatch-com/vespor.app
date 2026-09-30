# Vespor — Marketing Site Redesign (Phase 4)

Date: 2026-09-30 · Status: draft for founder review · Depends on: `2026-09-30-brand-design-system-design.md`, `2026-09-30-product-strategy-design.md`

## 1. Goal and decisions

Rebuild the public site on the Mint system as a pure product site whose one job is converting students to the waitlist now and to app downloads later.

| Decision | Choice |
|---|---|
| Tools | None. No standalone calculator pages; the bunk demo lives on the home page only |
| Pages kept | Home, Features, Pricing, Contact, Privacy, Terms, Refund, Waitlist, Launching-soon |
| Pages added | FAQ, Support (store-required support URL) |
| Pages dropped | News, About |
| `/landing` | Redirect to `/` (removes the duplicated marketing page) |
| CTA | Waitlist only for now: apps exist only in local development. Stage config lets store badges be added later without touching pages |
| Theme | Scoped `.mint` theme, light and dark, follows system with a toggle. `:root` Ember palette stays for admin and the web dashboard until Phase 5. `.v2-landing` retired |
| Framework | Next.js 14 App Router, Tailwind 3.4, `next-themes`, shadcn tokens remapped, all as today |

## 2. Findings from the current site

- Marketing code lives in `frontend/src/features/marketing/` (`marketing.ts`, `home-page`, `hero-bunk-widget`, `bunk-calculator-wide`, `flashcard-demo`, `countdown-mono`, `join-cta`, `reveal`, `waitlist-count`), plus `components/layout/site-header.tsx`, `site-footer.tsx`, `components/launching-soon/*`, `components/shared/launch-countdown.tsx`, `components/legal/legal-layout.tsx`, `components/brand/logo.tsx`.
- `marketing.ts` holds `LAUNCH_DATE` (Aug 10 2026, already passed), `WAITLIST_MODE` (on unless `NEXT_PUBLIC_WAITLIST_MODE=false`), and `getPrimaryCta`, which flips every CTA between `/waitlist` and `/sign-up`.
- `app/page.tsx` and `app/landing/page.tsx` duplicate the same content.
- Public routes are enumerated in `middleware.ts` (`isPublicRoute`, `isLaunchWhitelist`); changing pages means changing both lists.
- Existing waitlist API: `/api/waitlist` (rate tier `publicForm`), admin view at `admin/(panel)/waitlist`.

## 3. Information architecture

| Route | Purpose | Notes |
|---|---|---|
| `/` | Convert | Sections in §4 |
| `/features` | Explain | One block per capability with a coded phone mockup: Today, attendance and bunk margin, marks and CGPA, timetable and planner, AI study tools, widgets, reminders and offline |
| `/pricing` | Decide | Free vs Pro (₹99/month) table from the Phase 0 tier split; no checkout (payment phase deferred); FAQ snippet on billing |
| `/faq` | Answer | Grouped questions: attendance rules and the bunk margin, data and privacy, deleting your account, Free vs Pro, supported grading scales and colleges, when the apps launch |
| `/support` | Help | Contact email, response expectation, links to FAQ and privacy; satisfies store listing requirement |
| `/contact` | Reach us | Existing contact form restyled; server route unchanged |
| `/waitlist` | Capture | Existing form and API, restyled; success state uses the mascot |
| `/launching-soon` | Gate page | Text updated for Phase 2's launch gate: "Vespor is invite-only right now", waitlist link, no countdown |
| `/privacy`, `/terms`, `/refund` | Legal | Restyled only; legal text untouched |
| `/news`, `/about` | Removed | 308 redirects to `/` in `next.config.mjs`; old content stays in git history |
| `/landing` | Removed | 308 redirect to `/` |
| `not-found` | 404 | Mascot and links to Home, Features, FAQ |

`middleware.ts`: remove `/news`, `/about`, `/landing` matchers only if the redirects run before Clerk; add `/faq` and `/support` to `isPublicRoute` and `isLaunchWhitelist`.

## 4. Home page

1. **Hero:** eyebrow "Built for Indian college students"; headline "Your whole semester, on one calm screen."; sub "Attendance you can trust, a timetable that reminds you, marks and CGPA in one place, and an AI study buddy."; primary CTA (from stage config), secondary "See how it works" scrolling to §2; coded phone mockup showing the Today screen.
2. **Bunk margin demo:** rebuilt from `hero-bunk-widget` / `bunk-calculator-wide` on Mint. Inputs: classes held, attended, required percentage; output sentence ("You can skip 2 classes") and band with words and icon, never color alone. Logic is a small pure function shared with, but not imported from, `lib/attendance/bunk-calculator.ts`; if the two diverge, the server implementation is authoritative and the demo must be corrected.
3. **Feature grid:** Today, Attendance, Marks and CGPA, Plan, Study, each a card linking to its `/features` anchor.
4. **Native strip:** widgets, push reminders, offline; phone and widget mockups.
5. **AI study:** rebuilt `flashcard-demo` with sample content, clearly labelled as a preview.
6. **Free vs Pro teaser:** two cards; Pro accented with a 2px `mint` border.
7. **FAQ teaser and final CTA:** three questions, waitlist form, live count from existing `waitlist-count` (hidden below a threshold to avoid showing a tiny number, threshold set in `marketing.ts`).

Countdown components (`countdown-mono`, `launch-countdown`) are removed. If a launch date is set later, a slim "Launching {date}" line is added by config, not a countdown.

## 5. CTA stage config

`frontend/src/features/marketing/marketing.ts`:
- `NEXT_PUBLIC_LAUNCH_STAGE` = `waitlist` (default) | `beta` | `live`. Not a secret, so `NEXT_PUBLIC_` is appropriate.
- `getPrimaryCta()` keeps its signature so call sites do not change. `waitlist`: "Join the waitlist" to `/waitlist`. `beta` and `live`: return store URLs from `NEXT_PUBLIC_IOS_URL` and `NEXT_PUBLIC_ANDROID_URL`; until those exist the function falls back to the waitlist CTA. No badge component is built now.
- `LAUNCH_DATE` becomes `string | null`, default `null`. `WAITLIST_MODE` and `NEXT_PUBLIC_WAITLIST_MODE` are removed, including from `app/page.tsx` and `.env.example`.

## 6. Theme and tokens

- `design/tokens.json` (single source, created by whichever of Phase 3a or slice 4a lands first) feeds a `.mint` block in `frontend/src/app/globals.css` defining the shadcn variable set (`--background`, `--foreground`, `--card`, `--primary`, `--primary-foreground`, `--muted`, `--border`, `--ring`, `--destructive`, and chart colors) in HSL, for light and `.dark`. Marketing pages wrap content in `<div class="mint">`.
- `--primary-foreground` is `on-mint` (near-black). White text on `mint` is forbidden (2.4:1).
- Fonts: Nunito via `next/font/google` for the marketing layout only; existing fonts continue to load for the authenticated shell until Phase 5.
- Toggle: `light | dark | system`, default `system`, in the header; uses the existing `next-themes` provider.
- Shared layout pieces rebuilt on Mint: `site-header.tsx` (glass removed; solid `surface` with `line` border), `site-footer.tsx`, `legal-layout.tsx`, `logo.tsx` (wordmark, mascot mark later).
- Clerk sign-in and sign-up (`(auth)`) get an `appearance` object with Mint variables so the front door matches; native apps use their own Clerk UI.
- The scoped-theme approach means the palette split is contained: no page shows both palettes.

## 7. Assets and copy

- No real app screenshots exist. Phone and widget mockups are React components built from the Mint tokens and sample data (`features/marketing/components/phone-*.tsx`); when iOS slices land, they are replaced by real screenshots.
- Mascot "Vesper": simple SVG placeholder (three poses) in `components/brand/`; final art later.
- Copy follows the Phase 1 voice: sentence case, contractions, verb-first buttons, no "successfully", no exclamations on system copy; India-first (₹, "75% attendance", semester and CGPA wording). Copy deck is written in the implementation plan, then reviewed by the founder before build.
- No fabricated testimonials, ratings, user counts, or press logos. The waitlist count is real or hidden.

## 8. SEO, analytics, performance, accessibility

- SEO: per-page `metadata` (title, description, canonical), `app/sitemap.ts`, `app/robots.ts`, `opengraph-image.tsx` per major page, JSON-LD `SoftwareApplication` on Home and `FAQPage` on FAQ. Redirected routes are omitted from the sitemap.
- Analytics: PostHog events `cta_click` (stage, location), `waitlist_submit`, `bunk_demo_used`, `faq_expand`; guarded by `posthogConfigured()`, no-op without keys.
- Performance targets on mobile 4G: LCP under 2.5 s, CLS under 0.05; demos hydrate lazily below the fold; mockups are DOM, not images.
- Accessibility: WCAG AA contrast (checked by `scripts/check-contrast.mjs` from Phase 1), semantic landmarks, visible focus ring using `mint-deep`, all demos keyboard operable, reduce-motion disables `reveal` animation, alt text for meaningful graphics, skip link.
- Waitlist form: keep server-side Zod `.strict()` validation and the `publicForm` rate limit; no personal data in URLs.

## 9. Slices

| Slice | Content |
|---|---|
| 4a Shell | `.mint` theme and tokens, header, footer, toggle, CTA stage config, redirects (`/news`, `/about`, `/landing`), middleware updates, waitlist, launching-soon, legal restyle, Clerk appearance, 404 |
| 4b Home | All seven home sections and their coded mockups and demos |
| 4c Content pages | Features, Pricing, FAQ, Support, Contact |
| 4d Quality | SEO files and metadata, JSON-LD, OG images, analytics events, performance and accessibility pass |

Each slice gets its own implementation plan. Acceptance: `npm run lint`, `tsc --noEmit`, `npm run build` clean; walkthrough of every route in the browser pane at mobile (375), tablet (768), desktop widths, light and dark; keyboard-only pass; Lighthouse-style check of LCP and CLS on the home page. The browser pane runs no page JS, so interactive demos are verified with a real Chromium (Playwright) run, as done in the 2026-07-28 walkthrough.

## 10. Risks and open items

- **Dependence on Phase 1 tokens:** `design/tokens.json` must exist before 4a; whichever slice needs it first creates it.
- **Waitlist-only conversion:** with no store links the site cannot measure download intent beyond waitlist signups; acceptable until the apps ship.
- **Redirects and Clerk:** confirm the `next.config.mjs` redirects run before Clerk middleware handles those paths so signed-out visitors are not sent to sign-in.
- **Demo drift:** the home bunk demo re-implements the counting rule; keep its rules identical to `countSessions()`/`summarize()` (present, late, excused count as attended and total; absent counts toward total only; cancelled and unmarked count toward neither).
- **Placeholder mascot and mockups** ship first; real assets come after native slices.
- **Launch gate interplay:** `/launching-soon` copy must match Phase 2's invite-only behaviour.
- Legal text is not rewritten here; store submission (Phase 5) may require updates (data deletion, push, camera permissions).

## 11. Next step

On approval: Phase 5 brainstorm (web app strip-down and launch readiness), the last phase of the program.
