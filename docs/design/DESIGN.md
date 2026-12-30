# Vespor design

The one design for the phone apps, from 29 December 2026. Built in `ios-native/`; Android follows in February (VAS-140). Pictures: `ios-redesign/`.

## The idea

College runs on the 75% rule. So Vespor leads with the answer, "can I skip this?", and shows attendance as a bar with a **notch at the college's requirement**. What is past the notch can be spent. The same bar appears on every screen and widget.

## Colour

`design/tokens.json` is the only source. Run `npm run tokens` after a change; `npm run tokens:check` also checks contrast.

- Black (or near-white) page, quiet surfaces, no outlines, no shadows, no gradients.
- **Gold means happening now**, or the one name that matters on a page. Never a button, never decoration.
- Green, amber and red are for attendance state and errors only, and always come with an icon or words.
- Buttons are the text colour on the page. One filled button per page.

## Type

The system font at Dynamic Type sizes (`vesporFont`). Weight and size make hierarchy, not colour. Digits that change or line up are monospaced. Sentence case everywhere: no capital-letter labels, no middle dots between facts.

## Layout

- `Page` sets gutters and rhythm. Lists sit on the page with hairlines between rows (`Rows`); they are not a stack of boxes.
- A card is for one thing that stands alone: a subject, the next exam, the student card.
- Time is a line (`TimelineStop`): times left, a dot, what happens.
- Every tap target is at least 44 points. At accessibility text sizes, side-by-side layouts stack and the week grid becomes a list.

## Pages

| Page | Leads with |
| --- | --- |
| Today | The day in one sentence, then its timeline |
| Plan | A day's timeline, the week as a timetable, the month, habits |
| Subjects | Subjects under the limit, then how many classes each can spare |
| Study | The next flashcard to answer |
| Me | A student ID card |

## Words

Plain and short. Say what happened and what to do next. An empty page invites the first step; an error never blames, and never shows a code. Buttons say what they do.

## Motion

Quick on taps, a little overshoot when something fills, nothing decorative. Everything respects Reduce Motion.
