# Vespor — Sprint 2 PRD
**Dashboard + Subjects + Notes + Files**
*Jul 3 – Jul 9, 2026 · SCHOLV1 · Days 8–14*

---

## Sprint Overview

| Field | Value |
|-------|-------|
| Sprint | 2 of 5 |
| Name | Dashboard + Subjects + Notes + Files |
| Dates | July 3 – July 9, 2026 |
| Jira Epic | VESPORV1-2 |
| Stories | VESPORV1-12 to VESPORV1-18 |
| Story Points | 33 SP total |
| Goal | Home dashboard, subject library, subject detail, file upload, notes editor, and task tracker — all wired to real Supabase data |

### Sprint Goal
By end of Day 14, a student must be able to: create subjects, upload files, write notes, create tasks, and see all their activity on the home dashboard — with real data persisted in Supabase.

### Definition of Done
- [ ] Dashboard loads real data from Supabase (no mock data)
- [ ] Subject CRUD works end-to-end
- [ ] File upload writes to Supabase Storage and creates a `storage_files` row
- [ ] Notes auto-save to Supabase with TipTap content
- [ ] Tasks create, update, and delete from DB
- [ ] All new pages are responsive at 375px mobile width
- [ ] No TypeScript errors

### Prerequisites from Sprint 1
- Supabase project live with 39-table schema
- Clerk auth working
- App shell (sidebar + topbar) rendering
- User has a `student_profiles` row after onboarding

---

## Day 8 — Jul 3 · Home Dashboard
**SCHOLV1-12 · 5 SP**

### Objective
Build the home dashboard with real Supabase data — study streak, subject mastery cards, weekly activity chart, task list widget, and continue learning section.

### Tasks

#### 8.1 Dashboard Page
`src/app/(dashboard)/dashboard/page.tsx` — server component for initial data fetch, client components for interactive elements.

#### 8.2 Data Fetching
API routes needed:
- `GET /api/dashboard/stats` — returns streak, total subjects, total notes, total tasks
- `GET /api/dashboard/subjects` — returns subjects with mastery % for cards
- `GET /api/dashboard/tasks` — returns pending tasks sorted by due date
- `GET /api/dashboard/activity` — returns last 7 days of activity (note edits, file uploads, attendance marks)

#### 8.3 Streak Counter
- Query `streaks` table for current streak count
- Show flame icon + number + "day streak"
- If today's date has no streak entry → show "Keep your streak alive!"
- Update streak on any meaningful action (note save, file upload, attendance mark)

#### 8.4 Subject Mastery Cards
- Grid of subject cards (2 cols mobile, 3 cols desktop)
- Each card: subject name, color dot, mastery % ring, last activity date
- "Add subject" card at end of grid if < 5 subjects
- Mastery % = (notes + files + attendance + tasks completed) / max possible, capped at 100%

#### 8.5 Weekly Activity Chart
- Use Recharts `AreaChart`
- X-axis: last 7 days (Mon–Sun)
- Y-axis: activity count (notes written + files uploaded + AI uses)
- Color: primary `#3525cd` with 20% opacity fill

#### 8.6 Task List Widget
- Show up to 5 upcoming tasks sorted by due date
- Each row: task name, subject chip, due date, priority dot
- "Mark done" checkbox inline
- "View all tasks" link → `/profile` (tasks section)

#### 8.7 Continue Learning Section
- Shows the last subject the student interacted with
- CTA: "Resume → [Subject Name]" → `/subjects/[id]`
- If no activity yet → "Start your first subject"

### Acceptance Criteria
- Dashboard renders with real data from Supabase
- Streak count matches `streaks` table
- Subject mastery cards show correct subjects
- Recharts activity chart renders without errors
- Task widget shows pending tasks
- All data loads within 2 seconds on localhost

---

## Day 9 — Jul 4 · Subject Library
**SCHOLV1-13 · 5 SP**

### Objective
Build the subject library page with full CRUD — create, view, edit, and delete subjects — with color picker, progress cards, and filter/sort.

### Tasks

#### 9.1 Subject Library Page
`src/app/(dashboard)/subjects/page.tsx`

#### 9.2 Subject Card Component
`src/components/subjects/SubjectCard.tsx`

Displays:
- Subject name (Manrope, bold)
- Subject code (muted, small)
- Color indicator strip (left border or top border in subject color)
- Mastery % progress bar
- File count + note count badges
- "Open" button → `/subjects/[id]`
- 3-dot menu → Edit / Delete

#### 9.3 Create Subject Dialog
shadcn Dialog with form:
- Subject name (required)
- Subject code (optional)
- Color picker — 12 preset colors + custom hex input
- Credit hours (number, optional)
- Target grade (optional)
- Submit → `POST /api/subjects`

