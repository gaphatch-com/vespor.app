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

## Theme setting

Added 2026-12-05: Light, Dark and System in the Settings popup, for the workspace
only. Light is the default. This replaces "light theme only" below and above for the
workspace; the public site stays light.

## Second pass: card dashboard (approved from a mockup, 2026-12-05)

Replaces the "Layout" and widget stat row above.

- Main: next class hero, four progress tiles (attendance, tasks done, focus today,
  habits), today's classes (only when there are any, so each can be marked), your
  subjects (weakest attendance first), up next beside focus this week.
- Rail: today's progress ring, quick actions, upcoming (next seven days), timer,
  daily habits, feedback link.
- Today's progress is the share of today's classes marked, habits logged and due or
  overdue tasks completed.
- The widget chooser and the study heatmap are removed. The study calendar moves to
  the Focus page.
- Header drops the page pill and Add button. The sidebar starts labelled at 1200px
  and wider.

## Third pass: the other pages (approved from a mockup, 2026-12-05)

- Plan: next class hero and the whole week as seven day columns.
- Tasks: deadline tiles, worklist, open tasks by subject.
- Subjects: tiles and a card per subject; the selected subject's detail sits below.
- Notes: subject chips and note cards above the editor.
- Marks: grade point hero and graded progress beside the results.
- Focus: dark timer, tiles, week bars, study calendar and recent sessions.
- Life Track: tiles, habits, expense journal and this month's spending by category.
