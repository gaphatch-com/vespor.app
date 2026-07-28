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