#### 9.4 Subject API Routes
- `GET /api/subjects` — list all subjects for current user
- `POST /api/subjects` — create subject
- `PUT /api/subjects/[id]` — update subject
- `DELETE /api/subjects/[id]` — delete subject (soft delete: `isActive: false`)

#### 9.5 Filter + Sort Bar
- Filter tabs: All / Active / Archived
- Sort dropdown: Name A–Z / Recently active / Mastery high–low / Credit hours

#### 9.6 Empty State
- Illustration placeholder (simple SVG graduation cap)
- "Add your first subject" CTA → opens Create Subject dialog

#### 9.7 Free Tier Limit Gate
- If user has `plan: "free"` and already has 5 subjects → "Add Subject" button shows upgrade prompt instead of dialog
- Prompt: "Free plan allows 5 subjects. Upgrade to Student Pro for unlimited subjects."

### Acceptance Criteria
- Subject list loads from Supabase
- Create subject writes to `subjects` table
- Color picker works and saves color hex
- Edit updates existing row
- Delete (soft) sets `isActive: false`
- Free tier gate shows upgrade prompt at 5 subjects

---

## Day 10 — Jul 5 · Subject Detail Page
**SCHOLV1-14 · 5 SP**

### Objective
Build the subject detail page with tab layout — Notes, Files, Attendance, and Tasks tabs — plus the subject header with grade display and stats.

### Tasks

#### 10.1 Subject Detail Page
`src/app/(dashboard)/subjects/[id]/page.tsx`

#### 10.2 Subject Header
Top section showing:
- Subject name (H1, Manrope)
- Subject code chip
- Color indicator
- Stats row: X notes · X files · X% attendance · X% mastery
- Target grade display (if set)
- Edit button (opens edit dialog)

#### 10.3 Tab Navigation
shadcn Tabs component with 4 tabs:
- **Notes** — list of notes for this subject
- **Files** — uploaded files for this subject
- **Attendance** — attendance summary + mark button
- **Tasks** — tasks linked to this subject

#### 10.4 Notes Tab (placeholder)
- Shows list of notes sorted by pinned first, then updated_at desc
- Each row: title, last updated, pin icon, tag chips
- "New Note" button → opens note editor (built on D12)
- Empty state: "No notes yet — write your first note"

#### 10.5 Files Tab (placeholder)
- Shows grid of uploaded files (built on D11)
- File type icon + name + size + upload date
- Empty state: "No files yet — upload your first file"

#### 10.6 Attendance Tab (placeholder)
- Shows attendance % ring (built on D15)
- Empty state: "No attendance records yet"

#### 10.7 Tasks Tab (placeholder)
- Shows tasks linked to this subject
- Same row format as dashboard task widget
- "Add task" inline

#### 10.8 Breadcrumb Navigation
`Subjects → [Subject Name]` breadcrumb at top, links back.

### Acceptance Criteria
- Subject detail loads correct subject by ID from URL
- 4 tabs render and switch without page reload
- Subject header shows real data from `subjects` table
- 404 page if subject ID doesn't exist or belongs to another user

---

## Day 11 — Jul 6 · File Upload
**SCHOLV1-15 · 5 SP**

### Objective
Build the file upload system — drag-and-drop UI, Supabase Storage integration, file list with previews, and storage usage meter enforcing 1GB/10GB limits.

### Tasks

#### 11.1 File Upload Component
`src/components/files/FileUpload.tsx` — drag-and-drop zone.

Features:
- Drag-and-drop area with dashed border
- "Browse files" button as fallback
- Accepted types: PDF, images (jpg/png/webp), Word docs, PowerPoint, text files
- Shows upload progress bar per file
- Multiple file upload supported

#### 11.2 Supabase Storage Upload
`src/lib/storage.ts`:
```ts
export async function uploadFile(file: File, userId: string, subjectId?: string) {
  const path = `${userId}/${subjectId ?? 'general'}/${Date.now()}-${file.name}`
  const { data, error } = await supabase.storage
    .from('scholr-files')
    .upload(path, file)
  // then create storage_files row in DB
}
```

#### 11.3 Storage API Route
`POST /api/files/upload` — receives file metadata after Supabase Storage upload, creates `storage_files` row, checks storage limits.

`GET /api/files` — list files for current user (optionally filtered by subjectId)

`DELETE /api/files/[id]` — delete file from Storage + remove DB row

#### 11.4 Storage Usage Meter
- Query `storage_files` table: `SUM(size)` for current user
- Show progress bar: used / limit (1GB free / 10GB pro)
- Show in sidebar bottom + profile page
- Block upload if limit reached → show upgrade prompt

#### 11.5 File List Component
`src/components/files/FileList.tsx`:
- Grid view (default) or list view toggle
- File type icon (PDF = red, image = green, doc = blue, etc.)
- File name, size (formatted), upload date
- Download button → signed URL from Supabase Storage
- Delete button with confirmation dialog
- Click on image → preview modal

