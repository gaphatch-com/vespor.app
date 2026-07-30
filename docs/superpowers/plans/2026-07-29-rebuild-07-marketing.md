# Rebuild Plan 07 — Marketing & Public Pages

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One marketing shell (SiteHeader/SiteFooter) on all 12 public pages including a rebuilt warm-editorial home that keeps the honest `calculateBunk` demo, with every content contradiction fixed and every primary CTA driven by `getPrimaryCta()`.

**Architecture:** The 669-line inline `MarketingPage` shell dies; `/` and `/landing` render a new shared `HomePage` component built on `SiteHeader`/`SiteFooter` (which already has the mobile menu the homepage lacks). All public pages drop the dark-locked `.v2-landing` wrapper and sit on the main token system; both countdown components import the single `LAUNCH_DATE` from `lib/marketing.ts` (created by Plan 01), and `SiteHeader`/`SiteFooter` plus every in-page CTA import `getPrimaryCta()` from the same file. Content fixes (Squad tier removal, WhatsApp naming, Groq→DeepSeek, 65+ colleges drop) ship inside the same rewrites, and the waitlist form gains the optional `stream`/`college` fields the API already accepts — a UI-only change.

**Tech Stack:** Next.js 14 App Router (server components for pages, `"use client"` only where state/motion lives) · Tailwind 3.4 semantic tokens · framer-motion via `@/lib/motion` re-exports · Clerk middleware (whitelist edit only) · no new dependencies.

**Branch base:** This plan branches from **merged Plan 01** (`docs/superpowers/plans/2026-07-29-rebuild-00-contracts.md` §10). It consumes `src/lib/marketing.ts` (`LAUNCH_DATE`, `getPrimaryCta`, `WAITLIST_MODE`) and `src/lib/motion.ts` (`DUR`, `EASE`, `motion`, `useReducedMotion`) which Plan 01 creates. If those files are missing, stop — you are on the wrong base.

## Global Constraints

Copied from the spec (`docs/superpowers/specs/2026-07-29-frontend-rebuild-design.md` §10) and contracts — every task inherits these:

