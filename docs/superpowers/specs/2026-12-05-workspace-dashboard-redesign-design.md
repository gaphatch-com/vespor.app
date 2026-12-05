# Workspace Today dashboard redesign

Approved by the founder on 2026-12-05. Supersedes the "superseding visual direction"
in `2026-11-30-workspace-redesign-design.md` (photo background, dark rail, sculpted
metric widgets).

## Problem

Large metric widgets fill the first screen, the agenda and tasks sit far down, and
text is faint on beige glass over a photo.

## Layout

Desktop, two columns under a slim stat row:

- Main: next class, today's agenda with week strip, up next (tasks), study activity,
  subjects.
- Rail: focus timer, daily habits, study calendar, feedback link.

Mobile: one column in the same order, main before rail.

## Changes

- Metric widgets become a slim stat row. Widget choice stays behind an "Edit" button.
- New next class card. A class still to come today offers Present, Absent and
  Cancelled. Otherwise it shows the next scheduled class within seven days.
- Life Track promo card removed. Header clock and weather pills removed; the header
  greeting gains today's date. The reminder bell stays.

## Style

Mint tokens (`mint.generated.css`): flat pale canvas, solid white cards, ink text.
Background photo off and its settings picker hidden; the code is kept. White sidebar
with mint marking the current page. Light theme only.

The shell and card styles are shared, so the other workspace pages change appearance
too. Their layouts do not change.

## Out of scope

API, schema and data changes. Dark theme.

## Checks

Browser at desktop and mobile widths, every workspace page, unit tests, lint, build.