#### 11.6 Plan Limit Enforcement
```ts
const FREE_LIMIT = 1 * 1024 * 1024 * 1024   // 1GB in bytes
const PRO_LIMIT  = 10 * 1024 * 1024 * 1024  // 10GB in bytes
```

### Acceptance Criteria
- Files upload to Supabase Storage bucket `scholr-files`
- `storage_files` row created for each upload with correct size, mime_type, bucket_path
- Storage usage meter updates after upload
- Free users blocked at 1GB
- Files appear in subject detail Files tab
- Download generates a valid signed URL

---

## Day 12 — Jul 7 · Notes Editor
**SCHOLV1-16 · 5 SP**

### Objective
Build the TipTap rich text notes editor with auto-save to Supabase, notes list per subject, pinning, tagging, and full-text search.

### Tasks

#### 12.1 Install TipTap
```bash
npm install @tiptap/react @tiptap/pm @tiptap/starter-kit @tiptap/extension-placeholder @tiptap/extension-character-count @tiptap/extension-highlight
```

#### 12.2 TipTap Editor Component
`src/components/notes/NoteEditor.tsx`:

Extensions enabled:
- StarterKit (bold, italic, headings, lists, blockquote, code)
- Placeholder ("Start writing your note...")
- CharacterCount (show word count in footer)
- Highlight (for key term highlighting)

Toolbar:
- Bold, Italic, Strikethrough
- Heading 1, 2, 3
- Bullet list, Ordered list
- Blockquote, Code block
- Highlight

#### 12.3 Auto-Save
- Debounce saves: 1500ms after last keystroke
- Show "Saving..." → "Saved" indicator in topbar
- `PUT /api/notes/[id]` with TipTap JSON content
- On first keystroke if no note ID → `POST /api/notes` (create), then switch to PUT

#### 12.4 Note API Routes
- `GET /api/notes` — list notes for current user (filter by subjectId)
- `POST /api/notes` — create note
- `PUT /api/notes/[id]` — update content (auto-save)
- `DELETE /api/notes/[id]` — delete note

#### 12.5 Note List Component
`src/components/notes/NoteList.tsx`:
- Sort: pinned first, then updated_at desc
- Each row: title (or "Untitled"), last updated relative time, tag chips, pin icon
- Click row → opens note editor
- "New note" button → creates blank note and opens editor

#### 12.6 Note Pin + Tags
- Pin icon on each note — toggle pins the note (always shown at top)
- Tag input in editor sidebar — add/remove tags (stored as string array in DB)
- Filter notes by tag (click any tag chip)

#### 12.7 Full-Text Search
- Search input at top of note list
- Client-side filter on note title + first 200 chars of content (for now)
- Placeholder for future: pgvector semantic search

#### 12.8 Note Detail Route
`src/app/(dashboard)/subjects/[id]/notes/[noteId]/page.tsx` or open in modal/drawer.

### Acceptance Criteria
- TipTap editor renders with full toolbar
- Auto-save triggers 1500ms after keystroke
- Saved note persists after page refresh (loads from DB)
- Pinned notes appear first in list
- Tags can be added and filtered
- Character count shows in editor footer
- Note search filters list correctly

---

## Day 13 — Jul 8 · Task Tracker
**SCHOLV1-17 · 5 SP**

### Objective
Build the full task tracker with CRUD, due dates, priority levels, subject linkage, dashboard widget integration, completed/pending toggle, and overdue highlighting.

### Tasks

#### 13.1 Task API Routes
- `GET /api/tasks` — list all tasks for user (filter: subjectId, status, priority)
- `POST /api/tasks` — create task
- `PUT /api/tasks/[id]` — update task (title, due date, priority, status, subject)
- `DELETE /api/tasks/[id]` — delete task

#### 13.2 Task Data Model
```ts
interface Task {
  id: string
  userId: string
  subjectId?: string
  title: string
  description?: string
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'completed'
  dueDate?: Date
  completedAt?: Date
}
```