- **Prettier:** no semicolons, double quotes, 2-space indent, `trailingComma: es5`. Match in all code.
- **shadcn pinned to v2** (`npx shadcn@2 add <name>`) — this plan adds no new primitives.
- **No URL renames.** Clerk env routes untouched. `/landing` stays a no-redirect alias of the home page component.
- **No API route, Prisma model, or migration changes.** The waitlist change is UI-only — `stream`/`college` are already in the API's `.strict()` Zod schema (verified: `frontend/src/app/api/waitlist/route.ts` `WaitlistBody` has `stream: z.enum(["ENGINEERING", "MEDICAL", "COMMERCE", "OTHER"]).optional()` and `college: z.string().trim().max(200).optional()`). `WAITLIST_BASE` (9268) lives server-side in that route and is not touched.
- **Reduced-motion is a hard bar:** every animation path respects `prefers-reduced-motion` (CSS blocks + `useReducedMotion()`).
- **DEC-027:** never white text on the v2 orange (`--primary` dark = `20 78% 59%`, 2.88:1 vs white). Text on primary is always `text-primary-foreground`.
- **Guarded-services convention:** the app builds and runs with zero keys. `process.env.NEXT_PUBLIC_*` reads stay static property accesses; `/` only calls `auth()` when `CLERK_SECRET_KEY` exists (existing pattern, preserved).
- **Single `ConfirmDialogHost`** stays mounted in the app shell (Plan 01's file — this plan never mounts a second one; marketing pages use none).
- **Correctness bar:** `npm run lint` + `npx tsc --noEmit` (from `frontend/`) + `npm run build` clean. **There is no test suite in this repo** — targeted manual verification steps replace test cycles.
- **Motion vocabulary:** rebuilt code imports from `@/lib/motion` only — no inline `transition={{ duration: … }}` literals, no new `@keyframes`, none of the five legacy vocabularies (`v2-*`, `vespor-*`, `cr-boot`, `register-*`, ad-hoc framer).
- **Radius tokens** (contracts §5.4): in files this plan rebuilds — old `rounded-xl` → `rounded-lg`, old `rounded-2xl`/`rounded-3xl` → `rounded-xl`; the canonical card is `.panel rounded-xl` (contracts §5.5) and rebuilt surfaces never hand-roll `border bg-card shadow` combos. Any `rounded-2xl`/`rounded-3xl` remaining in rebuilt code is a review-blocking defect.
- **File ownership** (contracts §10.7/§10.8): this plan owns `src/app/page.tsx`, `landing/`, `about/`, `contact/`, `features/`, `news/`, `pricing/`, `privacy/`, `refund/`, `terms/`, `waitlist/`, `launching-soon/`, `(auth)/`, `src/components/landing/`, `legal/`, `launching-soon/`, `auth/` (minus `floating-particles.tsx`, deleted by Plan 01), `site-header.tsx`, `site-footer.tsx`, `launch-countdown.tsx`, `clerk-appearance.ts`, and `src/middleware.ts` (**only** whitelist additions). Everything else — `globals.css`, `tailwind.config.ts`, hooks, `components/ui/*`, other `components/layout/*`, `components/control/*` — is read-only.
- **Deletion law** (contracts §10): before deleting any file, `grep -rn "<basename-or-symbol>" frontend/src` — a consumer outside this plan's file list blocks the delete.
- **Never `git add -A`** — parallel sessions share the working tree. Every commit stages named files only.

### Legacy classes this plan RETAINS (contracts §5.6 requires this list)

Kept in marketing code because they are on the §5.6 "kept verbatim" list or are notebook motifs marketing still wants: `.panel`, `.glass`, `.warm-shadow-lg`, `.ember-glow`, `.serif-accent`, `.readout`, `.label-mono`, `.pressable`, `.perforation` (notebook motif — `hero-bunk-widget.tsx` on `/features`), `vespor-flap-inner` + its `@keyframes vespor-flap-flip` (the split-flap countdown on `/waitlist` and `/launching-soon` — pre-existing, not new usage, reduced-motion-safe in globals). Classes this plan **removes from its files** (they are Plan 01 deletions or neutralized no-ops): `v2-landing` wrapper usage, `v2-pulse`, `v2-rise*`, `v2-marquee-track`, `v2-card`, `v2-tilt`, `v2-spin-slow*`, `v2-floaty*`, `text-v2-gold`, `grid-field`, `scanlines`, `tick-corners`, `text-glow`, `glow-primary`, `cr-boot`.

### Deliberate calls (recorded so review doesn't relitigate)

1. **Fabricated testimonials are dropped** from the rebuilt home ("Notes from students who tried it" — three invented quotes). Pre-launch fake social proof contradicts the honest-demo positioning; the live waitlist counter is the real social proof. Not a spec line — a content call within §8's "home rebuilt".
2. **The scrolling marquee is dropped** (its animation is `v2-marquee-track`, a legacy vocabulary; its content included the "65+ colleges" claim).
3. **`HeroFloatCards` is dropped** (built entirely on `v2-floaty`/`v2-spin-slow` legacy animations + a hardcoded fake-stats card pair). The hero becomes type-led with the `.ember-glow` bloom — globals.css documents ember-glow as belonging behind the landing hero.
4. **Auth pages keep their focused admit-card shell** (no SiteHeader/SiteFooter) — Clerk flows need minimal chrome; spec §8's "every public page" is honored across the 12 marketing/content pages, and `/launching-soon` (the 12th) does gain the shell.
5. **`src/app/layout.tsx` gets a one-string metadata edit** ("Telegram bot" → "WhatsApp bot" in the site description). The file is assigned to no plan in contracts §10; the edit is scoped to that one string to avoid any collision.
6. **`src/lib/clerk-appearance.ts` needs no change** — it is in this plan's Modify list but already single-sources the Clerk appearance off CSS vars; touched only if review demands (it does not hardcode any offending content).
7. **Prose launch dates** ("August 1, 2026" in news/FAQ copy) stay literal strings — the contracts single-source only the two countdown components' `Date` constants; rewriting prose through a formatter buys hydration risk for nothing.

### CTA inventory — all 12 public pages (the "2 of 12" audit, current state quoted)

| # | Page | Current primary CTA (verbatim from current code) | Fix |
|---|---|---|---|
| 1 | `/` | `marketing-page.tsx:15-17` reimplements the flag locally: `const waitlistMode = process.env.NEXT_PUBLIC_WAITLIST_MODE !== "false"` … `const ctaHref = waitlistMode ? "/waitlist" : "/sign-up"`; header button half-hardcodes the label: `<Link href={ctaHref}>Join waitlist</Link>` (line 149) | Task 3: page deleted; `HomePage` uses `getPrimaryCta()` |
| 2 | `/landing` | Same component as `/` — same local reimplementation | Task 3: same `HomePage` |
| 3 | `/about` | `about/page.tsx:237`: `<Link href="/sign-up">` `Get started <ArrowRight className="h-4 w-4" />` — hardcoded; dead-ends into `/launching-soon` while waitlist mode is on | Task 4: `getPrimaryCta()` |
| 4 | `/contact` | No in-page primary CTA (SiteHeader/SiteFooter carry it) | Task 1 fixes the shell it inherits |
| 5 | `/features` | `features/page.tsx:174`: `<Link href="/waitlist">` `Join the waitlist <ArrowRight className="h-4 w-4" />` — hardcoded; wrong after the launch flip | Task 4: `getPrimaryCta()` |
| 6 | `/news` | `news/page.tsx:170`: `<Link href="/waitlist">` `Join the waitlist <ArrowRight className="h-4 w-4" />` — hardcoded | Task 4: `getPrimaryCta()` |
| 7 | `/pricing` | `pricing/page.tsx:101`: `<Link href="/sign-up">Get started</Link>` AND `:136`: `<Link href="/sign-up">Start free, upgrade later</Link>` — both hardcoded | Task 4: `getPrimaryCta()` on both |
| 8 | `/privacy` | No in-page CTA (LegalLayout shell) | Task 1 fixes the shell |
| 9 | `/terms` | No in-page CTA | Task 1 fixes the shell |
| 10 | `/refund` | No in-page CTA | Task 1 fixes the shell |
| 11 | `/waitlist` | Is the CTA destination itself (form) | Task 5 keeps it; shell inherits Task 1 |
| 12 | `/launching-soon` | No sign-up CTA (signed-in gate page) | Task 6 adds the shared shell |
| — | Shell: `site-header.tsx:18-20` | `const waitlistMode = process.env.NEXT_PUBLIC_WAITLIST_MODE !== "false"` / `const ctaHref = waitlistMode ? "/waitlist" : "/sign-up"` / `const ctaLabel = waitlistMode ? "Join the waitlist" : "Get started"` — honors the mode but duplicates the logic | Task 1: `getPrimaryCta()` |
| — | Shell: `site-footer.tsx:12` | `{ href: "/waitlist", label: "Join the waitlist" }` — hardcoded | Task 1: `getPrimaryCta()` |

---

### Task 1: Shared constants & chrome — `LAUNCH_DATE` into both countdowns, `getPrimaryCta()` into SiteHeader/SiteFooter, motion tokens into Reveal/JoinCta

**Files:**
- Modify: `frontend/src/components/landing/countdown-mono.tsx:1-9` (delete local `LAUNCH_DATE`)
- Modify: `frontend/src/components/shared/launch-countdown.tsx:1-8` (delete local `LAUNCH_DATE`)
- Modify: `frontend/src/components/layout/site-header.tsx:1-32, 55-78, 100-107` (CTA + radius token)
- Modify: `frontend/src/components/layout/site-footer.tsx:1-31` (CTA-aware Product column)
- Modify: `frontend/src/components/landing/reveal.tsx` (full rewrite onto `@/lib/motion`)
- Modify: `frontend/src/components/landing/join-cta.tsx:19-39, 88-105` (motion tokens; drop the infinite pulse)

**Interfaces:**
- Consumes (from Plan 01, `frontend/src/lib/marketing.ts`): `export const LAUNCH_DATE: Date` · `export function getPrimaryCta(): { label: string; href: "/waitlist" | "/sign-up" }`
- Consumes (from Plan 01, `frontend/src/lib/motion.ts`): `export const DUR: { fast: 0.15; base: 0.25; slow: 0.4 }` · `export const EASE: [number, number, number, number]` · re-exported `motion`, `useReducedMotion`
- Produces: `Reveal({ children, delay?, className?, y? })` unchanged API (Tasks 3, 4, 6 render it) · `JoinCta({ ctaHref?, ctaLabel?, showButton?, className? })` unchanged API (Tasks 3, 5 render it) · `CountdownMono({ className? })` and `LaunchCountdown({ className?, compact? })` unchanged APIs

- [ ] **Step 1: Point `countdown-mono.tsx` at the shared `LAUNCH_DATE`**

In `frontend/src/components/landing/countdown-mono.tsx`, replace:

```tsx
import { useEffect, useState } from "react"

// August 1, 2026 at 00:00 IST — matches shared/launch-countdown.tsx.
const LAUNCH_DATE = new Date("2026-08-01T00:00:00+05:30")
```

with:

```tsx
import { useEffect, useState } from "react"
import { LAUNCH_DATE } from "@/lib/marketing"
```

- [ ] **Step 2: Point `launch-countdown.tsx` at the shared `LAUNCH_DATE`**

In `frontend/src/components/shared/launch-countdown.tsx`, replace:

```tsx
import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

// August 1, 2026 at 00:00 IST (UTC+5:30)
const LAUNCH_DATE = new Date("2026-08-01T00:00:00+05:30")
```

with:

```tsx
import { useEffect, useRef, useState } from "react"
import { LAUNCH_DATE } from "@/lib/marketing"
import { cn } from "@/lib/utils"
```

- [ ] **Step 3: Verify no other hardcoded launch dates remain**

Run: `grep -rn "2026-08-01T00:00:00" frontend/src --include="*.ts" --include="*.tsx" | grep -v "lib/marketing.ts"`
Expected: no output (both local copies deleted; only `lib/marketing.ts` holds the instant).

- [ ] **Step 4: Rewrite `site-header.tsx` onto `getPrimaryCta()` (and radius token)**

Replace the module-level flag block in `frontend/src/components/layout/site-header.tsx`:

```tsx
const waitlistMode = process.env.NEXT_PUBLIC_WAITLIST_MODE !== "false"
const ctaHref = waitlistMode ? "/waitlist" : "/sign-up"
const ctaLabel = waitlistMode ? "Get started" : "Join the waitlist"
```

(Note: the actual current file reads `const ctaHref = waitlistMode ? "/waitlist" : "/sign-up"` and `const ctaLabel = waitlistMode ? "Join the waitlist" : "Get started"` — delete those three lines whatever their order.) New imports and component top:

```tsx
"use client"

import { useState } from "react"
import Link from "next/link"
import { Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/brand/logo"
import { getPrimaryCta } from "@/lib/marketing"
import { cn } from "@/lib/utils"

const navLinks = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
  { href: "/news", label: "News" },
  { href: "/contact", label: "Contact" },
]

/**
 * Shared marketing header — a floating frosted-glass island, detached from
 * the top edge (kinso-style), so the page scrolls softly behind it.
 * Collapses to a hamburger menu on mobile.
 */
export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const cta = getPrimaryCta()
```

Then replace both CTA buttons. Desktop (currently `<Link href={ctaHref}>{ctaLabel}</Link>`):

```tsx
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href={cta.href}>{cta.label}</Link>
          </Button>
```

Mobile panel (currently `<Link href={ctaHref}>{ctaLabel}</Link>`):

```tsx
            <Button asChild onClick={() => setOpen(false)}>
              <Link href={cta.href}>{cta.label}</Link>
            </Button>
```

And apply the radius token rule to the island div — replace:

```tsx
      <div className="glass warm-shadow-lg mx-auto max-w-5xl overflow-hidden rounded-2xl border border-border/60">
```

with:

```tsx
      <div className="glass warm-shadow-lg mx-auto max-w-5xl overflow-hidden rounded-xl border border-border/60">
```

- [ ] **Step 5: Rewrite `site-footer.tsx`'s waitlist link onto `getPrimaryCta()`**

In `frontend/src/components/layout/site-footer.tsx`, replace the top of the file:

```tsx
import Link from "next/link"
import { Logo } from "@/components/brand/logo"

const columns = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/pricing", label: "Pricing" },
      { href: "/#faq", label: "FAQ" },
      { href: "/news", label: "News & events" },
      { href: "/waitlist", label: "Join the waitlist" },
    ],
  },
```

with:

```tsx
import Link from "next/link"
import { Logo } from "@/components/brand/logo"
import { getPrimaryCta } from "@/lib/marketing"

const cta = getPrimaryCta()

const columns = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/pricing", label: "Pricing" },
      { href: "/#faq", label: "FAQ" },
      { href: "/news", label: "News & events" },
      { href: cta.href, label: cta.label },
    ],
  },
```

(`WAITLIST_MODE` is a build-time-inlined `NEXT_PUBLIC_` static read, so a module-level call is deterministic — same pattern the header used.)

- [ ] **Step 6: Rewrite `reveal.tsx` onto the motion contract**

Replace the entire contents of `frontend/src/components/landing/reveal.tsx` with:

```tsx
"use client"

import { type ReactNode } from "react"
import { DUR, EASE, motion, useReducedMotion } from "@/lib/motion"

interface RevealProps {
  children: ReactNode
  /** Stagger delay in seconds, for a row of cards revealing in sequence. */
  delay?: number
  className?: string
  /** Starting vertical offset in px — how far the content rises into place. */
  y?: number
}

/**
 * Scroll-triggered reveal for marketing sections — content fades and rises
 * into place once as it enters the viewport. Uses the one motion vocabulary
 * (slow reveal, single easing). Reduced-motion users get the content
 * immediately with no animation.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  y = 16,
}: RevealProps) {
  const reduce = useReducedMotion()

  if (reduce) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: DUR.slow, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}
```

- [ ] **Step 7: Retune `join-cta.tsx` — motion tokens, kill the infinite pulse**

In `frontend/src/components/landing/join-cta.tsx`, replace the framer import block:

```tsx
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  useReducedMotion,
} from "framer-motion"
```

with:

```tsx
import { animate, useMotionValue, useTransform } from "framer-motion"
import { DUR, EASE, motion, useReducedMotion } from "@/lib/motion"
```

(`animate`/`useMotionValue`/`useTransform` are not re-exported by `lib/motion` — importing them directly from framer-motion is fine; the *vocabulary* — duration + easing — must come from the tokens.)

Replace the count-up effect inside `BigCount`:

```tsx
    const controls = animate(mv, value, {
      duration: 1.2,
      ease: [0.16, 1, 0.3, 1],
    })
```

with:

```tsx
    const controls = animate(mv, value, {
      duration: DUR.slow,
      ease: EASE,
    })
```

Replace the pulsing count wrapper (an infinite decoration animation — banned):

```tsx
          <motion.span
            className="readout block py-1 text-6xl leading-none text-primary sm:text-7xl"
            animate={
              reduce ? undefined : { opacity: [1, 0.82, 1], scale: [1, 1.015, 1] }
            }
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <BigCount value={count} />
          </motion.span>
```

with:

```tsx
          <span className="readout block py-1 text-6xl leading-none text-primary sm:text-7xl">
            <BigCount value={count} />
          </span>
```

Then delete the now-unused `const reduce = useReducedMotion()` line inside `JoinCta` (the one at the top of the `JoinCta` function body — `BigCount` keeps its own).

- [ ] **Step 8: Type-check**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: clean (no errors). If `@/lib/marketing` or `@/lib/motion` is unresolved, you are not based on merged Plan 01 — stop.

- [ ] **Step 9: Manual verification**

Run: `npm run dev` (repo root). Open `http://localhost:3000/pricing` (a page already on SiteHeader/SiteFooter):
- Header CTA button reads "Join the waitlist" and links to `/waitlist` (waitlist mode is on by default).
- Footer Product column's last link reads "Join the waitlist" → `/waitlist`.
- Narrow the window below `md`: hamburger opens the mobile panel; its CTA matches.
- Open `http://localhost:3000/waitlist`: the split-flap countdown still ticks (LAUNCH_DATE import works).

- [ ] **Step 10: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/landing/countdown-mono.tsx frontend/src/components/shared/launch-countdown.tsx frontend/src/components/layout/site-header.tsx frontend/src/components/layout/site-footer.tsx frontend/src/components/landing/reveal.tsx frontend/src/components/landing/join-cta.tsx
git commit -m "feat(marketing): single LAUNCH_DATE + getPrimaryCta in shared chrome, motion tokens in Reveal/JoinCta

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 2: Rebuild `BunkCalculatorWide` — port intact, legacy vocabulary out

**Files:**
- Modify: `frontend/src/components/landing/bunk-calculator-wide.tsx` (full rewrite; the `calculateBunk` + `Gauge` wiring ports intact)

**Interfaces:**
- Consumes: `calculateBunk(attended: number, total: number, threshold?: number): BunkResult` from `@/lib/bunk-calculator` (production code, untouched) · `Gauge({ value, caption?, size? })` from `@/components/control/gauge` · `StatusLamp({ tone, label })` + `type LampTone` from `@/components/control/status-lamp`
- Produces: `BunkCalculatorWide()` — no props, same as today (Task 3's `HomePage` renders it inside `<section id="calculator">`)

- [ ] **Step 1: Rewrite the component**

Replace the entire contents of `frontend/src/components/landing/bunk-calculator-wide.tsx` with:

```tsx
"use client"

import { useRef, useState } from "react"
import { calculateBunk } from "@/lib/bunk-calculator"
import { Gauge } from "@/components/control/gauge"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"

const THRESHOLD = 75

/**
 * The landing page's wide bunk-calculator card: sliders + stat wells on the
 * left, the big live gauge on the right. Same calculateBunk + Gauge as the
 * real /attendance page, so the demo is honest — this is the site's best
 * asset and the arithmetic is production code, not a mock.
 */
export function BunkCalculatorWide() {
  const [attended, setAttended] = useState(28)
  const [total, setTotal] = useState(36)
  const card = useRef<HTMLDivElement>(null)

  // Gentle 3D pointer tilt. Skipped for reduced-motion and touch, where
  // there is no pointer to follow.
  const tiltEnabled = () =>
    typeof window !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !window.matchMedia("(pointer: coarse)").matches

  const onMove = (e: React.MouseEvent) => {
    const el = card.current
    if (!el || !tiltEnabled()) return
    const r = el.getBoundingClientRect()
    const dx = (e.clientX - r.left) / r.width - 0.5
    const dy = (e.clientY - r.top) / r.height - 0.5
    el.style.transform = `rotateY(${dx * 5}deg) rotateX(${dy * -5}deg)`
  }

  const onLeave = () => {
    const el = card.current
    if (el) el.style.transform = "rotateY(0deg) rotateX(0deg)"
  }

  const safeTotal = Math.max(total, 1)
  const safeAttended = Math.min(attended, safeTotal)
  const result = calculateBunk(safeAttended, safeTotal, THRESHOLD)
  const isSafe = result.percentage >= THRESHOLD
  const tone: LampTone = isSafe ? "safe" : "danger"

  return (
    <div style={{ perspective: "1400px" }}>
      <div
        ref={card}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        className="panel overflow-hidden rounded-xl"
        style={{ transition: "transform var(--dur-base) var(--ease-out)" }}
      >
        {/* window chrome */}
        <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-4 py-3">
          <span aria-hidden className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-tertiary/70" />
          </span>
          <span className="flex-1 text-center font-mono text-xs text-muted-foreground">
            vespor · attendance
          </span>
          <StatusLamp tone={tone} label={isSafe ? "Safe" : "At risk"} />
        </div>

        <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-2 md:items-center">
          {/* Left: sliders + stat wells */}
          <div className="space-y-6">
            <label className="block">
              <span className="mb-2 flex justify-between text-sm text-muted-foreground">
                <span>Classes attended</span>
                <span className="readout font-semibold text-foreground">
                  {safeAttended}
                </span>
              </span>
              <input
                type="range"
                min={0}
                max={safeTotal}
                value={safeAttended}
                onChange={(e) => setAttended(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-border accent-primary"
                aria-label="Classes attended"
              />
            </label>
            <label className="block">
              <span className="mb-2 flex justify-between text-sm text-muted-foreground">
                <span>Classes held</span>
                <span className="readout font-semibold text-foreground">
                  {safeTotal}
                </span>
              </span>
              <input
                type="range"
                min={5}
                max={60}
                value={total}
                onChange={(e) => setTotal(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-border accent-primary"
                aria-label="Total classes held"
              />
            </label>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-lg border border-border bg-background px-4 py-3">
                <p className="readout font-display text-2xl font-bold text-primary">
                  {isSafe ? result.canBunk : result.mustAttend}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {isSafe ? "Classes you can skip" : "Must attend to recover"}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-background px-4 py-3">
                <p className="readout font-display text-2xl font-bold">
                  {THRESHOLD}%
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  College minimum
                </p>
              </div>
            </div>
          </div>

          {/* Right: big gauge + verdict pill */}
          <div className="relative flex flex-col items-center gap-5">
            <Gauge
              value={result.percentage}
              caption="Overall attendance"
              size={220}
            />
            <span className="rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-center text-sm text-foreground">
              {isSafe ? (
                <>
                  Skip{" "}
                  <span className="font-semibold text-primary">
                    {result.canBunk}
                  </span>{" "}
                  more and stay above {THRESHOLD}%.
                </>
              ) : (
                <>
                  Attend the next{" "}
                  <span className="font-semibold text-primary">
                    {result.mustAttend}
                  </span>{" "}
                  to recover.
                </>
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
```

What changed vs the current file (for the reviewer): `v2-tilt … rounded-2xl border border-border bg-card` → `panel … rounded-xl` with a token-driven inline transition; the spinning dashed ring (`v2-spin-slow-fast`, pure decoration) is deleted; the two stat wells drop from `rounded-xl` → `rounded-lg` (size-preserving per contracts §5.4). Everything else — state, clamps, `calculateBunk` call, `Gauge`, verdict copy — is byte-identical.

- [ ] **Step 2: Type-check**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: clean.

- [ ] **Step 3: Manual verification**

With the dev server running, open `http://localhost:3000/` (still the old MarketingPage at this point — it renders `BunkCalculatorWide` in its calculator section):
- Drag "Classes attended" to 20 of 36 → lamp flips to "At risk", left well shows "Must attend to recover", pill says "Attend the next N to recover."
- Drag back to 30 of 36 → "Safe", "Classes you can skip".
- Card tilts subtly with the pointer; with macOS "Reduce motion" on (System Settings → Accessibility → Display), the tilt is inert.
- No spinning dashed ring behind the gauge.

- [ ] **Step 4: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/landing/bunk-calculator-wide.tsx
git commit -m "refactor(marketing): bunk demo card onto panel voice + motion tokens, decoration ring out

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 3: The rebuilt home — shared `HomePage` on SiteHeader/SiteFooter; MarketingPage dies

**Files:**
- Create: `frontend/src/components/landing/home-page.tsx`
- Modify: `frontend/src/app/page.tsx` (all 15 lines)
- Modify: `frontend/src/app/landing/page.tsx` (all 7 lines)
- Delete: `frontend/src/components/landing/marketing-page.tsx` (the 669-line duplicate shell)
- Delete: `frontend/src/components/landing/hero-float-cards.tsx` (only consumer is marketing-page; built on `v2-floaty`)
- Delete: `frontend/src/components/landing/bunk-instrument.tsx` (spec §5.4 dead weight; zero consumers — grep-verified 2026-07-29)

**Interfaces:**
- Consumes: `getPrimaryCta()` from `@/lib/marketing` · `BunkCalculatorWide` (Task 2) · `Reveal`, `JoinCta`, `CountdownMono`, `WaitlistCount` (Task 1 shapes) · `SiteHeader`/`SiteFooter` (Task 1)
- Produces: `export function HomePage()` — no props; rendered by both `/` and `/landing`. Anchors `#calculator` and `#faq` exist on it (SiteHeader links `/#faq`; the hero links `#calculator`).

- [ ] **Step 1: Create `frontend/src/components/landing/home-page.tsx`**

```tsx
import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { BunkCalculatorWide } from "@/components/landing/bunk-calculator-wide"
import { CountdownMono } from "@/components/landing/countdown-mono"
import { JoinCta } from "@/components/landing/join-cta"
import { Reveal } from "@/components/landing/reveal"
import { WaitlistCount } from "@/components/landing/waitlist-count"
import { getPrimaryCta } from "@/lib/marketing"

// The one home page, shared by "/" (auth-aware) and "/landing" (no-redirect
// preview alias). Warm editorial: paper surfaces, Bricolage display with one
// Instrument Serif accent per heading, JetBrains mono eyebrows, orange as
// warmth. Built on the shared SiteHeader/SiteFooter shell — the old inline
// 669-line MarketingPage shell (and its phantom Squad tier, 65+ colleges
// claim, and marquee) is gone.

const steps = [
  {
    n: "01",
    title: "Add your subjects",
    body: "Set up each course once — notes, files and deadlines organize themselves underneath it.",
  },
  {
    n: "02",
    title: "Log a class in seconds",
    body: "Mark attendance as you go. Vespor tracks the running percentage against your college's minimum.",
  },
  {
    n: "03",
    title: "Let it do the math",
    body: "See exactly how many classes you can skip, and let AI turn your notes into flashcards before the exam.",
  },
]

const features = [
  {
    title: "Subject library",
    body: "Every course as its own hub — notes, files and links, organized by subject instead of six apps.",
    wide: true,
  },
  {
    title: "Bunk calculator",
    body: "See instantly how many classes you can safely skip — live against your college's minimum.",
  },
  {
    title: "AI study tools",
    body: "Flashcards and quizzes from your own notes in seconds — not a blank prompt box.",
  },
  {
    title: "Marks & CGPA",
    body: "Your real grades on your own college's scale — not a guess.",
  },
  {
    title: "Community library",
    body: "Verified notes and past-year papers from seniors and classmates at your own college — your library starts the moment you type your college's name.",
    wide: true,
  },
]

const freePerks = [
  "Up to 5 subjects",
  "Notes, files & tasks",
  "Attendance + bunk calculator",
  "3 AI generations / day",
  "1 GB storage",
]

const proPerks = [
  "Unlimited subjects",
  "Unlimited AI flashcards & quizzes",
  "Unlimited marks, grades & CGPA history",
  "Upload to the community",
  "10 GB storage",
]

const faqs = [
  {
    q: "Is Vespor free?",
    a: "Yes — the Free plan covers subjects, notes, files, tasks and the bunk calculator, forever. Student Pro (₹99/mo) adds unlimited AI tools, full marks history and community uploads.",
  },
  {
    q: "How does the bunk calculator work?",
    a: "You mark attendance per subject; Vespor tracks your running percentage against your college's minimum (75% by default, adjustable per subject) and tells you exactly how many classes you can still skip — or how many you need to attend to recover.",
  },
  {
    q: "Which colleges does it support?",
    a: "Any college. You type your college's name when you set up your account, and your community library organizes itself around it from day one — no preset list to wait for.",
  },
  {
    q: "When does it launch?",
    a: "Beta opens August 1, 2026. Waitlist members get in first, with free Student Pro during the beta.",
  },
]

const eyebrow =
  "font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground"

export function HomePage() {
  const cta = getPrimaryCta()

  return (
    <main className="relative flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="ember-glow pointer-events-none absolute inset-x-0 top-0 h-[480px]"
        />
        <div className="relative mx-auto max-w-4xl px-4 pb-20 pt-16 text-center sm:px-6 sm:pb-28 sm:pt-24">
          <p className={`justify-center ${eyebrow} flex items-center gap-2`}>
            For India&rsquo;s college students — beta opens Aug 1
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl font-display text-5xl font-extrabold leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
            Know exactly when you can{" "}
            <em className="serif-accent">skip class.</em>
          </h1>
          <p className="mx-auto mt-7 max-w-md text-base text-muted-foreground sm:text-lg">
            Notes, files, deadlines and attendance — out of six apps and a
            dozen WhatsApp groups, into one calm place that shows you where
            you stand.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="rounded-full px-7">
              <Link href={cta.href}>{cta.label}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full border-border px-7"
            >
              <a href="#calculator">Try the calculator</a>
            </Button>
          </div>

          <p className="mt-6 font-mono text-xs text-muted-foreground">
            <span className="text-muted-foreground/70">launch in</span>{" "}
            <CountdownMono className="text-foreground" />
            <WaitlistCount className="ml-3 border-l border-border pl-3 text-muted-foreground" />
          </p>
        </div>
      </section>

      {/* ── Bunk calculator — the honest demo ──────────────────── */}
      <section id="calculator" className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(01) — Live demo</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              The <em className="serif-accent">bunk</em> calculator.
            </h2>
            <p className="mt-3 max-w-lg text-muted-foreground">
              This is the real thing, live — the same production math the app
              runs. Drag the sliders and watch your margin against the 75%
              minimum.
            </p>
          </Reveal>
          <div className="mt-10">
            <BunkCalculatorWide />
          </div>
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────────── */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(02) — How it works</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Three steps from <em className="serif-accent">scattered</em> to
              organized.
            </h2>
          </Reveal>
          <div className="mt-12 divide-y divide-border border-t border-border">
            {steps.map((s) => (
              <Reveal key={s.n}>
                <div className="grid gap-4 py-8 sm:grid-cols-[auto_1fr_1.4fr] sm:items-baseline sm:gap-10">
                  <span className="font-display text-3xl font-bold text-primary">
                    {s.n}
                  </span>
                  <h3 className="font-display text-lg font-semibold">
                    {s.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────────── */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(03) — Features</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need{" "}
              <em className="serif-accent">for the term.</em>
            </h2>
            <p className="mt-3 max-w-lg text-muted-foreground">
              Nothing to configure — ready the moment you add your first
              subject.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {features.map((f) => (
              <Reveal
                key={f.title}
                className={f.wide ? "md:col-span-2" : undefined}
              >
                <div className="panel h-full rounded-xl p-6">
                  <h3 className="font-display text-lg font-semibold">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <p className="mt-8 text-sm text-muted-foreground">
              Want the live demos?{" "}
              <Link
                href="/features"
                className="font-medium text-primary underline underline-offset-2"
              >
                Try two of them on the features page
              </Link>
              .
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── Pricing (Free + Student Pro — the only two tiers) ──── */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(04) — Pricing</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Simple, <em className="serif-accent">student-priced.</em>
            </h2>
            <p className="mt-3 text-muted-foreground">
              Start free, forever. Upgrade when you want unlimited AI.
            </p>
          </Reveal>

          <div className="mx-auto mt-12 grid max-w-3xl gap-5 sm:grid-cols-2">
            <Reveal>
              <div className="panel flex h-full flex-col rounded-xl p-7">
                <h3 className="font-display text-lg font-semibold">Free</h3>
                <p className="mt-3 font-display text-4xl font-extrabold">
                  ₹0
                  <span className="ml-1 text-sm font-medium text-muted-foreground">
                    / forever
                  </span>
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Everything to survive the term.
                </p>
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {freePerks.map((p) => (
                    <li key={p} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  variant="outline"
                  className="mt-7 w-full rounded-full border-border"
                >
                  <Link href={cta.href}>{cta.label}</Link>
                </Button>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="h-full rounded-xl ring-1 ring-primary/30">
                <div className="panel flex h-full flex-col rounded-xl p-7">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-semibold">
                      Student Pro
                    </h3>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-primary">
                      Most popular
                    </span>
                  </div>
                  <p className="mt-3 font-display text-4xl font-extrabold">
                    ₹99
                    <span className="ml-1 text-sm font-medium text-muted-foreground">
                      / month
                    </span>
                  </p>
                  <p className="mt-2 text-sm text-primary">
                    or ₹799 / year — save 33%
                  </p>
                  <ul className="mt-6 flex-1 space-y-3 text-sm">
                    {proPerks.map((p) => (
                      <li key={p} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                  <Button asChild className="mt-7 w-full rounded-full">
                    <Link href={cta.href}>{cta.label}</Link>
                  </Button>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal>
            <p className="mt-8 text-center text-sm text-muted-foreground">
              <Link
                href="/pricing"
                className="font-medium text-primary underline underline-offset-2"
              >
                Compare plans in full
              </Link>
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────── */}
      <section id="faq" className="border-t border-border">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(05) — FAQ</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Questions, <em className="serif-accent">answered.</em>
            </h2>
          </Reveal>
          <div className="mt-10 divide-y divide-border border-t border-border">
            {faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display font-semibold">
                  {f.q}
                  <span
                    aria-hidden
                    className="text-primary transition-transform group-open:rotate-45"
                    style={{
                      transition:
                        "transform var(--dur-fast) var(--ease-out)",
                    }}
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA — the live counter is the social proof ───── */}
      <section className="safe-bottom border-t border-border">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-24">
          <Reveal>
            <JoinCta ctaHref={cta.href} ctaLabel={cta.label} />
            <p className="mx-auto mt-4 max-w-lg text-sm text-muted-foreground">
              Opens August 1, 2026 — <CountdownMono />. First through the
              door get free Student Pro during the beta.
            </p>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
```

Content-fix checklist baked into this file (reviewer: verify each): no Squad ₹69 tier (Free + Pro only) · no "65+ colleges" anywhere (features card and FAQ answer rewritten to the DEC-037 type-your-college reality) · no marquee · no fabricated testimonials · no `v2-*`/legacy classes · CTA via `getPrimaryCta()` in all four spots (hero, both pricing cards, JoinCta) · `#calculator` and `#faq` anchors present.

- [ ] **Step 2: Rewire `frontend/src/app/page.tsx`**

Replace the entire file with:

```tsx
import { redirect } from "next/navigation"
import { auth } from "@clerk/nextjs/server"
import { HomePage } from "@/components/landing/home-page"

// Auth-aware root: signed-in users go to the launching-soon countdown;
// everyone else sees the home page. auth() only runs once Clerk keys are
// configured. The page itself lives in components/landing/home-page so
// /landing can render it without the redirect.
export default async function Home() {
  if (process.env.CLERK_SECRET_KEY) {
    const { userId } = await auth()
    if (userId) redirect("/launching-soon")
  }
  return <HomePage />
}
```

- [ ] **Step 3: Rewire `frontend/src/app/landing/page.tsx`**

Replace the entire file with:

```tsx
import { HomePage } from "@/components/landing/home-page"

// Always shows the home page — no auth redirect — so /landing works as a
// stable preview URL even while signed in.
export default function LandingPage() {
  return <HomePage />
}
```

- [ ] **Step 4: Delete the dead files (deletion law — grep first)**

Run each grep; expected output for each is ONLY the file itself and the two pages rewired in Steps 2–3 (which no longer import it after this task):

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
grep -rn "marketing-page\|MarketingPage" frontend/src
# expected: no hits outside frontend/src/components/landing/marketing-page.tsx
grep -rn "hero-float-cards\|HeroFloatCards" frontend/src
# expected: no hits outside frontend/src/components/landing/hero-float-cards.tsx
grep -rn "bunk-instrument\|BunkInstrument" frontend/src
# expected: no hits outside frontend/src/components/landing/bunk-instrument.tsx
```

If clean, delete:

```bash
git rm frontend/src/components/landing/marketing-page.tsx frontend/src/components/landing/hero-float-cards.tsx frontend/src/components/landing/bunk-instrument.tsx
```

If any grep shows an outside consumer: do NOT delete that file; note it in `docs/project-space/` and continue.

- [ ] **Step 5: Type-check**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: clean.

- [ ] **Step 6: Manual verification**

Dev server, open `http://localhost:3000/`:
- SiteHeader island renders (Features/Pricing/FAQ/News/Contact links + "Join the waitlist" CTA); below `md` the hamburger menu works — **the homepage finally has a mobile menu**.
- Hero: serif-italic "skip class." accent in orange; countdown ticking; "N already in line" appears once the count loads.
- `#calculator` anchor scrolls to the live demo; sliders drive the gauge (production `calculateBunk`).
- No Squad tier, no "65+ colleges", no marquee, no testimonials anywhere on the page (Cmd-F the rendered page for "Squad", "65", "Priya" — zero hits).
- Header "FAQ" link (`/#faq`) lands on the FAQ section.
- `http://localhost:3000/landing` renders the identical page.
- SiteFooter present at the bottom of both.

- [ ] **Step 7: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/landing/home-page.tsx frontend/src/app/page.tsx frontend/src/app/landing/page.tsx
git commit -m "feat(marketing): warm-editorial home on the shared shell; 669-line MarketingPage deleted

Kills the duplicate inline shell (and with it the phantom Squad tier, the
65+ colleges claim, the marquee and the fabricated testimonials). Keeps the
honest calculateBunk demo. / and /landing share one HomePage.

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 4: Content fixes across the standing pages — CTAs, WhatsApp naming, DeepSeek, DEC-037

**Files:**
- Modify: `frontend/src/app/about/page.tsx:16-20, 49-70, 74, 100-116, 226-243`
- Modify: `frontend/src/app/pricing/page.tsx:25-35, 56-58, 100-102, 135-137`
- Modify: `frontend/src/app/features/page.tsx:54, 162-180`
- Modify: `frontend/src/app/news/page.tsx:46-52, 102-104, 157-175`
- Modify: `frontend/src/app/contact/page.tsx:34, 73-84`
- Modify: `frontend/src/app/privacy/page.tsx:69-76`
- Modify: `frontend/src/app/layout.tsx:46-49` (one metadata string — see Deliberate call 5)

**Interfaces:**
- Consumes: `getPrimaryCta(): { label: string; href: "/waitlist" | "/sign-up" }` from `@/lib/marketing`
- Produces: nothing consumed by later tasks — pure content/CTA corrections.

- [ ] **Step 1: `about/page.tsx` — WhatsApp naming + CTA + drop `v2-landing`**

Metadata (lines 16-20) — replace:

```tsx
export const metadata: Metadata = {
  title: "About · Vespor",
  description:
    "Vespor is the academic second brain for college students — organization, attendance intelligence, AI study tools, a college community, and a Telegram bot, in one place.",
}
```

with:

```tsx
export const metadata: Metadata = {
  title: "About · Vespor",
  description:
    "Vespor is the academic second brain for college students — organization, attendance intelligence, AI study tools, a college community, and a WhatsApp bot, in one place.",
}
```

Imports — the `Send` icon loses its consumer; replace the lucide import block:

```tsx
import {
  ArrowRight,
  CalendarCheck,
  Quote,
  Send,
  Sparkles,
  Users,
} from "lucide-react"
```

with:

```tsx
import {
  ArrowRight,
  CalendarCheck,
  MessageCircle,
  Quote,
  Sparkles,
  Users,
} from "lucide-react"
```

Add below the existing imports (after the `Reveal` import):

```tsx
import { getPrimaryCta } from "@/lib/marketing"
```

Differentiator card — replace:

```tsx
  {
    icon: Send,
    title: "Telegram bot",
    body: "Save a note, ask the AI, or check a bunk count entirely from Telegram — nothing to install. A genuine distribution edge in India.",
  },
```

with:

```tsx
  {
    icon: MessageCircle,
    title: "WhatsApp bot",
    body: "Save a note, ask the AI, or check a bunk count entirely from WhatsApp — nothing to install. A genuine distribution edge in India.",
  },
```

Prose in "What Vespor is" — replace:

```tsx
              , and a{" "}
              <strong className="text-foreground">
                Telegram-native interface
              </strong>
              .
```

with:

```tsx
              , and a{" "}
              <strong className="text-foreground">
                WhatsApp-native interface
              </strong>
              .
```

Shell — replace:

```tsx
    <main className="v2-landing relative flex min-h-screen flex-col bg-surface text-foreground">
```

with:

```tsx
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
```

CTA — the component is a server component; add `const cta = getPrimaryCta()` as the first line of `AboutPage`'s body:

```tsx
export default function AboutPage() {
  const cta = getPrimaryCta()
  return (
```

then replace the hardcoded button:

```tsx
            <Button asChild size="lg" className="mt-8">
              <Link href="/sign-up">
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
```

with:

```tsx
            <Button asChild size="lg" className="mt-8">
              <Link href={cta.href}>
                {cta.label} <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
```

- [ ] **Step 2: `pricing/page.tsx` — WhatsApp naming + both CTAs + drop `v2-landing`**

Add the import after the `Reveal` import:

```tsx
import { getPrimaryCta } from "@/lib/marketing"
```

Replace the pro perk (and its stale comment):

```tsx
  "10 GB storage",
  // Listed separately below as upcoming, not as a perk you get today: both
  // bots are built but need Meta / BotFather approval before they answer.
  "Telegram + WhatsApp bot — coming next",
]
```

with:

```tsx
  "10 GB storage",
  // Shown as upcoming, not as a perk you get today: the bot is built but
  // needs Meta Business approval before it can answer anyone.
  "WhatsApp bot — coming next",
]
```

Component top — replace:

```tsx
export default function PricingPage() {
  return (
    <main className="v2-landing relative flex min-h-screen flex-col bg-surface text-foreground">
```

with:

```tsx
export default function PricingPage() {
  const cta = getPrimaryCta()
  return (
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
```

Free-tier CTA — replace:

```tsx
              <Button asChild variant="secondary" className="mt-6">
                <Link href="/sign-up">Get started</Link>
              </Button>
```

with:

```tsx
              <Button asChild variant="secondary" className="mt-6">
                <Link href={cta.href}>{cta.label}</Link>
              </Button>
```

Pro-tier CTA — replace:

```tsx
                <Button asChild className="mt-6">
                  <Link href="/sign-up">Start free, upgrade later</Link>
                </Button>
```

with:

```tsx
                <Button asChild className="mt-6">
                  <Link href={cta.href}>{cta.label}</Link>
                </Button>
```

- [ ] **Step 3: `features/page.tsx` — CTA + drop `v2-landing`**

Add the import after the `FlashcardDemo` import:

```tsx
import { getPrimaryCta } from "@/lib/marketing"
```

Component top — replace:

```tsx
export default function FeaturesPage() {
  return (
    <main className="v2-landing relative flex min-h-screen flex-col bg-surface text-foreground">
```

with:

```tsx
export default function FeaturesPage() {
  const cta = getPrimaryCta()
  return (
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
```

CTA — replace:

```tsx
            <Button asChild size="lg" className="mt-8">
              <Link href="/waitlist">
                Join the waitlist <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
```

with:

```tsx
            <Button asChild size="lg" className="mt-8">
              <Link href={cta.href}>
                {cta.label} <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
```

(The page's WhatsApp-bot card already says WhatsApp — no naming change needed here.)

- [ ] **Step 4: `news/page.tsx` — CTA + retire the 65-universities item + drop `v2-landing`**

Add the import after the `Reveal` import:

```tsx
import { getPrimaryCta } from "@/lib/marketing"
```

Replace the stale seeded-universities news item (DEC-037 — universities are no longer seeded; rows are created from what students type):

```tsx
  {
    date: "Jun 2026",
    tag: "Community",
    title: "65 universities seeded into the community library",
    body: "Past-year papers and senior notes are being organized by college so your library feels like home from day one.",
  },
```

with:

```tsx
  {
    date: "Jun 2026",
    tag: "Community",
    title: "Community libraries organize around your college",
    body: "Type your college's name when you join and its library is created on the spot — past-year papers and senior notes organized around it from day one.",
  },
```

Component top — replace:

```tsx
export default function NewsPage() {
  return (
    <main className="v2-landing relative flex min-h-screen flex-col bg-surface text-foreground">
```

with:

```tsx
export default function NewsPage() {
  const cta = getPrimaryCta()
  return (
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
```

CTA — replace:

```tsx
              <Button asChild className="mt-5">
                <Link href="/waitlist">
                  Join the waitlist <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
```

with:

```tsx
              <Button asChild className="mt-5">
                <Link href={cta.href}>
                  {cta.label} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
```

- [ ] **Step 5: `contact/page.tsx` — Telegram card → WhatsApp + drop `v2-landing`**

Replace:

```tsx
    <main className="v2-landing relative flex min-h-screen flex-col bg-surface text-foreground">
```

with:

```tsx
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
```

Replace the channel card:

```tsx
              <div>
                <p className="font-medium text-foreground">Telegram</p>
                <p className="text-sm text-muted-foreground">
                  Chat support coming soon with the Vespor bot.
                </p>
              </div>
```

with:

```tsx
              <div>
                <p className="font-medium text-foreground">WhatsApp</p>
                <p className="text-sm text-muted-foreground">
                  Chat support coming soon with the Vespor WhatsApp bot.
                </p>
              </div>
```

- [ ] **Step 6: `privacy/page.tsx` — Groq → DeepSeek**

Replace:

```tsx
          We use a small set of trusted processors to run Vespor: Clerk
          (authentication), Supabase (database and file storage), Groq (AI
          generation), Stripe and Razorpay (payments), Resend (email), and
```

with:

```tsx
          We use a small set of trusted processors to run Vespor: Clerk
          (authentication), Supabase (database and file storage), DeepSeek (AI
          generation), Stripe and Razorpay (payments), Resend (email), and
```

- [ ] **Step 7: `src/app/layout.tsx` — site description, one string only**

Replace:

```tsx
  description:
    "Notes, attendance tracking, AI study tools, and a Telegram bot — all in one platform. Built for Indian college students.",
```

with:

```tsx
  description:
    "Notes, attendance tracking, AI study tools, and a WhatsApp bot — all in one platform. Built for Indian college students.",
```

Touch nothing else in this file (it is unassigned in the contracts ownership map — this edit is deliberately one string).

- [ ] **Step 8: Sweep for stragglers**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
grep -rn "Telegram" frontend/src/app/about frontend/src/app/contact frontend/src/app/pricing frontend/src/app/features frontend/src/app/news frontend/src/app/layout.tsx frontend/src/components/landing frontend/src/components/layout/site-header.tsx frontend/src/components/layout/site-footer.tsx
# expected: no hits
grep -rn "65+\|65 universities\|Groq" frontend/src/app frontend/src/components/landing
# expected: no hits
grep -rn "v2-landing" frontend/src/app/about frontend/src/app/contact frontend/src/app/pricing frontend/src/app/features frontend/src/app/news
# expected: no hits
```

(Settings/app-side Telegram linking flows are out of scope per spec §9 — the grep is scoped to marketing surfaces on purpose.)

- [ ] **Step 9: Type-check**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: clean.

- [ ] **Step 10: Manual verification**

Dev server:
- `http://localhost:3000/about` — CTA button reads "Join the waitlist" → `/waitlist`; differentiator card says "WhatsApp bot"; no "Telegram" anywhere on the page.
- `http://localhost:3000/pricing` — both tier buttons read "Join the waitlist" → `/waitlist`; Pro perks list "WhatsApp bot — coming next".
- `http://localhost:3000/features` and `/news` — final CTA reads "Join the waitlist"; news has no "65 universities" item.
- `http://localhost:3000/contact` — channel card says WhatsApp.
- `http://localhost:3000/privacy` — third-party section names DeepSeek, not Groq.

- [ ] **Step 11: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/app/about/page.tsx frontend/src/app/pricing/page.tsx frontend/src/app/features/page.tsx frontend/src/app/news/page.tsx frontend/src/app/contact/page.tsx frontend/src/app/privacy/page.tsx frontend/src/app/layout.tsx
git commit -m "fix(marketing): getPrimaryCta on every in-page CTA; WhatsApp naming; Groq→DeepSeek; DEC-037 college copy

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 5: Waitlist form — optional `stream`/`college`, keeping `?ref`/honeypot intact

**Files:**
- Modify: `frontend/src/app/waitlist/page.tsx:22-56, 59, 117-175`

**Interfaces:**
- Consumes: `POST /api/waitlist` accepting `{ email, source?, website?, stream?, college? }` where `stream ∈ "ENGINEERING" | "MEDICAL" | "COMMERCE" | "OTHER"` (verified in the route's `.strict()` `WaitlistBody` — UI-only change, the API is untouched)
- Produces: nothing consumed elsewhere.

- [ ] **Step 1: Add state and extend the submit body**

In `frontend/src/app/waitlist/page.tsx`, replace the state block:

```tsx
export default function WaitlistPage() {
  const [email, setEmail] = useState("")
  const [website, setWebsite] = useState("") // honeypot
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [token, setToken] = useState<number | null>(null)
```

with:

```tsx
type WaitlistStream = "" | "ENGINEERING" | "MEDICAL" | "COMMERCE" | "OTHER"

const streamOptions: { value: WaitlistStream; label: string }[] = [
  { value: "", label: "Your stream (optional)" },
  { value: "ENGINEERING", label: "Engineering" },
  { value: "MEDICAL", label: "Medical" },
  { value: "COMMERCE", label: "Commerce" },
  { value: "OTHER", label: "Other" },
]

export default function WaitlistPage() {
  const [email, setEmail] = useState("")
  const [stream, setStream] = useState<WaitlistStream>("")
  const [college, setCollege] = useState("")
  const [website, setWebsite] = useState("") // honeypot
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [token, setToken] = useState<number | null>(null)
```

Then replace the fetch body (the `?ref` → `source` attribution and honeypot stay exactly as they are):

```tsx
      const source =
        new URLSearchParams(window.location.search).get("ref") || undefined
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, website }),
      })
```

with:

```tsx
      const source =
        new URLSearchParams(window.location.search).get("ref") || undefined
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          source,
          website,
          ...(stream ? { stream } : {}),
          ...(college.trim() ? { college: college.trim() } : {}),
        }),
      })
```

(Omitting empty values matters: the schema is `.strict()` with `stream` as an enum — sending `stream: ""` would 400.)

- [ ] **Step 2: Drop the `v2-landing` wrapper**

Replace:

```tsx
    <main className="v2-landing relative flex min-h-screen flex-col bg-surface text-foreground">
```

with:

```tsx
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
```

- [ ] **Step 3: Add the optional fields to the form**

Inside the `<form>` (the not-yet-submitted branch), directly after the closing `</p>` of the "press Enter … No spam" hint and before the honeypot input, insert:

```tsx
                  <div className="mt-5 grid gap-3 border-t border-border pt-5 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">
                        Stream
                      </span>
                      <select
                        value={stream}
                        onChange={(e) =>
                          setStream(e.target.value as WaitlistStream)
                        }
                        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      >
                        {streamOptions.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">
                        College
                      </span>
                      <input
                        type="text"
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        placeholder="Your college (optional)"
                        maxLength={200}
                        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground/50 focus-visible:ring-1 focus-visible:ring-ring"
                      />
                    </label>
                  </div>
```

The honeypot input block below it stays byte-identical (hidden, `tabIndex={-1}`, `aria-hidden`).

- [ ] **Step 4: Type-check**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: clean.

- [ ] **Step 5: Manual verification**

Dev server, open `http://localhost:3000/waitlist?ref=plan07-test`:
- Form shows the big email question plus the two quiet optional fields.
- DevTools → Network. Submit with email only → POST body is `{"email":"…","source":"plan07-test","website":""}` — no `stream`/`college` keys. Response 200, "You're #N in line" renders.
- Reload, submit again with stream "Engineering" and college "IIT Madras" → body includes `"stream":"ENGINEERING","college":"IIT Madras"`. Response 200 (the API upserts idempotently on email).
- The honeypot input is still invisible and keyboard-skipped (Tab from College goes to the submit button).

- [ ] **Step 6: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/app/waitlist/page.tsx
git commit -m "feat(waitlist): optional stream/college fields (API already accepts them); ref+honeypot kept

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 6: Shell cleanup — launching-soon joins the shared shell; dead classes out of auth + legal

**Files:**
- Modify: `frontend/src/app/launching-soon/page.tsx` (full rewrite — shared shell + dead classes out)
- Modify: `frontend/src/app/(auth)/layout.tsx:7-11` (remove neutralized decoration div)
- Modify: `frontend/src/components/auth/admit-card.tsx:10-14, 46-53, 68-71` (dead classes → serif accent; canonical card radius)
- Modify: `frontend/src/components/legal/legal-layout.tsx:35, 39-44, 67` (drop `v2-landing`, decoration div, `tick-corners`; canonical radius)

**Interfaces:**
- Consumes: `SiteHeader`/`SiteFooter` (Task 1) · `LaunchCountdown` (Task 1) · `Panel`/`StatusLamp` from `@/components/control/*` (read-only, unchanged) · `LaunchActions` (unchanged)
- Produces: `AdmitCard` keeps its exact props (`kicker`, `stamp`, `serial`, `title`, `accent`, `subtitle`, `children`) so `sign-in`/`sign-up` pages need no edits · `LegalLayout`/`LegalSection`/`SUPPORT_EMAIL` exports unchanged (privacy/terms/refund keep working).

Background: Plan 01 deletes the neutralized classes `.grid-field`, `.scanlines`, `.tick-corners`, `.text-glow`, `.glow-primary`, `.cr-boot` from `globals.css`. They are already visual no-ops; this task removes the references from this plan's files so the markup stops naming dead classes.

- [ ] **Step 1: Rewrite `frontend/src/app/launching-soon/page.tsx`**

Replace the entire file with:

```tsx
"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { LaunchActions } from "@/components/launching-soon/launch-actions"
import { LaunchCountdown } from "@/components/shared/launch-countdown"

// Clerk hooks would crash the page if auth isn't configured, so the sign-out /
// admin controls are gated behind this guard (same convention as the rest of
// the app). Without Clerk, the page still renders — it just offers "Back home".
const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

export default function LaunchingSoonPage() {
  return (
    <main className="relative flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      <section className="relative flex flex-1 items-center justify-center px-4 py-16">
        <div
          aria-hidden
          className="ember-glow pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        />
        <div className="relative mx-auto w-full max-w-lg">
          <Panel title="Launching soon" bodyClassName="p-8 sm:p-10">
            <div className="flex flex-col items-center text-center">
              <Logo size={44} showWordmark={false} />

              <StatusLamp tone="warn" label="Opening soon" className="mt-5" />

              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Launching <em className="serif-accent">August 1, 2026</em>
              </h1>

              <p className="mt-2 text-sm text-muted-foreground">
                We&rsquo;re putting the final touches on your academic second
                brain.
              </p>

              <LaunchCountdown className="mt-8" />

              <p className="label-mono mt-8">
                YOU&rsquo;RE ON THE LIST // WE&rsquo;LL NOTIFY YOU
              </p>

              {clerkConfigured ? (
                <LaunchActions />
              ) : (
                <div className="mt-6 flex w-full flex-col items-center gap-3">
                  <Button
                    asChild
                    variant="outline"
                    className="pressable w-full"
                  >
                    <Link href="/">
                      Back to home <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </Panel>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
```

(Changes: SiteHeader/SiteFooter added — the 12th public page joins the one shell; `grid-field scanlines` div → the sanctioned `ember-glow`; `cr-boot` and `text-glow` removed; the date accent becomes the page's one serif accent.)

- [ ] **Step 2: Clean `frontend/src/app/(auth)/layout.tsx`**

Replace the entire file with:

```tsx
import Link from "next/link"
import { type ReactNode } from "react"
import { Logo } from "@/components/brand/logo"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-8 p-6 text-foreground">
      <Link href="/" className="relative z-10 flex items-center gap-3">
        <Logo size={44} textClassName="text-2xl" />
      </Link>
      {children}
    </main>
  )
}
```

(The only change: the `grid-field scanlines` decoration div is gone. Auth keeps its focused shell — Deliberate call 4.)

- [ ] **Step 3: Clean `frontend/src/components/auth/admit-card.tsx`**

Three edits. First, delete the ambient-glow div — replace:

```tsx
    <div className="relative w-full max-w-md">
      {/* Ambient phosphor glow behind the terminal */}
      <div
        aria-hidden
        className="glow-primary pointer-events-none absolute -inset-6 -z-10 rounded-[28px] opacity-60 blur-2xl"
      />

      <div className="panel tick-corners relative overflow-hidden rounded-md">
```

with:

```tsx
    <div className="relative w-full max-w-md">
      <div className="panel relative overflow-hidden rounded-xl">
```

Second, the accent — replace:

```tsx
          <h1 className="mt-5 font-display text-[26px] font-bold leading-tight tracking-tight text-foreground">
            {title}{" "}
            <span className="text-glow text-primary">{accent}</span>
          </h1>
```

with:

```tsx
          <h1 className="mt-5 font-display text-[26px] font-bold leading-tight tracking-tight text-foreground">
            {title} <em className="serif-accent">{accent}</em>
          </h1>
```

Third, update the stale doc comment — replace:

```tsx
 * Copy here is sentence case, per the Ember rule that uppercase micro-eyebrows
 * are landing-class only. The `glow-primary`/`tick-corners`/`text-glow` classes
 * below are leftovers from the retired Control Room pass and are CSS no-ops —
 * they render nothing and are left dead deliberately.
```

with:

```tsx
 * Copy here is sentence case, per the Ember rule that uppercase micro-eyebrows
 * are landing-class only. The accent word renders as the page's one Instrument
 * Serif italic — the same editorial signature as the marketing pages.
```

- [ ] **Step 4: Clean `frontend/src/components/legal/legal-layout.tsx`**

Replace the main wrapper:

```tsx
    <main className="v2-landing relative flex min-h-screen flex-col bg-background text-foreground">
```

with:

```tsx
    <main className="relative flex min-h-screen flex-col bg-background text-foreground">
```

Delete the decoration div — replace:

```tsx
      {/* Hero — document header */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="grid-field scanlines pointer-events-none absolute inset-0 opacity-70"
        />
        <div className="safe-top relative mx-auto w-full max-w-3xl px-4 pb-8 pt-16 sm:px-6">
```

with:

```tsx
      {/* Hero — document header */}
      <section className="relative overflow-hidden">
        <div className="safe-top relative mx-auto w-full max-w-3xl px-4 pb-8 pt-16 sm:px-6">
```

And the document panel — replace:

```tsx
            <div className="panel tick-corners rounded-md p-6 sm:p-8">
```

with:

```tsx
            <div className="panel rounded-xl p-6 sm:p-8">
```

- [ ] **Step 5: Verify no dead-class references remain in this plan's files**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
grep -rn "grid-field\|scanlines\|tick-corners\|text-glow\|glow-primary\|cr-boot\|v2-landing\|v2-" frontend/src/app/page.tsx frontend/src/app/landing frontend/src/app/about frontend/src/app/contact frontend/src/app/features frontend/src/app/news frontend/src/app/pricing frontend/src/app/privacy frontend/src/app/refund frontend/src/app/terms frontend/src/app/waitlist frontend/src/app/launching-soon "frontend/src/app/(auth)" frontend/src/components/landing frontend/src/components/legal frontend/src/components/launching-soon frontend/src/components/auth frontend/src/components/layout/site-header.tsx frontend/src/components/layout/site-footer.tsx
```

Expected: no output. (`vespor-flap-inner` in `components/shared/launch-countdown.tsx` is outside this grep and retained by design — see the retention list.)

- [ ] **Step 6: Type-check**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: clean.

- [ ] **Step 7: Manual verification**

Dev server:
- `http://localhost:3000/launching-soon` — SiteHeader on top, SiteFooter below, the countdown panel centered between them; "August 1, 2026" renders as an orange serif italic; split-flap still ticks.
- `http://localhost:3000/sign-in` — admit card renders with "left off." as a serif accent; no visual regression in the Clerk frame area (or the "add your Clerk keys" note if keys are absent).
- `http://localhost:3000/privacy` — legal document panel renders (now `rounded-xl`), header/footer intact.

- [ ] **Step 8: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/app/launching-soon/page.tsx "frontend/src/app/(auth)/layout.tsx" frontend/src/components/auth/admit-card.tsx frontend/src/components/legal/legal-layout.tsx
git commit -m "refactor(public): launching-soon joins the shared shell; dead decoration classes out of auth+legal

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 7: Middleware whitelist (+`/features`, `/news`) and the full correctness bar

**Files:**
- Modify: `frontend/src/middleware.ts:13-29` (**only** the whitelist array — nothing else in this file)

**Interfaces:**
- Consumes: nothing new.
- Produces: signed-in non-admin users can browse `/features` and `/news` during the launch-gating period instead of being 307'd to `/launching-soon`.

- [ ] **Step 1: Add the two routes to the launch whitelist**

In `frontend/src/middleware.ts`, replace:

```ts
const isLaunchWhitelist = createRouteMatcher([
  "/",
  "/landing(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/waitlist(.*)",
  "/launching-soon(.*)",
  "/contact(.*)",
  "/pricing(.*)",
  "/about(.*)",
  "/privacy(.*)",
  "/terms(.*)",
  "/refund(.*)",
  "/api/webhooks(.*)",
  "/api/waitlist(.*)",
  "/api/universities(.*)",
])
```

with:

```ts
const isLaunchWhitelist = createRouteMatcher([
  "/",
  "/landing(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/waitlist(.*)",
  "/launching-soon(.*)",
  "/contact(.*)",
  "/pricing(.*)",
  "/about(.*)",
  "/features(.*)",
  "/news(.*)",
  "/privacy(.*)",
  "/terms(.*)",
  "/refund(.*)",
  "/api/webhooks(.*)",
  "/api/waitlist(.*)",
  "/api/universities(.*)",
])
```

- [ ] **Step 2: Confirm the diff is surgical**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor && git diff frontend/src/middleware.ts`
Expected: exactly two added lines (`"/features(.*)",` and `"/news(.*)",`), zero removals, nothing else.

- [ ] **Step 3: Run the full correctness bar**

From the repo root:

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
npm run lint
cd frontend && npx tsc --noEmit && cd ..
npm run build
```

Expected: all three clean. (This is the bar — no test suite exists in this repo.)

- [ ] **Step 4: Final manual walkthrough (dev server)**

- `/` and `/landing`: identical rebuilt home; mobile menu works; countdown + live counter tick; bunk demo drives the gauge; anchors `#calculator` and `#faq` work.
- All of `/about /contact /features /news /pricing /privacy /terms /refund /waitlist /launching-soon`: SiteHeader island + SiteFooter present on every one; every primary CTA reads "Join the waitlist" → `/waitlist` (default waitlist mode).
- Flip check: restart dev with `NEXT_PUBLIC_WAITLIST_MODE=false npm run dev` → every one of those CTAs (header, footer, about, pricing ×2, features, news, home ×4) now reads "Get started free" → `/sign-up`. Kill and restart without the var afterward.
- Reduced-motion check (System Settings → Accessibility → Display → Reduce motion): Reveal sections appear instantly, count-up snaps, card tilt inert, split-flap digits still update (its keyframe is disabled in globals).
- Middleware: the signed-in 307 behavior can't be exercised without a signed-in non-admin session locally — verification here is the surgical diff (Step 2) plus the green build; note for the deploy smoke test: signed-in non-admin visiting `/features` must not bounce to `/launching-soon`.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/middleware.ts
git commit -m "fix(middleware): whitelist /features and /news during launch gating

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

## Self-review record

- **Spec §8 coverage:** one shell incl. `/` + mobile menu (Tasks 1, 3, 6) · `/landing` alias (Task 3) · honest bunk demo kept calling production `calculateBunk` (Task 2/3) · Squad tier removed, WhatsApp unified, Groq→DeepSeek, 65+ dropped, `LAUNCH_DATE` single-sourced replacing both countdowns' dates (Tasks 1, 3, 4) · `getPrimaryCta()` on all 12 pages (inventory table; Tasks 1, 3, 4) · waitlist keeps ref/honeypot/`WAITLIST_BASE`, optionally submits stream/college (Task 5) · middleware +`/features`+`/news` only (Task 7) · legal constants stay centralized in `legal-layout.tsx` (untouched exports, Task 6).
- **Contracts honored:** consumes `lib/marketing.ts` and `lib/motion.ts` exactly as defined (§9, §1); touches no file owned by another plan; `site-header`/`site-footer` sole-ownership exercised; middleware change limited to the whitelist; deletion-law greps precede all three deletes.
- **Deferred/judgment calls:** listed under "Deliberate calls" (testimonials, marquee, HeroFloatCards dropped; auth pages keep focused shell; `clerk-appearance.ts` no-op; prose dates literal). `components/control/*` (Panel ticks/scan, StatusLamp pulse props named in spec §5.4's delete list) is owned by no plan and left for the post-rebuild sweep — consumed read-only here.
