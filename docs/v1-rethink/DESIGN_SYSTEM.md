# Vespor — Design System

_Phase 3 · Status: draft for review · 26 Jul 2026_

> Tokens: [`../design/tokens.css`](../design/tokens.css) · Visual reference: [`../design/preview.html`](../design/preview.html)
>
> Built against the locked stack: Tailwind CSS + shadcn/ui. Every token below maps to shadcn's CSS-variable contract, so the standard components adopt this system without being forked.

---

## Thesis — "Margin"

The product's real job isn't storing academic data. It's answering **how much margin do I have left?** — classes I can skip, days until the exam, marks I can afford to lose. The bunk calculator is the emotional centre: it converts ambient dread into a countable answer.

So the system optimises for one thing: **a student in a corridor, thirty seconds before a lecture, glancing at a phone.** Legibility of numbers beats richness of interface, every time.

Three rules follow, and everything else is downstream of them:

1. **Colour is reserved for status.** Nothing else is coloured.
2. **The number is the interface.** Figures get the display face and the tabular treatment.
3. **Marking is one tap, in place.** No navigation, no dialog, no spinner.

---

## 1. Colour

### The rule

Buttons, links, navigation, and focus rings are **ink**. The only chroma in the product tells the student how they're doing. This means the one red thing on screen is always the thing that needs acting on.

This is the system's main risk and its main payoff. Most dashboards spend a brand hue on primary buttons and then need a *second* visual language for status — at which point a blue "Save" button competes with a red attendance warning for the same attention. Reserving colour entirely for status removes that competition. The cost is austerity, paid back in warmth of paper tone and personality in the type.

### Palette

| Token | Light | Dark | Use |
|---|---|---|---|
| Paper (`--background`) | `#F2F4F1` | `#0D1613` | Ground. A cool, faintly green off-white — the tint of an answer sheet, not book cream. |
| Ink (`--foreground`) | `#14201C` | `#E4EAE4` | Text, primary buttons, focus rings. Near-black with a green cast, like fountain-pen ink. |
| Rule (`--border`) | `#D3D9D2` | `#26332E` | Hairlines, dividers, input borders |
| Safe (`--safe`) | `#1F6B57` | `#4FBF9B` | At or above requirement |
| Caution (`--caution`) | `#B5761F` | `#E0A24A` | Within 5 points of the requirement |
| Critical (`--critical`) | `#A8331F` | `#E2664C` | Below requirement · overdue · exam imminent |

**Why not red/amber/green:** traffic-light colours fail at the exact moment they matter for the ~8% of men with red-green colour deficiency — a meaningful slice of an engineering-college user base. The status axis here runs *warm as risk rises* and shifts **luminance as well as hue**, so it survives colour blindness and greyscale. Status is never signalled by colour alone: the tick strip's shape, the margin sentence, and the badge label all carry it independently.

`--destructive` is bound to the same value as `--critical` so shadcn's destructive variants inherit the system without a second red.

---

## 2. Typography

Three roles, strictly kept. All three are open-source and self-hostable — no licence exposure, no runtime dependency on a font CDN.

| Role | Face | Used for | Never |
|---|---|---|---|
| **Display** | Bricolage Grotesque | Big stat numbers, page titles, section heads | **Below 24px** |
| **UI / body** | Public Sans | Every label, control, paragraph, nav item | Big numbers |
| **Data** | IBM Plex Mono | Figures, times, counts, tabular columns, eyebrows | Prose |

**Why these three.** Bricolage has real personality in its figures and an optical-size axis, which is exactly what a product whose hero elements are numbers needs — but that personality is an asset at 48px and noise at 13px, hence the hard floor. Public Sans is workmanlike and quiet, which is what a control label should be. Plex Mono brings an institutional, form-like register that belongs to the world of attendance sheets and mark statements, and its figures are genuinely well drawn.

The obvious alternative — Inter everywhere — is the shadcn default and reads as unbranded. The other obvious move, a high-contrast display serif on cream, is the current house style of AI-generated design and would say nothing about this product.

### Scale

| Step | Size / line | Weight |
|---|---|---|
| Display XL | 48 / 1.0 | 800 |
| Display | 30 / 1.1 | 800 |
| Title | 24 / 1.2 | 600 |
| Body | 15 / 1.55 | 400 |
| Label | 13 / 1.4 | 500 |
| Data | mono 13 | 400–500 |
| Caps (eyebrow) | mono 11, `.14em`, uppercase | 500 |

**Every figure in the product is tabular** (`font-variant-numeric: tabular-nums`). Numbers that change width as they tick up read as unstable, and this product is mostly numbers.

