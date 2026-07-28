# Design Audit — 2026-07-28 (PR #165 working set)

Source: workflow `wf_cbe6a9ed-608`, 5 of 12 areas completed (session limits killed
`ui-primitives`, `control-shared`, `tasks-attendance`, `ai-community-digest`,
`settings-onboarding-admin`, `a11y`, `states` — **re-run these first**, capacity
resets 9pm IST). Items marked ✅ were fixed on the branch (`7f0407b` and earlier
tranches); everything else is open, ordered by severity within its area.


## study-pages

- **[high]** `app/(dashboard)/notes/[id]/page.tsx` — No UI ever sets subjectId on notes or files (no subject picker in the editor chrome L117-168 or the upload flow), so the subject-detail Notes/Files panels, which filter on subjectId, are permanently empty.
  - Fix: Add a subject Select to the note editor header and the files upload flow (hooks already accept subjectId); show a subject chip on note/file cards.
- ✅ `components/subjects/subject-card.tsx` — Edit/delete actions use opacity-0 group-hover:opacity-100 (L49) — invisible to keyboard focus and permanently hidden on touch at 375px. Same pattern in files/page.tsx L167, modules-section LessonRow L53, cheat-sheet L50.
  - Fix: Add group-focus-within:opacity-100 and max-sm:opacity-100 (or always show at opacity-60) in all four spots.
- **[high]** `app/(dashboard)/notes/[id]/page.tsx` — Title (L154) and tags (L162) inputs use border-none + focus-visible:ring-0, and the notes search input (notes/page.tsx L52) does the same — three text fields with zero visible focus indicator (WCAG 2.4.7 fail).
  - Fix: Restore an affordance: transparent bottom border that becomes border-primary on focus-visible, or ring the wrapper via focus-within on the search panel.
- **[high]** `app/(dashboard)/subjects/[id]/page.tsx` — Subject avatar (L95) hardcodes text-white over arbitrary subject.color, incl. the hsl(var(--primary)) fallback — DEC-027 documents white-on-Ember at 2.88:1 (AA fail); the amber palette swatch #D98324 fails too.
  - Fix: Use near-black ink (text-primary-foreground pattern) on the solid chip, or switch to a tinted chip: background color at ~15% alpha with text-foreground.
- **[med]** `app/(dashboard)/notes/page.tsx` — Note cards are <button> elements containing <h3> (L70-96) — invalid HTML (buttons allow only phrasing content), flattening heading structure for AT; the card model also diverges from SubjectCard's Link-in-div pattern.
  - Fix: Render cards as <Link> (matching SubjectCard) with the title as a span outside any interactive element; keep the panel hover treatment.
- **[med]** `app/(dashboard)/files/page.tsx` — Dropzone is a <button> with a nested <input type=file> (L101-131) — invalid interactive nesting. Drag state only recolors the border, onDragLeave flickers over children, and the border isn't dashed like the upload idiom.
  - Fix: Make it a div with role=button or a <label> wrapping the input; add border-dashed, a bg-primary/5 tint while dragging, and guard onDragLeave with relatedTarget.
