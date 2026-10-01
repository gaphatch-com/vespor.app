# Vespor — Brand and Design System "Mint" (Phase 1)

Date: 2026-09-30 · Status: draft for founder review · Depends on: `2026-09-30-product-strategy-design.md`

## 1. Direction

- **Personality:** friendly and playful, with clean minimal structure. Adjacent to Notion/Linear (restraint), Duolingo/Headspace (warmth, character), Apple Health (glanceable rings), Arc/Things (craft).
- **Chosen direction:** "Mint" (option A of three explored: Mint, Grape, Sky). Fresh green primary, butter-yellow highlight, soft rounded shapes.
- **Name:** Vespor stays. This is a visual and voice rebrand. It fully replaces "Ember/v2" (burnt orange, Bricolage/Hanken/Instrument Serif) on web, iOS, Android.
- **Themes:** light and dark, both fully designed, follow the system setting. No forced theme.

## 2. Color tokens

Values are the source of truth. Native apps hardcode hex; web maps them to CSS variables. Naming is semantic; components never reference raw palette names.

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#F3FBF6` | `#0F1A15` | screen background |
| `surface` | `#FFFFFF` | `#16251D` | cards, sheets |
| `ink` | `#12261E` | `#E8F5EE` | primary text |
| `ink-muted` | `#4F6B5E` | `#9DB8A9` | secondary text |
| `line` | `#DCEFE4` | `#24382D` | hairlines, ring tracks |
| `mint` | `#2FBF87` | `#4FD9A3` | primary fill (buttons, ring progress, active tab bar) |
| `on-mint` | `#12261E` | `#0F1A15` | text/icons on `mint` fills |
| `mint-deep` | `#0E7A54` | `#4FD9A3` | mint used as text, links, small icons |
| `butter` | `#FFD766` | `#FFD766` | highlight card (next class), caution band |
| `on-butter` | `#12261E` | `#12261E` | text on `butter` |
| `coral` | `#B4341F` | `#FF8A75` | danger text/icons, critical band |
| `coral-tint` | `#FDEAE6` | `#3A1F1A` | danger surface tint |
| `sky` | `#8FD3F4` | `#8FD3F4` | info tint, secondary chart series |

Rules:
- **White text on `mint` is forbidden** (2.4:1, fails AA). Use `on-mint`.
- Mint as text or small icon on light backgrounds must be `mint-deep`, never `mint`.
- One `mint`-filled primary action per screen; siblings are outline or ghost.
- Color never carries meaning alone. Attendance bands: safe = `mint`, caution = `butter`, critical = `coral`, each paired with a sentence ("You can skip 2 classes", "1 more absence puts you below 75%") and an icon shape.

### Contrast (WCAG 2.x, computed)

| Pair | Ratio | Result |
|---|---|---|
| `ink` on `mint` | 6.75 | AA |
| `ink` on `bg` (light) | 15.09 | AAA |
| `mint-deep` on white | 5.34 | AA |
| `mint-deep` on `bg` (light) | 5.07 | AA |
| `ink-muted` on `bg` (light) | 5.54 | AA |
| `ink-muted` on white | 5.84 | AA |
| `ink` on `butter` | 11.47 | AAA |
| `coral` on white | 6.08 | AA |
| dark: `ink` on `bg` | 15.88 | AAA |
| dark: `mint` on `bg` | 10.00 | AAA |
| dark: `on-mint` on `mint` | 10.00 | AAA |
| dark: `ink-muted` on `bg` | 8.37 | AAA |
| dark: `coral` on `bg` | 7.76 | AAA |

Implementation must include a script that recomputes these from the token file and fails on any pair below 4.5:1 (3:1 for large text and non-text UI).

## 3. Typography

- **Family:** Nunito (rounded terminals, free, bundle on all three platforms). Retires Bricolage Grotesque, Hanken Grotesk, Instrument Serif.
- **Weights:** 500 body, 700 headings and labels, 800 display and big numbers.
- **Numerals:** tabular figures for percentages, times, marks.
- **Scale (pt/sp, line height):** display 34/40, title 26/32, heading 20/26, body 16/24, callout 14/20, caption 12/16. Minimum 12. Respect Dynamic Type and Android font scale.
- **Case:** sentence case everywhere; no all-caps labels.

## 4. Shape, space, elevation, motion

- **Radius:** 16 cards and sheets, 12 controls and inputs, full pill for chips and buttons.
- **Spacing:** 4-pt grid; screen gutter 20; card padding 16; section gap 24.
- **Elevation:** light = 1px `line` border, no shadows. Dark = surface steps (`bg` to `surface`), no shadows. Sheets get a scrim.
- **Motion:** tap feedback 180 ms ease-out; ring fill and check-off 320 ms with slight overshoot; screen transitions native. All decorative motion disabled under reduce-motion.
- **Touch targets:** minimum 44 pt iOS, 48 dp Android.

## 5. Character

- **Mascot "Vesper":** small round moth/sprout blob in `mint` and `butter`, three poses (waving, thinking, celebrating). Used only in onboarding, empty states, milestone moments (streak, all classes attended, GPA published). Never in dense data screens. Concept art is a Phase 3 task; placeholder illustrations acceptable until then.
- **App icon and logo:** to be drawn from the mascot silhouette; brief only in this phase.

## 6. Voice

Warm, direct, plain. Sentence case, contractions, verb-first actions, no "successfully", no "please", no exclamation on system copy. Examples: "You can skip 2 classes." · "Lab record due Friday." · "Couldn't save that. Try again." · Empty state: "Add your first subject" with one-line body and a verb button.

## 7. Component set (v1)

Ring stat · class row · task row (checkbox + due chip) · chip · pill button (primary/outline/ghost) · text field · tab bar (5 tabs: Today, Subjects, Study, Library, Me) · bottom sheet · segmented control · empty state · toast · banner · widget tiles (small: next class; medium: today plus bunk margin). Each gets a state matrix (default, pressed, disabled, focus, error) in Phase 3.

## 8. Implementation mapping (executed in later phases, not now)

| Target | File | Phase |
|---|---|---|
| iOS tokens | `ios-native/Vespor/Support/Theme.swift` (replace `vespor*` colors, bundle Nunito, update `project.yml` fonts) | 3 |
| Android tokens | `android-native/app/src/main/java/.../core/Theme.kt` (`VesporColors`, typography, fonts) | 3 |
| Web tokens | `frontend/src/app/globals.css` (`:root`, `.dark`, retire `.v2-landing`), `tailwind.config`, `next/font` in root layout | 4 |
| Contrast check | new script `scripts/check-contrast.mjs` reading one tokens JSON | 3 |

A single `design/tokens.json` (new, repo root) becomes the source; the three targets are hand-mapped from it until a generator is worth the effort.

## 9. Risks and open items

- **Nunito's rounded look** may skew young; validate with 5 real students on prototype screens in Phase 3 before locking.
- **Mint on light is low-contrast as a fill edge**; cards rely on `line` borders, so borders must never be dropped.
- **App icon** must work on both light and dark home screens; needs its own test.
- **Existing marketing site and app keep old palette** until Phases 3 and 4; do not mix palettes on one surface.
- CLAUDE.md's design-token notes and DEC-026/027 become stale on approval; update in Phase 5.

## 10. Next step

On approval: Phase 2 (API and web foundation): fix the launch gate, audit routes against the Phase 0 keep/defer table, plan push-token and study-plan endpoints, publish an API contract.