---

## 3. Space, radius, elevation

- **Spacing:** 4px base, Tailwind's default scale. Boldness is not spent here.
- **Radius:** `--radius: 4px`. Cards, inputs, buttons. Ticks 1px. Pills and avatars fully round. Deliberately tight — 4px reads as a precise instrument; the `rounded-2xl` default reads as generic friendly SaaS, and zero radius reads as the broadsheet pastiche every AI design tool currently produces.
- **Elevation:** borders, not shadows. One hairline rule at `--border` separates everything. Shadows appear only on popovers and dialogs, where they signal a layer above the page rather than decorating a card.

---

## 4. Signature element — the tick strip

**One tick per class.** Filled = attended. Hollow = missed. Dashed outline = unmarked or upcoming. Dimmed = cancelled. A vertical rule marks where the requirement falls.

Why this instead of a progress bar: **a bar shows a ratio, but a student needs a count.** "3 classes to spare" is actionable; "86%" is a report card. Ticks are countable by eye at small sizes, which a bar never is — and the strip is literally an attendance register, drawn as a control, so it comes from the product's own world rather than from dashboard convention.

It always pairs with a **margin sentence** in mono, which carries the same information in words for anyone who can't read the visual:

- `3 classes to spare`
- `0 classes to spare — next absence drops you below`
- `Below requirement — attend 7 in a row to recover`

Both read straight out of `attendance_forecast()` — `can_bunk` and `must_attend`, already verified in Phase 1.

---

## 5. Component inventory

shadcn/ui provides the primitives; these are the ones the MVP needs, plus what's custom.

**From shadcn, restyled by tokens only:** Button · Input · Select · Checkbox · Dialog · Sheet · Dropdown · Popover · Tabs · Table · Toast · Skeleton · Command (⌘K) · Calendar · Badge · Avatar · Switch · Tooltip

**Custom to Vespor:**

| Component | Notes |
|---|---|
| `TickStrip` | The signature. Props: sessions, requirement. |
| `MarginLine` | The mono sentence under a tick strip |
| `StatTile` | Dashboard stat: caps label, display figure, mono footnote. Colours only when off-target. |
| `MarkButtons` | Present / Absent pair. One tap, optimistic, no dialog. |
| `ClassRow` | Time · subject · room · MarkButtons |
| `SubjectCard` | Name, code, attendance %, average — grid item |
| `TimetableGrid` | Week grid, column order from `profiles.week_start_day` |
| `GradeInput` | Reads the user's `grade_scale_entries`; suggests a letter from a percentage |
| `EmptyState` | An invitation to act, never a shrug |

---

## 6. Dark mode

Not an inversion — a separate ground. Base is `#0D1613`, an ink-green black rather than pure black, so the paper metaphor holds and OLED smearing on scroll is avoided. Status hues stay identical; luminance rises to clear 4.5:1 against the dark ground.

Driven by `profiles.theme` (`system` | `light` | `dark`), applied server-side on first paint from the session so there's no flash of the wrong theme.

---

## 7. Quality floor

Not features — the baseline every screen meets before it ships:

- **Contrast:** body text ≥ 4.5:1, large display ≥ 3:1, in both themes
- **Status is never colour alone** — always paired with shape, label, or sentence
- **Focus is always visible:** 2px ink outline, 2px offset. Never `outline: none`.
- **Touch targets ≥ 44px** on the mark buttons especially — they're used one-handed, walking
- **Reduced motion respected:** the tick strip's entry animation is the only motion in the system, and it's suppressed under `prefers-reduced-motion`
- **Responsive to 360px:** the dashboard stat row wraps to 2×2; the tick strip wraps rather than scrolls

---

## 8. Motion

Almost none, deliberately. One orchestrated moment: the tick strip rises on first paint, 14ms stagger per tick, ~400ms total. It reads as the register filling in, and it's the only place motion earns its cost.

Everything else is instant. Optimistic writes mean marking attendance has no loading state at all — the fastest interaction is the one with no animation to wait through.

---

## Open questions

1. **Logo / wordmark** — the preview sets "Vespor." in the display face with a status-green full stop. Placeholder, not a brand identity.
2. **Illustration or iconography style** — Lucide ships with shadcn and is the sane default; nothing more distinctive is proposed yet.
3. **Does the ink-only rule survive contact with real screens?** The settings and onboarding pages have no status to show, so they'll be entirely monochrome. Worth checking they don't feel dead.

---

Related: [SCOPE.md](SCOPE.md) · [CORE_FLOWS.md](CORE_FLOWS.md) · [DATA_MODEL.md](DATA_MODEL.md)