#### 13.3 Create Task Dialog/Sheet
shadcn Sheet (slide-in from right):
- Task title (required)
- Description (optional, textarea)
- Subject link (dropdown of user's subjects)
- Due date (date picker)
- Priority (Low / Medium / High toggle)
- Submit → `POST /api/tasks`

#### 13.4 Task List Page
`src/app/(dashboard)/tasks/page.tsx` (accessible via sidebar eventually):
- Filter bar: All / Pending / Completed / Overdue
- Group by: Subject / Priority / Due date
- Sort: Due date / Priority / Created date

#### 13.5 Task Row Component
`src/components/tasks/TaskRow.tsx`:
- Checkbox → marks complete
- Task title (strikethrough when complete)
- Subject chip (colored dot + subject name)
- Priority dot (red=high, amber=medium, gray=low)
- Due date (red + bold if overdue)
- 3-dot menu: Edit / Delete

#### 13.6 Overdue Detection
```ts
const isOverdue = task.dueDate && !task.completedAt && new Date(task.dueDate) < new Date()
```
Apply red text + background tint to overdue task rows.

#### 13.7 Dashboard Widget Integration
Update `src/app/(dashboard)/dashboard/page.tsx` to use `TaskRow` component for the task list widget, showing the 5 most urgent pending tasks.

#### 13.8 Subject Detail Tasks Tab
Wire the Tasks tab in `/subjects/[id]` to show tasks filtered to that subject.

### Acceptance Criteria
- Tasks CRUD all work against DB
- Completing a task sets `status: "completed"` and `completedAt: now()`
- Overdue tasks shown in red
- Subject filter works
- Dashboard task widget updates in real time after create/complete
- Tasks tab in subject detail shows subject-specific tasks only

---

## Day 14 — Jul 9 · Buffer + Polish
**SCHOLV1-18 · 3 SP**

### Objective
Fix any issues from D8–D13, run a full mobile responsiveness pass on all Sprint 2 screens, add loading states and empty states.

### Tasks

#### 14.1 Mobile Responsiveness Pass
Test all Sprint 2 screens at 375px:
- Dashboard: stat cards stack to 2x2, chart is scrollable, task list fits
- Subjects: cards go to 1-column grid
- Subject detail: tabs scroll horizontally if needed
- File upload: drag zone is tap-friendly
- Notes editor: toolbar wraps or scrolls
- Task list: rows readable, checkboxes large enough to tap

#### 14.2 Loading Skeletons
Add `Skeleton` component (shadcn) to all data-dependent areas:
- Dashboard stats row
- Subject cards grid
- File list grid
- Notes list
- Task list

#### 14.3 Empty States
Every list needs a meaningful empty state:
- No subjects → "Add your first subject to get started" + CTA button
- No files → "Upload your first file" + upload zone inline
- No notes → "Write your first note" + CTA button
- No tasks → "Add a task to track your deadlines" + CTA button

#### 14.4 Error Handling
- API errors: show toast notification (shadcn Toast)
- Network errors: retry button on failed fetches
- Upload errors: per-file error message under the file name

#### 14.5 Prisma Query Optimization
Review all queries — add `select` to only fetch needed fields, add indexes if missing.

#### 14.6 Sprint 2 Debrief
- Move all Sprint 2 Jira stories to Done
- Note any scope carried forward to Sprint buffer days

### Acceptance Criteria
- All Sprint 2 screens pass mobile check at 375px
- All loading states render without layout shift
- All empty states have clear CTA
- API errors show user-friendly toast messages
- No console errors on any page

---

## Sprint 2 — New Environment Variables
No new env vars required in Sprint 2 — all use Sprint 1 keys.

## Sprint 2 — Files Created

```
src/
├── app/
│   ├── (dashboard)/
│   │   ├── dashboard/page.tsx        # home dashboard (updated)
│   │   ├── subjects/
│   │   │   ├── page.tsx              # subject library
│   │   │   └── [id]/
│   │   │       ├── page.tsx          # subject detail
│   │   │       └── notes/[noteId]/page.tsx
│   │   └── tasks/page.tsx
│   └── api/
│       ├── dashboard/
│       │   ├── stats/route.ts
│       │   ├── subjects/route.ts
│       │   ├── tasks/route.ts
│       │   └── activity/route.ts
│       ├── subjects/
│       │   ├── route.ts              # GET list, POST create
│       │   └── [id]/route.ts         # GET, PUT, DELETE
│       ├── files/
│       │   ├── route.ts              # GET list, POST upload metadata
│       │   └── [id]/route.ts         # DELETE
│       ├── notes/
│       │   ├── route.ts              # GET list, POST create
│       │   └── [id]/route.ts         # GET, PUT, DELETE
│       └── tasks/
│           ├── route.ts              # GET list, POST create
│           └── [id]/route.ts         # GET, PUT, DELETE
├── components/
│   ├── subjects/
│   │   ├── SubjectCard.tsx
│   │   └── CreateSubjectDialog.tsx
│   ├── files/
│   │   ├── FileUpload.tsx
│   │   └── FileList.tsx
│   ├── notes/
│   │   ├── NoteEditor.tsx
│   │   └── NoteList.tsx
│   └── tasks/
│       ├── TaskRow.tsx
│       └── CreateTaskSheet.tsx
└── lib/
    └── storage.ts                    # Supabase Storage helpers
```

---

*Vespor · Sprint 2 PRD · Beta V1 · July 2026 · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
