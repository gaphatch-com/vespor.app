# Affan — Cheatsheet (Frontend)

Quick reference for building UI. Full conventions: [`../dev/`](../dev/) and [`../../../AGENTS.md`](../../../AGENTS.md).

---

## Commands
```bash
npm run dev                 # local dev
npx shadcn@2 add button card dialog tabs   # add UI components (v2!)
npm run lint && npm run build              # before pushing
npm run format              # prettier
```

## Design tokens — use these, never hardcoded hex
| Token | Use |
|---|---|
| `bg-primary` (#3525cd) | primary buttons, active, links |
| `bg-secondary` (#9d4300) | accents |
| `bg-tertiary` (#005338) | success/positive |
| `bg-surface` | page/card background |
| `text-muted-foreground` | secondary text |
| `border-border` | borders/dividers |

Fonts: `font-display` = Manrope (headings/numbers), `font-sans` = Inter (body).

## Where my code goes
| Folder | What |
|---|---|
| `src/app/(dashboard)/…` | app screens |
| `src/components/ui/` | shadcn primitives (theme via tokens — don't restyle) |
| `src/components/{attendance,flashcards,quiz}/` | feature components (create) |
| `src/store/app-store.ts` | Zustand global state |
| `src/hooks/` | custom hooks |

## Fetch data (TanStack Query) — the pattern
- Build the screen with **mock data** first (use the API shape Ayham/Sarosh give you).
- Then swap to a real query. Add **loading / empty / error** states every time.

## Libraries I use
TipTap (notes editor) · Recharts (charts) · sonner (toasts) · lucide-react (icons).

## Checklist before "done"
- [ ] Works on desktop + phone (375px)
- [ ] Loading / empty / error states
- [ ] Tokens only (no hex)
- [ ] `lint` + `build` pass
