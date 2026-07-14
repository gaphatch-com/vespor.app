# Vespor — Demo Walkthrough

A 2-minute guided tour for demos and investor screens, backed by the demo seed.

## Set up the demo account

1. Ensure `.env.local` has `DATABASE_URL` (the live Supabase DB).
2. (Optional) point the demo at a real Clerk login so you can sign in as it:
   ```bash
   export DEMO_EMAIL=demo@vespor.app
   export DEMO_CLERK_ID=<clerk user id of your demo login>
   ```
3. Seed it (idempotent — safe to re-run):
   ```bash
   npm run db:seed:demo
   ```

This creates a **Student Pro** demo user with 5 subjects, 15 notes, 10 tasks,
~150 attendance records, 10 flashcard decks, 10 quiz sessions, and 5 community
files.

## The tour (suggested order)

1. **Dashboard** — streak, mastery rings, weekly activity, upcoming tasks. Sets the "second brain" frame.
2. **Subjects** → click a subject → **subject detail**: notes, open tasks, files, attendance in one place.
3. **Attendance + Bunk calculator** ⭐ — the hook. Show "safe to bunk?" and the projection.
4. **AI study tools** ⭐ — generate flashcards / a quiz / an explainer from a note.
5. **Community** — browse shared files; show the Pro-gated upload.
6. **WhatsApp** (Settings → WhatsApp) — the differentiator: link a number, then `save`, `ask`, `bunk` from chat.
7. **Pricing / Upgrade** — Free vs Student Pro (₹99/mo); checkout via Razorpay/Stripe.

## Notes

- Community demo files are metadata-only (fake `bucketPath`) — listing works; downloads need real uploads.
- AI features need `DEEPSEEK_API_KEY`; billing/WhatsApp/email need their respective keys (all guarded until set).