- **[med]** `components/subjects/subject-dialog.tsx` — Fields sit in divs, not a <form> (Enter doesn't submit); labels lack htmlFor; color swatches announce raw hex ("Choose color #C4501F"), lack radiogroup/aria-checked semantics, and have no focus-visible ring (L93-152).
  - Fix: Wrap in <form onSubmit>, associate labels, give swatches human names, role=radiogroup + aria-checked, and focus-visible:ring-2 ring-ring.
- **[med]** `components/subjects/marks-section.tsx` — MarksSection returns null when the subject has no marks row (L18), leaving the "Marks" Panel on the subject page as a bare header over empty p-5 padding — dead space with no explanation or path to act.
  - Fix: Render EmptyState variant="row" ("No assessments yet" + Record marks action linking /marks) instead of null.
- **[med]** `app/(dashboard)/files/page.tsx` — Files breaks the sibling-page convention: PageHeader's action slot holds a StatusLamp "% used" (L77) instead of the primary Upload action, and that lamp duplicates the Storage panel meter directly beneath it.
  - Fix: Put an Upload button in the header action (like Add subject / New note); move the StatusLamp into the Storage panel's headerRight.
- **[med]** `app/(dashboard)/subjects/page.tsx` — Subjects (L89), notes (L100), and files (L191) hand-roll empty states that drift from shared EmptyState: solid rounded-xl vs dashed rounded-2xl, rounded-full h-12 icon vs rounded-xl h-11, text-lg title vs text-base.
  - Fix: Replace all three with <EmptyState> (ticket variant); it already supports icon, title, description, and action.
- **[med]** `components/notes/note-editor.tsx` — Editor chrome and cheat-sheet cards still wear retired no-op decoration classes (tick-corners L41, scanlines cheat-sheet L156) and rounded-md, while the system card radius is rounded-xl.
  - Fix: Delete tick-corners/scanlines references and change rounded-md to rounded-xl in note-editor.tsx and cheat-sheet-section.tsx (L41, L141, L156).
- **[med]** `app/(dashboard)/subjects/[id]/page.tsx` — Loading skeleton (L53-60) is one h-8 bar + one h-32 block yet the loaded page is a header panel plus six stacked panels — big layout jump. Files page similarly drops the Panel wrapper around its skeleton rows (L133-138).
  - Fix: Mirror the final layout: header-panel skeleton + 3-4 panel-height skeletons; on files, wrap row skeletons in the same Panel chrome.
- **[low]** `app/(dashboard)/subjects/[id]/page.tsx` — Notes rows are links with hover tint, but visually identical task (L178-186) and file (L237-248) rows are inert — same look, different behavior. Three panels all use a vague "Open" link that drops subject context.
  - Fix: Link task/file rows to their pages; relabel header links "View all" and pass the subject as a query filter once list pages support it.
- **[low]** `app/(dashboard)/notes/page.tsx` — Dates render via raw toLocaleDateString() (L94; files/page.tsx L164) producing locale-noisy "7/28/2026" strings inside .readout, beneath the bar set by the rest of the type system.
  - Fix: Add a shared formatDate helper ({ month: "short", day: "numeric", year when not current }) and use it in both lists.

  One-offs noted: ListRow primitive (components/shared/list-row.tsx) is unused by files page and subject-det · MasteryRing and Gauge readouts expose a bare number with no accessible label or % sign · Pin toggle in notes/[id]/page.tsx has static aria-label="Pin note" · Saved/Saving StatusLamp in the note editor is not aria-live; save-state changes are invisi · Subject detail fetches ALL notes/tasks/files then filters client-side · Note cards show only title/tags/date · SubjectDialog COLORS are hardcoded hex that a comment claims mirror --chart-1..6

## dashboard

- ✅ `app/(dashboard)/dashboard/page.tsx` — Line 245: backgroundColor is `${c.subject.color ?? "hsl(var(--primary))"}1a` — appending "1a" to the hsl() fallback yields invalid CSS, so colorless subjects get a transparent icon tile. Also assumes 6-digit hex.
  - Fix: Branch: `c.subject.color ? c.subject.color + "1a" : "hsl(var(--primary) / 0.1)"` (same for the icon color), matching the MasteryRing fallback pattern used 120 lines below.
- **[high]** `app/(dashboard)/dashboard/page.tsx` — Only the Gauge is skeletoned during attendance load; the verdict column renders the empty-state copy "No attendance logged yet" then swaps to the real verdict — every load flashes a false empty state on the hero.
  - Fix: Gate the whole verdict grid on attendanceLoading: skeleton the gauge AND title/body/CTA together; only compute verdict copy once summary has resolved.
- **[high]** `app/(dashboard)/dashboard/page.tsx` — Agenda panel ignores tasks isLoading (flashes "Nothing due") and no hook's isError is handled anywhere — a failed fetch renders as a confident empty state, misinforming the user.
  - Fix: Use useTasks isLoading for agenda skeleton rows; add one inline error treatment per panel (muted "Couldn't load — retry" row via query refetch) for all four hooks.
- **[high]** `app/(dashboard)/dashboard/page.tsx` — The verdict hero — the page's one answer — sits below the header plus a 2x2 stats grid; at 375px the verdict starts ~300px down, below the fold. Stats (subject count, streak) are lower-value info.
  - Fix: Move the verdict Panel directly under PageHeader; drop stats to a single compact readout strip below it (or fold streak/mastery into the hero's right column).
- **[med]** `app/(dashboard)/dashboard/page.tsx` — Verdict tone is binary: "caution"-band subjects (within +5 of the requirement) still get a green lamp and "You're safe to bunk", even though the warn LampTone exists and summarize() emits caution deliberately.
  - Fix: If any withData subject has state "caution" (and none critical), use tone "warn" with title like "Cutting it close" and name the tightest caution subject.
- **[med]** `components/dashboard/study-heatmap.tsx` — Heatmap cells are plain divs with hover-only tooltips and title attrs — zero keyboard access, nothing on touch, and no text alternative for the 105-day grid; screen readers hear nothing.
  - Fix: Wrap the grid in role="img" with an aria-label summary (total minutes, active days, best day), mark cells aria-hidden; keep hover tooltips as sighted-pointer enhancement.
- **[med]** `components/dashboard/study-heatmap.tsx` — BUCKET_CLASSES hardcodes six arbitrary hsl() literals (bg-[hsl(20,55%,90%)]…) duplicating the ember hue outside globals.css — the palette was already retuned once (DEC-027) and this ramp would silently diverge next time.
  - Fix: Define --heat-1..5 vars in globals.css (light+dark) next to --primary and reference them (bg-[hsl(var(--heat-1))]), or build the ramp from bg-primary/15…100 opacity steps.
- **[med]** `app/(dashboard)/dashboard/page.tsx` — Class, agenda, and subject rows all have hover:bg-muted/60 tints but are not links or buttons — false affordance, and there is no keyboard/click path from the dashboard to a subject, task, or class.
  - Fix: Wrap each row in a Link (subjects → /subjects/[id], agenda → /tasks, classes → /timetable) with focus-visible ring; or remove the hover tint where rows stay static.
- **[med]** `app/(dashboard)/dashboard/page.tsx` — Three hand-rolled row treatments in one file duplicate the shared ListRow primitive, and drift from it: hover:bg-muted/60 vs ListRow's /50, py-2.5 and py-2 vs py-3, no hairline dividers.
  - Fix: Render classes/agenda/subjects rows via ListRow (leading/title/meta/trailing slots map 1:1), keeping row styling in one place.
- **[med]** `app/(dashboard)/dashboard/page.tsx` — Stats tiles are a third hand-rolled stat treatment coexisting with StatCard variant="flat" (NotchCard/bg-surface, font-extrabold) — two visual generations of the same tile live in the app and will drift.
  - Fix: Restyle StatCard's flat variant to the panel look (panel rounded-xl, font-semibold readout) and use it here; delete the inline tile markup.
- **[med]** `app/(dashboard)/dashboard/page.tsx` — All three panel empty states are bare centered <p> tags with inconsistent padding (py-8 vs py-10) and no action, while the shared EmptyState variant="row" exists exactly for in-panel empties.
  - Fix: Use EmptyState variant="row" with icon + action in each panel: "Add timetable" → /timetable, "Add task" → /tasks, "Add subject" → /subjects.
- **[low]** `components/control/gauge.tsx` — Line 111: the arc always carries drop-shadow(0 0 8px hsl(var(--primary)/0.45)) — a red danger arc glows orange, and the component's own docstring promises "no glow".
  - Fix: Remove the filter, or key it to the tone color (`drop-shadow(0 0 8px ${color})` at low opacity) so glow matches the arc.
- **[low]** `app/(dashboard)/dashboard/page.tsx` — "Today's agenda" actually lists the next 5 due tasks regardless of date — rows read "In 9 days" under a header claiming today, undermining trust in the panel title.
  - Fix: Rename to "Up next", or filter to overdue + due-today and show a "+N later this week" footer link to /tasks.
- **[low]** `app/(dashboard)/dashboard/page.tsx` — Micro type is ad-hoc arbitrary values — text-[10.5px] (stats labels, echoing PageHeader), text-[9px]/text-[10px] (heatmap axis), text-[11px] (tooltip) — no scale step below text-xs exists, so each surface invents one.
  - Fix: Use the existing unused .label-mono utility (globals.css, 0.72rem) for eyebrow/stat labels, and add one text-2xs token (10px) to tailwind config for chart axis/tooltip text.

  One-offs noted: components/dashboard/activity-chart.tsx is dead code: zero imports anywhere, hardcoded pla · Panel keeps retired ticks/scan props and StatusLamp keeps an ignored pulse prop for call-s · Subject attendance % encodes state by color only, margin sentence in a title attr · Subjects-panel legend is a fake <li> ("Ring shows mastery · number shows attendance") · Stats row uses em-dash placeholders while other panels use Skeletons · Quick-action cards use hover:-translate-y-px without a motion-reduce guard (minor; the app · Heatmap headerRight "1234 min in 15 weeks" is raw minutes

## timetable-marks

- **[high]** `app/(dashboard)/timetable/page.tsx` — DAY_COLUMNS renders MON–SAT only, but ClassSlotDialog offers Sunday (DAYS includes SUN, hook type allows it). A Sunday class saves successfully then silently never appears on the grid.
  - Fix: Either add a SUN column (render only when it has slots) or remove SUN from the dialog's DAYS list so the two surfaces agree.
- ✅ `components/timetable/class-slot-block.tsx` — Edit/delete are opacity-0 until group-hover — undiscoverable on touch. Icon buttons are ~22px targets with zero focus-visible styles, and the non-interactive wrapper div carries .pressable, a false tap affordance.
  - Fix: Make the whole block a button opening the edit dialog (earning .pressable), move delete into the dialog or a menu; add focus-visible:ring-2 ring-ring and p-1.5 min targets on remaining icon buttons.
- ✅ `app/(dashboard)/marks/page.tsx` — Assessment delete (line 117) is a hover-revealed opacity-0 trash icon with no confirmation — one accidental click permanently drops a mark. Timetable wraps the same action in useConfirm; the pattern is inconsistent.
  - Fix: Wrap in the existing useConfirm dialog (match timetable's copy) or make it undoable via toast action; keep the button visible at reduced opacity on touch (sm:opacity-0).
- ✅ `components/marks/final-grade-picker.tsx` — Select id is grade-{scaleId}-{gradeLetter}; every ungraded SubjectCard shares one scale, so ids duplicate and label htmlFor binds only the first card. The id also mutates whenever the value changes.
  - Fix: Generate the id with React useId() (or include subjectId) and keep it stable across value changes.
- **[med]** `components/timetable/class-slot-dialog.tsx` — Native <select> styled by a local fieldClass duplicates ui/select.tsx; AddAssessmentForm (SELECT_CLASS) and FinalGradePicker roll further variants, and focus rings diverge (ring-ring vs ring-primary vs border-primary).
  - Fix: Adopt ui/select (or one shared selectVariants class) across all three; standardize on the ui/input focus recipe: focus-visible:ring-1 focus-visible:ring-ring.
- **[med]** `components/timetable/class-slot-dialog.tsx` — All four labels lack htmlFor (ui/label.tsx unused), so screen readers announce unnamed selects; validation errors surface only as toasts, disconnected from the field; the footer hand-rolls DialogFooter.
  - Fix: Use ui Label + ids on every control, show inline field errors (aria-describedby) for empty subject and end<=start, and swap the footer div for DialogFooter.
- **[med]** `app/(dashboard)/timetable/page.tsx` — Grid jumps grid-cols-1 to sm:grid-cols-6 at 640px, giving ~90px day columns on tablets where names truncate to 3–4 chars; at 375px an empty week is six stacked dashed 'No classes' boxes filling two screens.
  - Fix: Step the grid: grid-cols-2 at sm, grid-cols-3 at md, grid-cols-6 at lg; on mobile collapse empty days to a single-line row (or order today-first).
- **[med]** `app/(dashboard)/marks/page.tsx` — Loading state (lines 198–205) renders two bare skeletons with no PageHeader, so the title, subtitle and CGPA block flash in after load; shapes (h-16 + one h-64 column) don't match the final xl 2-col card grid.
  - Fix: Render the real PageHeader with a skeleton CGPA during load, and mirror the destination layout: grid gap-4 xl:grid-cols-2 with two h-64 card skeletons.
- **[med]** `app/(dashboard)/marks/page.tsx` — Micro-labels use three arbitrary sizes on one card — text-[10px] tags, text-[11px] headers, 10px error text in MarkInput — while globals.css already defines .label-mono (0.72rem) for exactly this role.
  - Fix: Replace the uppercase micro-label recipes with .label-mono across marks/*; keep error text at text-xs minimum for legibility.
- **[med]** `components/marks/mark-input.tsx` — Save success is signalled only by a green border for 1.2s — colour-alone and silent to screen readers, against the project's own colour-alone rule (DEC-031). Errors get role=alert; success gets nothing.
  - Fix: Add a visually-hidden aria-live=polite region announcing 'Saved' alongside the border flash, or a brief check icon next to '/ max'.
- **[low]** `components/timetable/class-slot-block.tsx` — `${color}1a` string-concat assumes a 6-digit hex subject colour (breaks for rgb()/named/8-digit values), and the raw hex tint on bg-card is unvetted in dark mode where 10% overlays can vanish.
  - Fix: Emit color-mix(in srgb, ${color} 12%, transparent) for the background (degrades gracefully), keeping the solid borderLeftColor as the reliable identity cue.
- **[low]** `app/(dashboard)/marks/page.tsx` — Excluded-from-CGPA state dims the entire Panel to opacity-70 (line 69), dropping interactive controls and muted text below AA contrast; the only other signal is the toggle button's own label.
  - Fix: Drop the container opacity; show a small 'Excluded from CGPA' Badge in headerRight and dim only the grade value, keeping inputs at full contrast.
- **[low]** `components/marks/import-marks.tsx` — Skipped-row previews print the raw CSV line in font-mono with no wrap/overflow handling (line 184) — one long line stretches the list item and forces horizontal scroll in the dialog at 375px.
  - Fix: Add break-all (or wrap the raw line in an overflow-x-auto whitespace-pre block) inside the preview list items.
- **[low]** `app/(dashboard)/marks/page.tsx` — The CGPA readout shows a bare number ('8.42') with no denominator — a 10-point CGPA and a 4-point GPA render identically; the scale name lives only in the subtitle, far from the number it qualifies.
  - Fix: Render the scale's max beside the value ('8.42 / 10', denominator in text-sm text-muted-foreground), sourced from the active scale's top gradeValue.

  One-offs noted: ClassSlotDialog accepts defaultDay but timetable/page.tsx never passes it · class-slot-dialog.tsx sets aria-describedby={undefined} to silence Radix; a one-line Dialo · Panel keeps dead ticks/scan props with eslint-disable · TYPE_LABEL abbreviations in marks/page.tsx ('Assign', 'Mid', 'Talk') are lossy at w-14; a  · FinalGradePicker's suggestion button (ghost + dashed border) is a one-off variant; extract · Marks grid waits until xl for 2 columns · ImportMarks button label `Import ${okRows.length}` changes width as rows validate; reserve · Timetable slots have no time-axis alignment (stacked lists per day)

## practice-pages

- ✅ `app/(dashboard)/review/page.tsx` — The 3D FlipCard (line 101) is a click-only motion.div — no tabIndex, role, or keyboard handler. Keyboard users can flip cards only when reduced-motion is on (that branch is a real button). No shortcut keys exist.
  - Fix: Render motion.button (or add role/tabIndex/Enter+Space handler) with aria-label 'Show answer' and a focus ring; add Space=flip, 1–4=grade keydown shortcuts with hints on the grade buttons.
- ✅ `app/(dashboard)/toolbox/page.tsx` — Below sm the tab labels use `hidden sm:inline` (lines 25–42), which removes them from the accessibility tree; lucide icons have no title, so all five tabs are nameless buttons to screen readers on mobile.
  - Fix: Change spans to `sr-only sm:not-sr-only` (or add aria-label to each TabsTrigger) so tabs keep an accessible name at every breakpoint.
- **[high]** `components/toolbox/ascii-table.tsx` — Sticky header never sticks: `sticky top-0` (line 107) is scoped to shadcn Table's own overflow-auto wrapper, while vertical scroll happens on the outer max-h div (line 105) — headers scroll away in a 128-row table.
  - Fix: Give ui/table a `containerClassName` prop and put max-h/overflow-y on the Table's own wrapper (or hand-roll the table like big-o.tsx) so sticky engages against the real scrollport.
- **[med]** `app/(dashboard)/review/page.tsx` — CardFace faces are `absolute inset-0` inside a fixed `min-h-[260px]` container (lines 56, 103) — absolute children can't grow the parent, so a long card back overflows/paints past the rounded panel, worst at 375px.
  - Fix: Size the container from content (render the taller face in-flow, or measure both faces) — or add `overflow-y-auto` inside each face with a max-h so long answers scroll instead of bleeding.
- **[med]** `app/(dashboard)/focus/page.tsx` — Subject picker is a raw native `<select>` (line 240) with hand-written border/focus classes — no chevron, native popup, inconsistent height/focus treatment vs ui/select, which sibling toolbox/resistor.tsx already uses.
  - Fix: Swap to the shadcn Select primitive (Select/SelectTrigger/SelectContent) so the control matches the design system on this high-traffic page.
- ✅ `components/planner/today-plan.tsx` — All of today's classes are listed regardless of current time (lines 124–138): at 8pm a 9am class still shows as actionable and inflates the 'N to clear' header count, undermining trust in the plan.
  - Fix: Filter out (or visually mark done) slots whose endTime has passed, and exclude them from the 'to clear' count.
- **[med]** `components/planner/today-plan.tsx` — Row links are `<Link className="block">` (line 174) with no focus-visible styling — keyboard focus falls back to the browser default outline, clipped by the panel's overflow-hidden, unlike the app's ring convention.
  - Fix: Add `rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset` to the Link wrapping each ListRow.
- ✅ `components/toolbox/unit-converter.tsx` — Category switcher is a hand-rolled segmented control (lines 97–113) — a third selection idiom on one page (Tabs above, Button variants on Focus) — and selection is color-only: no aria-pressed, invisible to AT.
  - Fix: Rebuild with Tabs (matches the page shell) or Button variants + `aria-pressed={category === key}`.
- **[med]** `app/(dashboard)/focus/page.tsx` — Confetti colors are hardcoded hex (line 40: #C4501F/#D98324/#3E8E68) that have already drifted from the live tokens (--primary is 20 72% 45%); CLAUDE.md explicitly bans hardcoded hex outside globals.css.
  - Fix: Resolve colors at fire time: getComputedStyle(document.documentElement).getPropertyValue for --primary/--warning/--tertiary, wrapped in hsl(), so confetti tracks the palette.
- **[med]** `app/(dashboard)/review/page.tsx` — Clearing the deck lands on the same EmptyState as never having cards due — 'Check back tomorrow' (line 189) with no completion moment; the progress bar also never renders its 100% state because the panel unmounts first.
  - Fix: When initialCount > 0 and the queue empties, show a distinct session-complete state ('You cleared N cards') — the deck already tracks doneCount/initialCount for this.
- **[low]** `components/toolbox/big-o.tsx` — Hand-rolled `<table>` (line 41) sits beside sibling tabs (ascii-table, si-prefixes) that use ui/Table — two table treatments with different paddings and header styles inside a single tabbed surface.
  - Fix: Rebuild on ui/Table, keeping the `hidden sm:table-cell` example-column collapse (which the other tables should copy — see one-offs).
- **[low]** `components/planner/weakness-radar.tsx` — Recharts Tooltip (line 94) sets contentStyle bg/border from tokens but leaves label/item text on recharts' default #666 — near-invisible on the dark card background.
  - Fix: Add labelStyle/itemStyle with `color: "hsl(var(--foreground))"` (label) and muted-foreground (items) to the Tooltip.
- **[low]** `app/(dashboard)/ai/flashcards/[id]/page.tsx` — Second flashcard reader (line 110) diverges from /review: plain button, text-lg font-medium, StatusLamp Question/Answer vs the 3D flip with font-display text-xl semibold face — two vocabularies for one concept.
  - Fix: Extract review's FlipCard/CardFace into components/shared and use it here (its reduced-motion branch included), keeping StatusLamp as the state cue.
- **[low]** `app/(dashboard)/focus/page.tsx` — Progress ring animates `transition-[stroke-dashoffset] duration-1000` (line 176) while the interval retargets every 250ms — the arc perpetually lags ~1s behind the readout and keeps easing for a second after pause.
  - Fix: Match transition duration to the tick (duration-300) or drop the CSS transition and let the 250ms updates drive the arc directly.

  One-offs noted: focus/page.tsx: StatusLamp reads 'Paused' before the timer has ever started · focus/page.tsx: document.title never shows remaining time · toolbox/page.tsx: every Panel passes bodyClassName="pt-5" · ascii-table.tsx: `max-h-[28rem]` is arbitrary · si-prefixes.tsx: base-unit row highlight (bg-primary/10) conveys meaning by color alone · unit-converter.tsx: switching category silently resets the typed value to '1' · weakness-radar.tsx: long subject names collide on the 300px radar at 375px · review/page.tsx: 'Again' requeues silently and the progress bar stalls

## shell

- **[high]** `components/layout/sidebar.tsx` — Mobile nav sheet has no scroll container: 17 items + 5 group labels + brand is ~800px tall in a fixed h-full SheetContent with body scroll locked — on 375x667 phones Community and Settings are unreachable.
  - Fix: SheetContent className="flex h-full w-60 flex-col bg-surface p-0" and wrap SidebarNav in <div className="flex-1 overflow-y-auto pt-1 pb-4">, mirroring the desktop rail's scroll region.
- ✅ `components/layout/sidebar.tsx` — The mobile SheetContent (line 61) renders no SheetTitle/SheetDescription. Radix Dialog announces an unnamed dialog to screen readers and logs the 'DialogContent requires a DialogTitle' console error on every open.
  - Fix: Add <SheetTitle className="sr-only">Navigation</SheetTitle> (and a sr-only SheetDescription or aria-describedby={undefined}) as the first child of SheetContent.
- ✅ `components/layout/app-shell.tsx` — No skip-to-content link anywhere in the shell: keyboard and screen-reader users tab through ~20 sidebar + topbar controls on every page before reaching content. Fails WCAG 2.4.1 at this quality bar.
  - Fix: First child of AppShell: <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 ...">Skip to content</a>; give <main> id="main" tabIndex={-1}.
- ✅ `components/layout/bottom-nav.tsx` — Bottom-nav active state is color-only (icon+label flip to text-primary, lines 99-112) — no pill or bar. Inconsistent with the sidebar's tinted-pill + location-bar vocabulary and a WCAG 1.4.1 use-of-color concern.
  - Fix: Give the active NavSlot a bg-primary/10 rounded-full pill (optionally a framer-motion layoutId so it slides between slots), matching the rail's active treatment.
- **[med]** `lib/nav.ts` — Grouping is unbalanced: 'Study' carries 9 of 17 items while 'Campus' and 'Account' hold one each, and Settings sits mid-scroll instead of pinned at the rail bottom where premium apps put it.
  - Fix: Split Study (e.g. 'Records': Attendance/Timetable/Marks), fold the one-item Campus/Account groups into an ungrouped tail, and pin Settings to the rail footer next to the collapse control.
- ✅ `components/layout/topbar.tsx` — Topbar gutter is px-4 md:px-8 (line 27) while <main> in app-shell is p-4 md:p-6 — a 32px vs 24px left inset at desktop, so the section label and search pill never align with the PageHeader/content column below.
  - Fix: Change the header to px-4 md:px-6 so topbar content sits on the same vertical gridline as the page content.
- ✅ `components/layout/topbar.tsx` — Two permanent controls for the same collapse preference: the topbar PanelLeft button (lines 39-52) and the sidebar footer button (sidebar.tsx lines 33-55), both with ⌘B hints. Duplicate chrome for one boolean.
  - Fix: Keep the sidebar footer control (it lives with the thing it affects and shows the kbd) and delete the topbar duplicate; keep only the mobile hamburger in the topbar.
- ✅ `components/layout/user-menu.tsx` — 'Profile' and 'Settings' menu items (lines 68-77) both link to the identical /settings URL with no hash or tab param — two labels, one destination reads as a bug to users.
  - Fix: Point Profile at /settings#profile (or the profile tab param) if one exists, otherwise drop the Profile item.
- ✅ `components/layout/sidebar-nav.tsx` — Active-tint alpha differs between modes and uses arbitrary syntax: bg-primary/[0.08] expanded (line 113) vs bg-primary/[0.1] collapsed (line 69). Also h-[18px] w-[18px] icons vs h-4 w-4 elsewhere breaks the 4px scale.
  - Fix: Standardize on bg-primary/10 in both modes (or a --nav-active token) and use h-4 w-4 (or h-5 w-5) icons in the collapsed tiles.
- ✅ `components/layout/sidebar.tsx` — The rail's transition-[width] and the content column's transition-[padding] (app-shell.tsx) still animate under prefers-reduced-motion — globals.css reduced-motion blocks only cover marketing animations.
  - Fix: Add motion-reduce:transition-none to the aside and the padded content wrapper (or extend the global reduced-motion rule to these utilities).
- **[low]** `components/layout/sidebar.tsx` — Collapse buttons use native title= tooltips (sidebar.tsx line 37, topbar.tsx line 44) while collapsed nav icons use the styled Radix Tooltip — two tooltip systems, one slow/unstyled, inside the same rail.
  - Fix: Wrap the surviving collapse control in the shared Tooltip component ('Collapse sidebar · ⌘B') and drop the title attributes.
- **[low]** `components/layout/page-header.tsx` — Eyebrow style (text-[10.5px] uppercase tracking-[0.08em]) is hand-copied in page-header, sidebar-nav group labels, and dashboard/page.tsx; doc says 'mono' but no font-mono; only 1 of 15 pages uses the eyebrow prop.
  - Fix: Extract one .eyebrow utility (pick 10px or 11px on the scale), apply font-mono or fix the comment, and either adopt the eyebrow across the 15 pages or remove the prop.
- ✅ `components/layout/theme-toggle.tsx` — aria-label is a static 'Toggle theme' (line 14) — screen-reader users can't tell current state or the result of pressing; also the Moon icon is position:absolute inside a Button that isn't position:relative.
  - Fix: Make the label dynamic (`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`) and add className="relative" to the Button.
- ✅ `components/layout/bottom-nav.tsx` — The raised AI button uses generic shadow-lg (line 61) while its host capsule uses the design system's warm-shadow-lg — a cool grey Tailwind shadow sits directly beside the warm Ember elevation tier.
  - Fix: Replace shadow-lg with warm-shadow-lg (or a primary-tinted variant) so the raised button shares the two-tier warm elevation system.

  One-offs noted: app-shell.tsx ⌘B handler doesn't exclude Shift/Alt, so Cmd+Shift+B (devtools-adjacent) als · Bottom nav gives a slot to Community but not Attendance · Sidebar nav is aria-label="Main" while bottom nav is aria-label="Primary" · Collapsing swaps to icon layout instantly while the width animates 200ms · Topbar section label shows only the group page name on detail routes (/subjects/[id] → 'Su · Sidebar brand row (~66px) and the h-14 topbar don't share a height, so the rail content st · lib/nav.ts comment 'links may 404 until their page lands' is stale

## Next-tranche priorities (deferred by design, not forgotten)

1. Dashboard: gate the verdict hero + agenda on their loading states (both flash
   false empty states today); surface fetch errors instead of confident empties;
   caution-band verdict tone; verdict above stats on mobile.
2. Rows-as-links on the dashboard (subjects → detail, agenda → /tasks, classes →
   /timetable) — the hover tint currently promises interactivity it doesn't have.
3. Consolidate empty states on EmptyState and stat tiles on StatCard; heatmap
   ramp onto --heat-* tokens; native selects onto ui/select (focus, timetable
   dialog, marks forms).
4. Timetable: Sunday is saveable (dialog + onboarding wizard) but the grid renders
   MON–SAT — a Sunday class silently never appears. Add a conditional SUN column.
5. Notes/files can never be assigned a subject from the UI, so subject-detail
   Notes/Files panels are permanently empty — needs a subject picker (product
   gap, post-launch).
6. notes/[id] title + tags + notes search have no visible focus indicator;
   subjects/[id] avatar ink fails AA on light subject colors.
7. Re-run the 7 dead audit areas.

---

# Round 2 — the remaining 7 areas (run 2026-07-28 late evening, wf_2a58fca1-f45)

The 12-area audit is now COMPLETE. ✅ = fixed on `fix/audit-round-2` (`36fb506`/`17bdf6d`). Open items below are **round 3**.

## control-shared

- ✅ `components/shared/command-palette.tsx` — listRef (line 66) is attached to the max-h-80 scroll list but never used: ArrowDown past ~7 results moves the active highlight below the fold with no scroll — keyboard users navigate blind in the flagship ⌘K surface.
  - Fix: useEffect on `active`: listRef.current?.children[active]?.querySelector("button")?.scrollIntoView({ block: "nearest" }).
- **[high]** `components/shared/command-palette.tsx` — No combobox semantics: input lacks role=combobox/aria-expanded/aria-activedescendant, ul lacks role=listbox, items lack role=option/aria-selected; "Searching…" and "Nothing matches" are never announced.
  - Fix: Implement the combobox pattern: ids on options, aria-activedescendant tracking `active`, role=listbox/option with aria-selected, aria-live="polite" on the status/empty row.
- ✅ `components/shared/stat-card.tsx` — Ring variant animates via inline style transition "stroke-dashoffset 0.8s ease" (line 85); motion-reduce: utilities cannot override inline styles, so reduced-motion users still get the sweep.
  - Fix: Replace the inline style with MasteryRing's classes: transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none.
- ✅ `components/control/gauge.tsx` — Arc filter hardcodes drop-shadow with hsl(var(--primary)/0.45) (line 111): a danger/warn gauge glows ember orange under a red arc, contradicting the component's own "no glow" contract.
  - Fix: Delete the filter (matches the documented restrained design), or if glow is kept, derive it from the tone color variable instead of --primary.
- ✅ `components/shared/mastery-ring.tsx` — Three arc implementations (gauge, mastery-ring, stat-card) re-derive r/circ/dashoffset with three animation systems (framer spring, class transition, inline style) and two track colors (--border vs --muted).
  - Fix: Extract one <ArcRing> SVG primitive (track token, tone color, motion-safe transition) and have Gauge, MasteryRing, and StatCard ring consume it.
- **[med]** `components/ui/skeleton.tsx` — No skeleton variants: 17 pages hand-roll <Skeleton> blocks with inconsistent radii (rounded-md vs rounded-xl) and guessed heights that don't match Panel/ListRow/StatCard geometry, so loading and loaded layouts shift.
  - Fix: Add Panel.Skeleton, ListRow.Skeleton, StatCard.Skeleton (ring + flat) matching real paddings/radii/heights; migrate pages. Consider neutral bg-muted over the warm bg-primary/10 pulse.
- **[med]** `components/shared/stream-picker.tsx` — Option buttons have no focus-visible style (the focus-ring sweep covered ui/ primitives only) so Tab shows no indicator, and selection is conveyed only by border color + check icon — no radiogroup/aria-checked semantics.
  - Fix: Add focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none to each option; wrap in role="radiogroup" with role="radio" + aria-checked per option.
- **[med]** `components/shared/mastery-ring.tsx` — Rings expose bare numbers with no accessible context: MasteryRing reads as "62" (no unit, no name), StatCard ring similarly; the arc value itself is aria-invisible.
  - Fix: role="img" + aria-label (e.g. `Mastery ${clamped}%`, or `${label}: ${display}` in StatCard) on the wrapper; aria-hidden on the SVG and inner number.
- **[med]** `components/ui/notch-card.tsx` — Three container primitives coexist: NotchCard is literally `panel rounded-xl` (its doc admits it is identical to .panel), Panel adds a header, and ui/card is a third voice still in use — new code has no obvious pick.
  - Fix: Converge on Panel as the one surface; make NotchCard a deprecated re-export, migrate the few ui/card call sites, document Card as form/dialog-internal only.
- **[low]** `components/control/panel.tsx` — Five dead compatibility props linger across the vocabulary — Panel ticks/scan, StatusLamp pulse, TiltCard max, NotchCard size/corner — each with eslint-disable; they invite new call sites to pass props that do nothing.
  - Fix: Codemod call sites to drop the retired props, then delete them (keep TiltCard/NotchCard as thin deprecated aliases if churn matters).
- **[low]** `components/shared/list-row.tsx` — hover:bg-muted/50 is baked into a presentational component, so non-interactive rows (plain data lists) still light up and promise a click; rounded-lg combined with border-b also curves the divider inset at row corners.
  - Fix: Gate the tint behind an `interactive` prop (or apply from the Link/button wrapper via group-hover), and drop rounded-lg when the divider border is present.
- **[low]** `components/shared/empty-state.tsx` — action is onClick-only, but most empty-state CTAs navigate ("Add your first subject") — call sites lose real link semantics: no cmd-click, no middle-click, wrong role for screen readers.
  - Fix: Accept action as {label, onClick?} | {label, href}; render href via <Button asChild><Link href/></Button>.

## ui-primitives

- ✅ `components/ui/dialog.tsx` — All overlay primitives (dialog, alert-dialog, sheet, select, dropdown-menu, tooltip) run tailwindcss-animate zoom/slide/fade with no prefers-reduced-motion guard; the motion-reduce sweep covered app chrome only.
  - Fix: In globals.css add: @media (prefers-reduced-motion: reduce) { .animate-in, .animate-out { animation-duration: 0.01ms !important } } — covers every data-[state] animation in one rule.
- ✅ `components/ui/select.tsx` — SelectTrigger uses focus: (not focus-visible:), so the ring flashes on every mouse click. Same misuse on DialogClose, SheetClose (focus:ring-2), and Badge carries focus:ring-2 on a div that can never receive focus.
  - Fix: Switch SelectTrigger, DialogClose, SheetClose to focus-visible:ring-2 focus-visible:ring-ring; delete the dead focus: classes from badge.tsx.
- **[med]** `components/ui/button.tsx` — Button has no loading prop and no active/pressed state; 6 call sites (waitlist, community, plan-actions, telegram-link, whatsapp-link, onboarding-wizard) each hand-roll Loader2 spinners with divergent markup.
  - Fix: Add loading?: boolean rendering Loader2 + disabling, and an active: treatment (e.g. active:translate-y-px or the existing .pressable vocabulary) to buttonVariants base.
- **[med]** `components/ui/input.tsx` — 7 files (task/habit/class-slot dialogs, onboarding, carried-attendance, contact, focus) re-declare an ad-hoc input class: text-sm at 375px triggers iOS zoom-on-focus; no disabled state; border-border not border-input.
  - Fix: Replace the ad-hoc strings with <Input> (or export inputVariants from input.tsx for the rare bare cases) so height, text-base→md:text-sm, disabled and focus styling stay uniform.
- ✅ `components/ui/dialog.tsx` — DialogContent (and AlertDialogContent) is w-full with sm:rounded-lg — at 375px it spans edge-to-edge with square corners, and with no max-h/overflow handling long dialogs clip off-screen unscrollably.
  - Fix: Use w-[calc(100%-2rem)] rounded-lg max-h-[calc(100dvh-4rem)] overflow-y-auto (keep sm:max-w-lg) in both dialog.tsx and alert-dialog.tsx.
- **[med]** `components/ui/button.tsx` — Focus ring width splits: button/input/textarea/checkbox use focus-visible:ring-1 while the redesign sweep standardized ring-2 across nav/topbar/pages (24 uses), and tabs adds ring-offset-2 that nothing else uses.
  - Fix: Standardize on focus-visible:ring-2 focus-visible:ring-ring (no offset) across button, input, textarea, checkbox, select, tabs so primitives match the swept app chrome.
- **[med]** `components/ui/card.tsx` — Two card voices: Card ships stock 'border bg-card shadow' (heavier, no dark inset light-catch) while NotchCard/.panel is the documented one card treatment (25 files); Card's rounded-xl isn't tied to --radius.
  - Fix: Restyle Card base to 'panel rounded-xl' so both primitives share the .panel elevation; map xl to a --radius-derived value in tailwind.config borderRadius.
- **[low]** `components/ui/sheet.tsx` — Overlay scrim is hardcoded bg-black/80 in sheet, dialog and alert-dialog — pure cold black at 80% against the warm Ember palette, duplicated in 3 files (with a stray double space in two).
  - Fix: Define a warm --scrim token in globals.css (e.g. 20 30% 4%) and use bg-[hsl(var(--scrim)/0.6)] in all three overlays; consider a light backdrop-blur-sm for the Stripe-grade read.
- ✅ `components/ui/skeleton.tsx` — Skeleton uses bg-primary/10 — with the saturated ember orange primary every loading screen (6+ dashboard pages) pulses faintly orange instead of neutral, and animate-pulse has no reduced-motion guard.
  - Fix: Change to bg-muted (or bg-foreground/[0.06]) and add motion-reduce:animate-none.
- ✅ `components/ui/badge.tsx` — Badge is a non-interactive div yet its default/secondary/destructive variants carry hover:bg-*/80 — static status chips (plan, stream, attendance bands) dim on hover, falsely signaling clickability.
  - Fix: Remove hover: and focus: classes from badgeVariants base/variants; if a clickable badge is ever needed, add an explicit 'interactive' variant.
- ✅ `components/ui/sheet.tsx` — Sheet opens at duration-500 and closes at 300 — a half-second slide-in reads sluggish against the Linear bar and against the app's own 150–200ms transition vocabulary.
  - Fix: Tighten to data-[state=open]:duration-300 data-[state=closed]:duration-200 (ease-in-out already set).
- **[low]** `components/ui/textarea.tsx` — Input, textarea and select trigger have no aria-invalid styling (no call site sets it either), so form errors rely on nearby text alone; textarea also drops input's transition-colors.
  - Fix: Add aria-invalid:border-destructive aria-invalid:ring-destructive/30 to input/textarea/select trigger, restore transition-colors on textarea, and set aria-invalid at form call sites.

## tasks-attendance

- ✅ `app/(dashboard)/attendance/page.tsx` — Line 116 treats undefined subjects as empty: while useSubjects is fetching, the page renders the 'No subjects yet' EmptyState, so every visit flashes the wrong state. No loading skeleton exists.
  - Fix: Gate on useSubjects isLoading first and render PageHeader + panel-shaped Skeletons (as tasks/page.tsx:191 does); show EmptyState only after the fetch settles empty.
- ✅ `components/tasks/task-item.tsx` — L104: Edit/Delete are opacity-0 group-hover:opacity-100 — invisible yet tappable on touch (accidental deletes), and keyboard focus lands on invisible buttons. Same in habit-item.tsx:100 and attendance page.tsx:243.
  - Fix: Add group-focus-within:opacity-100 focus-visible:opacity-100 plus a touch fallback (opacity-100 sm:opacity-0, or an overflow menu); apply to habit-item.tsx and attendance/page.tsx:243.
- **[high]** `components/tasks/task-board.tsx` — L86-94: board cards are <div draggable onClick> — no role, tabIndex, or key handler — and priority moves exist only via drag. Keyboard/AT users cannot open or re-prioritise tasks from Board view (WCAG 2.1.1).
  - Fix: Make the card focusable (role=button, tabIndex=0, Enter/Space triggers onEdit) and add a non-drag move affordance, e.g. a per-card priority menu calling onMove.
- **[med]** `components/attendance/bunk-calculator.tsx` — L87-96: threshold slider commits only on onMouseUp/onTouchEnd, so arrow-key changes never save; the range and the 'If I skip' number input have no accessible name — their labels are bare spans.
  - Fix: Commit via onPointerUp + onKeyUp (or debounced onChange); associate 'Minimum required' and 'If I skip' with their controls via htmlFor/id or aria-label.
- **[med]** `app/(dashboard)/tasks/page.tsx` — Focus-ring sweep missed all raw <button>s here: view tabs (l.163), subject chips, mark buttons, calendar day chips, habit day pills fall back to UA default outline, not the ring-ring token shadcn Buttons use.
  - Fix: Add focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring (matching button.tsx) to raw buttons or a shared chip class; sweep attendance/page.tsx, task-calendar.tsx, habit-dialog.tsx.
- **[med]** `app/(dashboard)/tasks/page.tsx` — L163-175: the 4-view switcher (and subject selector, attendance/page.tsx:148) marks the active item by colour alone — no aria-pressed/tablist semantics, so SRs announce identical buttons with no selected state.
  - Fix: Add aria-pressed={active} (or role=tablist/tab + aria-selected) to both groups; pair the tint with a non-colour cue (add weight shift to subject chips).
- **[med]** `components/attendance/tick-strip.tsx` — L67: the threshold marker rides cell i+1 === thresholdAt, but cells are sliced to MAX_CELLS=60 — once ceil(reqPct*total) > 60 (e.g. 90 classes at 75%) the marker silently disappears, defeating the strip.
  - Fix: When total > MAX_CELLS, scale the marker index (round(thresholdAt/total*renderedCells)) so the 'above the line' reading survives long terms.
- **[med]** `components/tasks/task-dialog.tsx` — L104-152: every label-mono <label> lacks htmlFor and controls lack ids — no programmatic association, SRs announce unlabeled fields, clicking a label does nothing. Same throughout habit-dialog.tsx.
  - Fix: Give each control an id + htmlFor, or wrap the control inside the label as carried-attendance.tsx already does; fix both dialogs.
- **[low]** `components/tasks/task-board.tsx` — Board columns (l.62) and calendar month-nav/unscheduled strip (task-calendar.tsx:60,153) use `panel rounded-md`, while Panel, the tab bar, skeletons and empty states on the same page are rounded-xl.
  - Fix: Use rounded-xl (or render through <Panel>) for the board columns and both task-calendar panel surfaces; reserve rounded-md for controls.
- **[low]** `app/(dashboard)/tasks/page.tsx` — L259-274 and habits-view.tsx:40-55 hand-roll empty states (solid panel, rounded-xl, lg heading) while attendance uses shared EmptyState (dashed rounded-2xl ticket) — two empty-state vocabularies across siblings.
  - Fix: Replace both hand-rolled blocks with <EmptyState icon={CheckSquare/Flame} title description action> so the dashed-ticket treatment is uniform.
- ✅ `components/tasks/task-dialog.tsx` — Tone styling drops to inline style={}: priority buttons override variant with hsl(var(--tone))/0.12 (l.165); drop highlight inline boxShadow (task-board.tsx:63); row tint inline color (attendance page.tsx:355).
  - Fix: Use conditional tone classes (bg-warning/10 text-warning, ring-primary/50) via cn(), mirroring PRIORITY_TAG in task-item.tsx; keep inline style only for truly dynamic values (bar widths).
- **[low]** `components/tasks/task-calendar.tsx` — At 375px the 7-col grid yields ~45px cells; task chips (dot + text-[11px] + truncate, l.124-140) render 1-2 characters and are tap targets well under 44px, making the month view guesswork on phones.
  - Fix: Below sm, collapse day chips to dots + count (reuse the +N pattern) or offer a stacked agenda list for the month.

## ai-community-digest

- ✅ `app/(dashboard)/ai/page.tsx` — Deck list rows (line 360) are <li onClick> with cursor-pointer — not focusable, no role, no keyboard activation, no focus ring. Flashcard decks are unreachable without a mouse.
  - Fix: Render each row as a <Link href={`/ai/flashcards/${d.id}`}> (ListRow's documented contract) with focus-visible:ring-2 ring-ring; drop onClick from the li.
- **[high]** `app/(dashboard)/ai/chat/page.tsx` — h-[calc(100dvh-8.5rem)] (line 151): mobile shell chrome is 10.5rem (h-14 topbar + p-4 + pb-24), so at 375px the composer sits behind the bottom nav; desktop chrome is 6.5rem, leaving 2rem dead space.
  - Fix: Use h-[calc(100dvh-10.5rem)] md:h-[calc(100dvh-6.5rem)], or make the chat page a flex child that fills main (min-h-0 flex-1) instead of a hardcoded viewport calc.
- **[high]** `app/(dashboard)/digest/page.tsx` — Fetch errors render as empty states: useDigest error shows "Nothing to brief yet" (line 37); same in community ("Nothing here yet") and flashcards/quiz ("not found"). A network failure reads as "no data".
  - Fix: Branch on isError from each useQuery: show an error Panel with a Retry button (refetch); keep the empty copy for successful empty responses.
- ✅ `app/(dashboard)/ai/page.tsx` — Count slider (line 268) uses appearance-none but no ::-webkit-slider-thumb/::-moz-range-thumb styles exist in src — Chrome/Safari draw no thumb, and accent-primary is dead. Just a bare 6px track.
  - Fix: Add a styled thumb in globals.css (input[type=range]::-webkit-slider-thumb { appearance:none; 16px round bg-primary } + -moz twin), shared with bunk-calculator which has the same bug.
- **[med]** `app/(dashboard)/ai/chat/page.tsx` — Streamed replies (message list, line 188) have no aria-live region — screen readers never hear the answer. Typing dots animate-bounce with no motion-reduce guard; scrollTo smooth ignores reduced motion.
  - Fix: Add aria-live="polite" (announce on stream completion, not per-chunk), motion-reduce:animate-none on the dots, and gate behavior:"smooth" behind a prefers-reduced-motion matchMedia check.
- **[med]** `app/(dashboard)/ai/quiz/[id]/page.tsx` — Answer options (line 164) are plain buttons: no radiogroup/aria-checked semantics, default browser outline instead of the app focus ring. Progress bar (line 154) is a bare div, no role or aria-valuenow.
  - Fix: Wrap options in role="radiogroup", give each role="radio" aria-checked, add focus-visible:ring-2 ring-ring; add role="progressbar" aria-valuenow/min/max to the progress track.
- **[med]** `app/(dashboard)/ai/chat/page.tsx` — onKeyDown (line 142) sends on Enter without an isComposing guard — for IME users (Indic transliteration, an India-first audience) committing a composition with Enter fires the message mid-word.
  - Fix: Bail when e.nativeEvent.isComposing (or e.keyCode === 229) before the Enter-to-send branch.
- **[med]** `app/(dashboard)/ai/flashcards/[id]/page.tsx` — The flip card (line 110) is a full-width button with no focus-visible ring and no hover affordance beyond the cursor; a study tool also has no arrow-key/space navigation between cards.
  - Fix: Add focus-visible:ring-2 ring-ring ring-inset + a subtle hover:bg-muted/40; add a keydown handler (ArrowLeft/ArrowRight = go, Space = flip) on the page.
- **[low]** `app/(dashboard)/community/page.tsx` — Filter row misalignment: both SelectTriggers are forced to h-10 (lines 180, 196) beside the h-9 search Input — a 4px height mismatch in one row, off the h-9 control scale used everywhere else.
  - Fix: Drop the h-10 overrides so the selects inherit the shared h-9; keep bg-surface.
- **[low]** `app/(dashboard)/community/page.tsx` — Three empty-state treatments in one area: community hand-rolls a solid card with a round icon bubble (line 312), the AI decks panel uses a bare <p> (ai/page.tsx line 378), digest uses the shared dashed-ticket EmptyState.
  - Fix: Use EmptyState (variant="row" inside Panels) in community and the AI decks list; pass the Pro-gate note or a Generate action as the action prop.
- **[low]** `components/ai/explanation-view.tsx` — ExplanationView/MindMapView render ad-hoc rounded-2xl bg-surface cards inside an already-carded Panel (rounded-xl) — card-on-card with mismatched radius; the rounded-xl Skeleton swaps to a rounded-2xl result.
  - Fix: Drop the outer border/bg/rounded-2xl wrapper from both views (let the parent Panel be the card), or standardize on rounded-xl to match the panel scale and the skeleton.
- **[low]** `app/(dashboard)/community/page.tsx` — Search (line 159) only applies on form submit (Enter) — no button, no hint, and clearing the field doesn't reset results until Enter, so typed-but-unsubmitted text silently shows stale results.
  - Fix: Debounce setQ from the input (250-300ms) and drop the submit-only flow, or add a visible submit affordance and reset q when the input is cleared.

## settings-onboarding-admin

- **[high]** `app/admin/(panel)/layout.tsx` — Admin is dark-locked via .v2-landing, but the sidebar Sheet, topbar DropdownMenu and confirm dialog portal to document.body outside that scope: in light theme they render light-on-dark. ThemeToggle is dead here.
  - Fix: Add the v2-landing class to SheetContent/DropdownMenuContent/dialog in admin components; drop ThemeToggle from AdminTopBar (or un-lock admin).
- ✅ `app/(dashboard)/settings/page.tsx` — TabsTrigger labels use `hidden sm:inline` (lines 114-126), so below 640px the four tab triggers are icon-only with no accessible name; display:none removes the text from the accessibility tree.
  - Fix: Change label spans to `sr-only sm:not-sr-only` (or add aria-label per trigger) so mobile tabs stay named.
- **[high]** `components/onboarding/onboarding-wizard.tsx` — Wizard gives AT no step context: progress bar is bare divs (line 276), step changes are unannounced, labels in steps 5/6 have no htmlFor/id, and step-8 subject/day/time selects have no accessible name.
  - Fix: Add role=progressbar + sr-only "Step n of 9" (aria-live=polite), pair labels/controls via htmlFor/id, aria-label the timetable selects and time inputs.
- **[med]** `components/shared/stream-picker.tsx` — All pick-one controls (stream cards, mode cards, year grid, branch/attendance chips, settings theme buttons) convey selection by border color plus a Check icon only; no aria-pressed or radio semantics anywhere.
  - Fix: Wrap each group in role=radiogroup, options get role=radio + aria-checked (or aria-pressed); applies to stream-picker, onboarding-wizard, settings Appearance.
- **[med]** `components/onboarding/onboarding-wizard.tsx` — Step 7 mixes shadcn Input (h-9, border-input, 16px mobile) and raw fieldClass inputs (py-2, border-border, 14px) in one items-end row: misaligned heights, and 14px triggers iOS auto-zoom on fieldClass fields at 375.
  - Fix: Make fieldClass match Input: h-9, text-base md:text-sm, border-input, focus-visible ring; or use the Input component for all fields.
- **[med]** `components/settings/digest-prefs.tsx` — Toggles are 16px native checkboxes (accent hack, role=switch) and the mutation updates cache only onSuccess with no pending state: on slow networks the control sits unchanged after a click and reads as a checkbox.
  - Fix: Use shadcn Switch; optimistic-update onMutate or disable rows while update.isPending; change the select focus: ring to focus-visible.
- **[med]** `app/(dashboard)/settings/page.tsx` — Settings and all three admin pages hand-roll the old boot header (text-3xl font-bold, stray mt-1, empty eyebrow markup in admin/page.tsx:52 and sales/page.tsx:25) while PageHeader is text-2xl font-semibold on 15 pages.
  - Fix: Use PageHeader (StatusLamp/actions fit its action slot) on settings + admin pages, or match its scale and delete the leftover empty divs.
- **[med]** `components/onboarding/onboarding-wizard.tsx` — The wizard's custom buttons (mode cards, college suggestions, chips, year grid, X removes) and StreamPicker options set no focus-visible styles: keyboard users get the UA default outline, off-pattern vs the ring sweep.
  - Fix: Add focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring (matching button.tsx) to every raw button in the wizard and stream-picker.
- **[low]** `app/admin/(panel)/page.tsx` — Product-usage KPI row uses lg:grid-cols-7: ~144px tiles inside the max-w-6xl column at 1440, cramping text-2xl readouts and the 'Telegram linked' label; sm:grid-cols-3 leaves a one-tile orphan row.
  - Fix: Use grid-cols-[repeat(auto-fit,minmax(150px,1fr))] or split 4+3 like the Waitlist section's sm:2/lg:4 rhythm.
- **[low]** `components/admin/ui.tsx` — KpiReadout (line 29) and admin external-link cards use rounded-md while the redesigned card treatment (Panel) is rounded-xl; KpiReadout/WaitlistTable also still pass retired tick-corners/glow-primary/scan no-op classes.
  - Fix: Switch admin tiles and link cards to rounded-xl and delete the neutralized tick-corners/glow-primary/scan references.
- **[low]** `app/admin/(panel)/waitlist/page.tsx` — Section title is passed pre-uppercased, `SIGNUPS (LATEST 200)` (line 58), while every other admin Section is sentence case; label-mono sets no text-transform, so casing is author-controlled and inconsistent.
  - Fix: Pass sentence case ("Latest signups") and move the count into the Section action slot or a Badge.
- **[low]** `app/admin/(panel)/page.tsx` — The missing-table banner (line 66) tells the founder to run `npm run db:push`, a retired command (renamed danger:db:push); schema changes now go through Prisma Migrate.
  - Fix: Update copy to "run npm run db:deploy (applies pending migrations)".

## states

- **[high]** `app/(dashboard)/subjects/page.tsx` — No dashboard page reads isError. After a 500/network failure `subjects ?? []` renders the "Add your first subject" empty state as truth — looks like data loss. Same on tasks, notes, files, community.
  - Fix: Add an isError branch on every list page: EmptyState with "Couldn't load — Retry" wired to refetch(). A shared <QueryState> wrapper around the loading/error/empty ternary fixes all pages once.
- ✅ `app/(dashboard)/layout.tsx` — No error.tsx exists anywhere under src/app. Any render-time throw in the authenticated app white-screens into Next's unstyled default — no brand, no recovery path.
  - Fix: Add app/(dashboard)/error.tsx (and a root error.tsx): PageHeader + EmptyState styling, "Something broke" copy, reset() button. ~30 lines, reuses existing vocabulary.
- ✅ `app/(dashboard)/attendance/page.tsx` — Line 116: `if (!subjects || subjects.length === 0)` shows the "No subjects yet" EmptyState while useSubjects is still loading — a false dead-end flash on every visit.
  - Fix: Destructure isLoading from useSubjects and render selector/panel skeletons first; only show "No subjects yet" once isLoading is false and the list is truly empty.
- **[med]** `hooks/use-subjects.ts` — 14 hooks coerce 503 (and 404) into successful empty data, cached 30s+. A down backend in prod renders as an empty account: digest says "Nothing to brief yet", subjects shows onboarding.
  - Fix: Coerce only 401 (signed-out). Let 503/5xx throw into the isError path (finding 1); keep 404-means-missing only on detail fetches like useNote.
- **[med]** `hooks/use-tasks.ts` — Task toggle (useUpdateTask) waits a round-trip + refetch before the check renders; no pending state, so ticks lag and double-clicks double-toggle. Habit ticks on the same page are optimistic.
  - Fix: Add onMutate to useUpdateTask mirroring use-habits.ts:119: cancel queries, patch the cached task's `completed`, roll back onError. Tasks page already toasts the failure.
- **[med]** `app/(dashboard)/focus/page.tsx` — Lines 75-80: toast.success("Logged N min") and confetti fire as soon as logSession.mutate() is dispatched. On failure the user sees "Logged 25 min" then "Couldn't log this session".
  - Fix: Move toast.success + fireConfetti into the mutation's onSuccess callback; keep the mode/timer transition immediate so the flow still feels instant.
- **[med]** `app/(dashboard)/notes/[id]/page.tsx` — scheduleSave (line 41): on autosave failure the StatusLamp shows "Saving…" forever — a failed save looks in-flight, nothing retries, and navigating away drops the edit silently.
  - Fix: Track saved as "saved" | "saving" | "error". On catch, set "error" and render StatusLamp tone=danger label="Not saved — retry" that re-runs the pending patch.
- **[med]** `app/(dashboard)/marks/page.tsx` — Marks (line 210) and digest (digest/page.tsx:28) loading branches drop the PageHeader — the title pops in after load — and the marks skeleton doesn't match the final 2-col panel grid.
  - Fix: Render the real PageHeader during load (title is static) with a skeleton action slot, and shape skeletons to final geometry: 2-col grid of h-64 panels on marks, stacked panels on digest.
- **[med]** `app/(dashboard)/community/page.tsx` — Lines 312-321: the library empty state always says "Nothing here yet. Be the first to share…" even when search/stream/university filters returned zero matches — a misleading dead-end.
  - Fix: When q/stream/universityId is active, show "No matches for these filters" with a "Clear filters" action resetting search, stream and university state.
- **[low]** `app/(dashboard)/tasks/page.tsx` — Two empty-state systems: subjects/tasks/notes/files hand-roll solid panel empties (rounded-xl, text-lg) while other pages use the shared dashed EmptyState ticket (rounded-2xl, text-base).
  - Fix: Migrate the four hand-rolled empties to <EmptyState> (it already supports the action button), so radius, border, icon chip and type scale match across all pages.
- **[low]** `app/(dashboard)/files/page.tsx` — Delete feedback inconsistent: subjects/tasks/timetable toast success but files (line 57), marks and attendance deletes are silent. Error copy has 5 variants; multi-file upload toasts per file.
  - Fix: Standardize: success toast on every delete ("File deleted"), one error phrasing app-wide, and a single aggregate toast for multi-file uploads ("3 files uploaded").
- **[low]** `hooks/use-community.ts` — useCommunity (line 48) keys on {universityId, q, stream} with no placeholderData — every filter change collapses the library to skeletons and back, so filtering feels like a full reload.
  - Fix: Add `placeholderData: keepPreviousData` so the previous list stays visible (optionally dimmed via isPlaceholderData) while the filtered result loads.

## a11y

- **[high]** `components/tasks/task-dialog.tsx` — ~55 inputs across all form dialogs (task/subject/habit/assessment, onboarding, community, AI) pair a sibling <label> with no htmlFor and no input id — no association; SRs announce unlabeled fields.
  - Fix: Add a small Field wrapper (useId + <label htmlFor> passing id to the input), or adopt shadcn <Label htmlFor>; sweep every dialog and page form.
- ✅ `app/(dashboard)/ai/page.tsx` — Line 360: flashcard-deck rows are <li onClick={router.push(...)}> — no link/button, no tabIndex, no role, no focus style. Keyboard users cannot open a deck and SRs don't expose the rows as interactive.
  - Fix: Wrap each row's content in <Link href={`/ai/flashcards/${d.id}`}> with the standard focus-visible ring; remove onClick from the <li>.
- ✅ `app/(dashboard)/attendance/page.tsx` — Row actions appear only on hover (opacity-0 group-hover:opacity-100): attendance:243, task-item.tsx:104, habit-item.tsx:100. The buttons stay in tab order but remain invisible while keyboard-focused.
  - Fix: Add group-focus-within:opacity-100 focus-visible:opacity-100 to each hidden action container in all three files.
- **[med]** `components/shared/command-palette.tsx` — ⌘K palette lacks combobox ARIA: no role/aria-expanded/aria-activedescendant on the input; results are plain buttons without option/aria-selected; status text isn't live-announced. Selection is silent for SRs.
  - Fix: role="combobox" + aria-activedescendant on the input; role="listbox" on the ul, role="option" + aria-selected + ids on rows; put the status line in an aria-live="polite" region.
- **[med]** `components/layout/sidebar-nav.tsx` — Line 97: nav group headings are text-muted-foreground/60 at 10.5px — roughly 2.4:1 against the light background (admin-sidebar.tsx:22 uses /70, similar). Far below the 4.5:1 AA floor.
  - Fix: Drop the opacity modifier — full muted-foreground is ~5:1 in both themes; the uppercase + tracking already carries the hierarchy.
- **[med]** `components/layout/page-header.tsx` — Line 26 (and dashboard/page.tsx:174): the PageHeader eyebrow uses text-muted-foreground/80 at 10.5px — about 3.4:1 in light mode, failing AA; dark mode passes, so it only breaks for light-theme users.
  - Fix: Use full-strength text-muted-foreground; if a quieter tone is wanted, mint a dedicated eyebrow token tuned to >=4.5:1 in both themes.
- **[med]** `components/notes/note-editor.tsx` — Toggle state is visual-only: editor format toggles (line 38 bg tint), attendance subject pills (attendance page:149), focus presets — no aria-pressed anywhere, so SRs can't tell active from inactive.
  - Fix: Add aria-pressed={active} to the format buttons and preset pills; make the attendance subject picker a radiogroup (or add aria-pressed) so the selection is announced.
- **[med]** `components/tasks/task-item.tsx` — Line 17: the Medium chip is text-warning on bg-warning/10 at 11px — light-mode --warning (28 68% 42%) computes to ~4.1:1, under AA for small text; the same token is used for caution text elsewhere.
  - Fix: Darken light-mode --warning to ~28 70% 36% (verify >=4.5:1 on background and on the /10 tint), mirroring the --primary lightness split already documented in globals.css.
- **[med]** `components/dashboard/study-heatmap.tsx` — Lines 101–128: heatmap cells are divs with title + hover-only tooltip — not focusable, no text alternative; the 15-week grid is invisible to keyboard and SR users (TickStrip solved the same problem with role=img).
  - Fix: Give the grid role="img" with a summary aria-label (total minutes, active days), and/or make cells tabbable with the tooltip shown on focus via group-focus-within.
- **[low]** `app/(dashboard)/attendance/page.tsx` — Raw buttons missed by the focus-ring sweep — attendance subject pills (line 149) and palette result rows — have no focus-visible utilities, falling back to the UA default outline and breaking the ring vocabulary.
  - Fix: Add the house pattern (focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring) to these raw <button> elements.
- **[low]** `app/(dashboard)/ai/chat/page.tsx` — Zero aria-live regions exist in the app: AI chat replies and generation/loading states render silently for SR users; sonner toasts are the only announced feedback.
  - Fix: Wrap the chat message list in role="log" aria-live="polite" and announce generation start/completion; audit other async panels for the same.

## Round 3 — structural items (deliberately not rushed)

1. Shared `<QueryState>` wrapper: every list page renders a fetch failure as a confident empty state (hooks return [] on error). One wrapper fixes subjects/tasks/notes/files/community/digest at once.
2. Button `loading` prop + pressed state; 6 call sites hand-roll spinners.
3. Input consolidation: 7 files re-declare ad-hoc input classes (incl. iOS zoom-on-focus via text-sm at 375px).
4. Card → .panel unification; warm --scrim token for the three overlay scrims.
5. One <ArcRing> primitive under Gauge/MasteryRing/StatCard (three arc implementations, three animation systems).
6. ⌘K combobox ARIA (role/aria-activedescendant/listbox) on top of the shipped scroll-follow.
7. Form label association sweep (~55 unlabelled inputs across dialogs + onboarding); onboarding wizard progress/step announcements.
8. Admin dark-lock portals (Sheet/menus escape .v2-landing scope); chat page height calc; task-board keyboard drag alternative.
