# Vespor — Sprint 4 PRD
**Community + Billing + WhatsApp Bot**
*Jul 17 – Jul 23, 2026 · SCHOLV1 · Days 22–28*

---

## Sprint Overview

| Field | Value |
|-------|-------|
| Sprint | 4 of 5 |
| Name | Community + Billing + WhatsApp Bot |
| Dates | July 17 – July 23, 2026 |
| Jira Epic | VESPORV1-4 |
| Stories | VESPORV1-25 to VESPORV1-31 |
| Story Points | 42 SP total |
| Goal | Community library live, Stripe + Razorpay billing working, WhatsApp bot receiving and responding to commands |

### Sprint Goal
By end of Day 28, users can: browse the community library, upgrade from free to pro via Stripe or Razorpay UPI, and text the WhatsApp bot to save notes and ask AI questions — with all three systems wired to Supabase.

### Definition of Done
- [ ] Community library shows files filterable by university
- [ ] Free users can upload to community (not behind pro gate)
- [ ] Stripe checkout flow completes and updates `subscriptions` table via webhook
- [ ] Razorpay UPI checkout flow completes and updates `subscriptions` table via webhook
- [ ] WhatsApp webhook receives messages and bot replies within 10 seconds
- [ ] "save note" WhatsApp command creates a `notes` row in DB
- [ ] "ask ai" WhatsApp command calls Claude API and sends reply
- [ ] Profile page shows plan status, WhatsApp link, storage usage
- [ ] No TypeScript errors

### Prerequisites from Sprint 3
- Subjects, notes, and attendance working
- Claude API key configured
- Auth + onboarding complete

---

## Day 22 — Jul 17 · Community Library
**SCHOLV1-25 · 5 SP**

### Objective
Build the community library — file grid browsable by college and branch, upload flow with verification, download counter.

### Tasks

#### 22.1 Community Page
`src/app/(dashboard)/community/page.tsx`

Layout:
- Filter bar: University dropdown + Branch filter + File type filter
- Results grid: file cards
- Upload button (top right)
- Stats bar: "X files · X universities · X downloads today"

#### 22.2 Community File Card Component
`src/components/community/CommunityFileCard.tsx`:
- File type icon (PDF/image/doc)
- Title
- Subject chip
- Uploader university + year
- Downloads count
- Date uploaded
- "Download" button
- Verified badge (green checkmark if `isVerified: true`)

#### 22.3 Community API Routes
- `GET /api/community` — list files (filter: universityId, branch, fileType, search)
- `POST /api/community/upload` — upload a file to community (uses same Supabase Storage, different path)
- `PUT /api/community/[id]/verify` — mark as verified (admin only for now)
- `POST /api/community/[id]/download` — increment download counter, return signed URL

#### 22.4 Upload Flow
Sheet slide-in form:
- File picker (PDF, images only for community)
- Title (required)
- Description (optional)
- Subject name (text input — not linked to user's subjects, this is a general field)
- University (auto-filled from user's profile, editable)
- Branch (auto-filled from profile, editable)
- Year (1st/2nd/3rd/4th/PG)
- Tags (optional, comma-separated)
- "Upload" button → uploads to Storage path `community/{universityId}/{filename}`, creates `community_files` row

#### 22.5 University Filter
- "My university" shortcut tab → pre-filters to the user's university
- "All universities" tab → shows everything
- Dropdown: list of universities from `universities` table

#### 22.6 Download Flow
1. User clicks "Download"
2. `POST /api/community/[id]/download` — increment `downloads` counter
3. API returns signed Supabase Storage URL (expires in 1 hour)
4. Browser opens signed URL in new tab

#### 22.7 Empty State
"Be the first to share notes for [User's University]! Upload your notes and help your classmates."

### Acceptance Criteria
- Community grid loads files from `community_files` table
- University filter works
- Upload creates `community_files` row + stores file in `scholr-files` bucket
- Download counter increments on each download
- Download link is a valid signed URL that works in browser
- Files show verified badge if `isVerified: true`

---

## Day 23 — Jul 18 · Stripe Billing
**SCHOLV1-26 · 8 SP**

### Objective
Set up Stripe subscription billing for the global / card payment flow — checkout session, webhook handler to update DB, customer portal, and feature gating.

### Tasks

#### 23.1 Install Stripe
```bash
npm install stripe @stripe/stripe-js
```

#### 23.2 Stripe Products Setup
In Stripe Dashboard:
- Create product: "Vespor Student Pro"
- Create price: ₹99/month recurring (currency: INR)
- Create price: ₹799/year recurring (currency: INR)
- Note price IDs: `price_monthly_id`, `price_yearly_id`

#### 23.3 Stripe Checkout API
`POST /api/billing/stripe/checkout`

Creates a Stripe Checkout Session:
```ts
const session = await stripe.checkout.sessions.create({
  mode: 'subscription',
  payment_method_types: ['card'],
  line_items: [{ price: priceId, quantity: 1 }],
  customer_email: user.email,
  success_url: `${APP_URL}/profile?upgrade=success`,
  cancel_url: `${APP_URL}/pricing`,
  metadata: { userId: user.id },
})
return { url: session.url }
```

#### 23.4 Stripe Webhook Handler
`POST /api/webhooks/stripe`

Handles:
- `checkout.session.completed` → update `subscriptions` table: `plan: "pro"`, `stripeCustomerId`, `stripeSubscriptionId`, `currentPeriodEnd`
- `invoice.payment_succeeded` → extend `currentPeriodEnd`
- `invoice.payment_failed` → send email alert (via Resend, Sprint 5)
- `customer.subscription.deleted` → set `plan: "free"`, `status: "cancelled"`

Verify Stripe signature: `stripe.webhooks.constructEvent(body, sig, STRIPE_WEBHOOK_SECRET)`

#### 23.5 Stripe Customer Portal
`POST /api/billing/stripe/portal` — creates a Stripe Customer Portal session for managing subscriptions:
```ts
const portalSession = await stripe.billingPortal.sessions.create({
  customer: user.subscription.stripeCustomerId,
  return_url: `${APP_URL}/profile`,
})
return { url: portalSession.url }
```

#### 23.6 Pricing Page
`src/app/pricing/page.tsx`:

| | Free | Student Pro |
|--|------|-------------|
| Price | ₹0 | ₹99/mo or ₹799/yr |
| Subjects | 5 | Unlimited |
| AI tools | 3/day | Unlimited |
| WhatsApp bot | ❌ | ✅ |
| Storage | 1GB | 10GB |

CTA: "Upgrade to Pro" → Stripe Checkout (monthly or annual toggle)

For Indian users → show Razorpay option (D24)

#### 23.7 Feature Gating Utility
`src/lib/plan-gate.ts`:
```ts
export function isPro(subscription?: Subscription) {
  return subscription?.plan === 'pro' && subscription?.status === 'active'
}

export function checkFeatureAccess(feature: string, subscription?: Subscription) {
  const proFeatures = ['ai_unlimited', 'whatsapp_bot', 'unlimited_subjects', '10gb_storage']
  if (proFeatures.includes(feature) && !isPro(subscription)) {
    throw new Error('UPGRADE_REQUIRED')
  }
}
```

Apply `checkFeatureAccess` in all AI API routes.

### Acceptance Criteria
- Clicking "Upgrade" → Stripe Checkout loads
- Completing payment → `subscriptions.plan` updates to `"pro"` within 30 seconds
- Webhook verifies Stripe signature before processing
- Customer portal link works for managing subscription
- Free tier gates correctly block AI features beyond limit

### Environment Variables Needed
```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_MONTHLY=price_...
STRIPE_PRICE_YEARLY=price_...
```

---

## Day 24 — Jul 19 · Razorpay India Payments
**SCHOLV1-27 · 8 SP**

### Objective
Integrate Razorpay for Indian users — UPI, net banking, and cards in INR. Mirror Stripe's subscription logic to update the same `subscriptions` table.

### Tasks

#### 24.1 Install Razorpay
```bash
npm install razorpay
```

#### 24.2 Razorpay Setup
In Razorpay Dashboard:
- Create plans: ₹99/month and ₹799/year (recurring)
- Note plan IDs
- Enable UPI, Net Banking, Cards as payment methods

#### 24.3 Razorpay Subscription API
`POST /api/billing/razorpay/subscribe`

Creates a Razorpay subscription:
```ts
const subscription = await razorpay.subscriptions.create({
  plan_id: planId,
  customer_notify: 1,
  quantity: 1,
  total_count: 12, // for monthly
  notes: { userId: user.id },
})
return { subscriptionId: subscription.id }
```

#### 24.4 Razorpay Frontend Widget
`src/components/billing/RazorpayButton.tsx`:

```tsx
const rzp = new window.Razorpay({
  key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  subscription_id: subscriptionId,
  name: 'Vespor',
  description: 'Student Pro Subscription',
  handler: async (response) => {
    // verify payment on server
    await fetch('/api/billing/razorpay/verify', { method: 'POST', body: JSON.stringify(response) })
  },
  prefill: { email: user.email },
})
rzp.open()
```

Load Razorpay script: `<Script src="https://checkout.razorpay.com/v1/checkout.js" />`

#### 24.5 Razorpay Webhook Handler
`POST /api/webhooks/razorpay`

Handles:
- `subscription.activated` → update `subscriptions`: `plan: "pro"`, `razorpayCustomerId`, `razorpaySubId`, `currentPeriodEnd`
- `subscription.charged` → extend `currentPeriodEnd`
- `subscription.cancelled` → set `plan: "free"`, `status: "cancelled"`
- `payment.failed` → log, send alert

Verify Razorpay webhook signature using `X-Razorpay-Signature` header + HMAC SHA256.

#### 24.6 Pricing Page Update
Add India payment section to `/pricing`:
- "Pay with UPI / Net Banking / Cards" section
- Razorpay button for both monthly and annual
- "Recommended for India" badge on Razorpay option

#### 24.7 Payment Method Detection
Detect user's location from browser locale (`navigator.language`):
- `hi-IN`, `en-IN` → show Razorpay prominently
- Others → show Stripe prominently, Razorpay as secondary

### Acceptance Criteria
- Razorpay checkout opens with UPI option available
- Completing UPI payment → `subscriptions.plan` updates to `"pro"`
- Webhook verifies Razorpay signature before processing
- Both ₹99/mo and ₹799/yr plans work
- Pricing page shows both Stripe and Razorpay options

### Environment Variables Needed
```env
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
RAZORPAY_PLAN_MONTHLY=plan_...
RAZORPAY_PLAN_YEARLY=plan_...
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_...
```

---

## Day 25 — Jul 20 · WhatsApp Bot Core ⭐
**SCHOLV1-28 · 8 SP**

### Objective
Build the core WhatsApp bot — webhook receiver, user phone verification, "save note" command that creates a DB note, and "ask ai" command that calls Claude and sends a reply.

### Tasks

#### 25.1 WhatsApp Cloud API Setup
In Meta Developer Console:
- Create a Facebook App with WhatsApp Business API enabled
- Set up WhatsApp Business Account
- Get: Phone Number ID, Access Token, Verify Token
- Set webhook URL: `https://your-app.vercel.app/api/webhooks/whatsapp`
- Subscribe to: `messages` webhook event

#### 25.2 Webhook Verification Endpoint
`GET /api/webhooks/whatsapp` — handles the initial Meta webhook verification:
```ts
const mode = searchParams.get('hub.mode')
const token = searchParams.get('hub.verify_token')
const challenge = searchParams.get('hub.challenge')
if (mode === 'subscribe' && token === WHATSAPP_VERIFY_TOKEN) {
  return new Response(challenge, { status: 200 })
}
```

#### 25.3 Webhook Message Handler
`POST /api/webhooks/whatsapp`

Parse incoming message:
```ts
const { entry } = body
const message = entry[0].changes[0].value.messages[0]
const phoneNumber = message.from       // e.g. "919876543210"
const text = message.text?.body?.toLowerCase().trim()
const messageId = message.id
```

Route by command:
- Starts with "save note" or "save:" → save note command
- Starts with "ask" or "ai:" → AI query command
- Starts with "bunk" → bunk check command (D26)
- Anything else → show help message

#### 25.4 Phone Verification Flow
Before processing any command, check if the phone number is linked:
```ts
const account = await prisma.whatsAppAccount.findUnique({
  where: { phoneNumber },
  include: { user: true }
})
if (!account?.isVerified) {
  await sendWhatsAppMessage(phoneNumber, 
    "👋 Your number isn't linked to a Vespor account yet.\n\nGo to vespor.app/profile and tap 'Link WhatsApp' to get started.")
  return
}
```

#### 25.5 Link WhatsApp in Profile
`src/app/(dashboard)/profile/page.tsx` → WhatsApp section:
- Input: phone number (with country code)
- "Send OTP" → generates 6-digit OTP, stores in `whatsapp_accounts` as unverified, sends OTP via WhatsApp
- User texts OTP back → bot verifies, sets `isVerified: true`

OTP send flow:
1. Create `whatsapp_accounts` row: `{ userId, phoneNumber, isVerified: false }`
2. Send WhatsApp message to that number: "Your Vespor OTP is: 482931. Reply with this code to link your account."
3. User replies with OTP code
4. Webhook receives reply, matches OTP, sets `isVerified: true`

#### 25.6 "Save Note" Command
Format: `save note: [title] | [content]` or `save: [content]`

Handler:
```ts
if (text.startsWith('save')) {
  const content = text.replace(/^save\s*(note)?:?\s*/i, '')
  const [title, ...rest] = content.split('|')
  await prisma.note.create({
    data: {
      userId: account.user.id,
      title: title.trim() || 'Note from WhatsApp',
      content: rest.join('|').trim() || title.trim(),
    }
  })
  await prisma.botMessage.create({ data: { ... } })
  await sendWhatsAppMessage(phoneNumber, `✅ Note saved: "${title.trim().substring(0, 30)}..."`)
}
```

#### 25.7 "Ask AI" Command
Format: `ask: [question]` or `ai: [question]`

Handler:
```ts
if (text.startsWith('ask') || text.startsWith('ai')) {
  const question = text.replace(/^(ask|ai):?\s*/i, '')
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 500,
    messages: [{ role: 'user', content: `Answer this student question concisely (max 3 sentences): ${question}` }]
  })
  const answer = response.content[0].text
  await sendWhatsAppMessage(phoneNumber, `🤖 ${answer}`)
  await prisma.aiUsageLog.create({ data: { userId: account.user.id, feature: 'whatsapp' } })
}
```

#### 25.8 Send WhatsApp Message Helper
`src/lib/whatsapp.ts`:
```ts
export async function sendWhatsAppMessage(to: string, text: string) {
  await fetch(`https://graph.facebook.com/v18.0/${PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body: text },
    }),
  })
}
```

#### 25.9 Help Message
For unknown commands:
```
👋 Vespor Bot commands:

• save note: [title] | [content]
  → saves a note to your account

• ask: [your question]
  → get an AI answer

• bunk [subject name]
  → check if you can bunk

Reply "help" anytime for this list.
```

### Acceptance Criteria
- Webhook GET verification passes Meta validation
- Unlinked numbers get a link-prompt reply within 5 seconds
- "save note" command creates a note in `notes` table
- "ask ai" command calls Claude and sends reply within 15 seconds
- Bot messages logged in `bot_messages` table
- OTP verification flow works end-to-end

### Environment Variables Needed
```env
WHATSAPP_ACCESS_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
WHATSAPP_VERIFY_TOKEN=...    # your chosen verify token
WHATSAPP_APP_SECRET=...      # for webhook signature verification
```

---

## Day 26 — Jul 21 · WhatsApp Bot — Reminders + Bunk Check
**SCHOLV1-29 · 5 SP**

### Objective
Add the "bunk check" WhatsApp command, task reminder triggers, and complete the WhatsApp account linking UI in profile settings.

### Tasks

#### 26.1 Bunk Check Command
Format: `bunk [subject name]` or just `bunk` (lists all subjects)

Handler:
```ts
if (text.startsWith('bunk')) {
  const subjectName = text.replace(/^bunk\s*/i, '').trim()
  const subjects = await prisma.subject.findMany({ where: { userId: account.user.id, isActive: true } })

  if (!subjectName) {
    // List all subjects with attendance %
    const lines = await Promise.all(subjects.map(async (s) => {
      const summary = await getAttendanceSummary(s.id)
      const safe = summary.canBunk > 0 ? `✅ Can bunk ${summary.canBunk}` : `⚠️ Must attend ${summary.mustAttend}`
      return `• ${s.name}: ${summary.percentage.toFixed(0)}% — ${safe}`
    }))
    await sendWhatsAppMessage(to, `📊 Your attendance:\n\n${lines.join('\n')}`)
  } else {
    // Find specific subject (fuzzy match)
    const subject = subjects.find(s => s.name.toLowerCase().includes(subjectName.toLowerCase()))
    if (!subject) return sendWhatsAppMessage(to, `❌ Subject "${subjectName}" not found.`)
    const summary = await getAttendanceSummary(subject.id)
    const msg = summary.canBunk > 0
      ? `✅ ${subject.name}: ${summary.percentage.toFixed(0)}%\nYou can bunk ${summary.canBunk} more classes.`
      : `⚠️ ${subject.name}: ${summary.percentage.toFixed(0)}%\nAttend ${summary.mustAttend} more to reach 75%.`
    await sendWhatsAppMessage(to, msg)
  }
}
```

#### 26.2 Task Reminder Triggers
When a task is created with a `dueDate`, schedule a reminder:
- 1 day before due date: "⏰ Reminder: [Task name] is due tomorrow!"
- On due date morning (8 AM): "📋 Today: [Task name] is due today!"

Implementation:
- Create `reminders` row when task is created: `{ taskId, scheduledAt: dueDate - 1 day, channel: 'whatsapp' }`
- Vercel Cron job at `0 8 * * *` → `GET /api/cron/send-reminders` (Sprint 5 will wire this up fully)
- For now: create the reminders rows and the cron route skeleton

#### 26.3 Vercel Cron Route
`src/app/api/cron/send-reminders/route.ts`:
```ts
// Called by Vercel Cron at 0 8 * * *
export async function GET(req: Request) {
  // Verify it's from Vercel: check Authorization header
  const pending = await prisma.reminder.findMany({
    where: { status: 'pending', scheduledAt: { lte: new Date() } },
    include: { task: true, whatsappAccount: { include: { user: true } } }
  })
  for (const reminder of pending) {
    if (reminder.channel === 'whatsapp' && reminder.whatsappAccount?.isVerified) {
      await sendWhatsAppMessage(reminder.whatsappAccount.phoneNumber, reminder.message)
      await prisma.reminder.update({ where: { id: reminder.id }, data: { status: 'sent', sentAt: new Date() } })
    }
  }
}
```

Add to `vercel.json`:
```json
{ "crons": [{ "path": "/api/cron/send-reminders", "schedule": "0 8 * * *" }] }
```

#### 26.4 WhatsApp Link UI in Profile
`src/app/(dashboard)/profile/page.tsx` → WhatsApp section:

If not linked:
- Phone number input with +91 prefix
- "Send verification code" button
- After sending: OTP input field
- "Verify" button

If linked:
- ✅ "WhatsApp linked: +91 XXXXXXXXXX"
- "Unlink" button (deletes `whatsapp_accounts` row)

### Acceptance Criteria
- "bunk" command with no subject name lists all subjects with %
- "bunk [name]" returns specific subject calculation
- Fuzzy match finds "physics" even if user types "phy"
- Reminder rows created in DB when tasks have due dates
- Cron route skeleton exists and is registered in vercel.json
- WhatsApp link/unlink UI works in profile

---

## Day 27 — Jul 22 · Profile + Settings Page
**SCHOLV1-30 · 5 SP**

### Objective
Build the complete profile and settings page — account info, plan status with upgrade CTA, WhatsApp link status, storage usage bar, appearance toggle, and danger zone.

### Tasks

#### 27.1 Profile Page
`src/app/(dashboard)/profile/page.tsx` — divided into sections:

**Account section:**
- Avatar (from Clerk)
- Name (editable)
- Email (read-only, from Clerk)
- University, Branch, Year (editable → updates `student_profiles`)

**Plan section:**
- Current plan badge (Free / Student Pro)
- Plan expiry date (if Pro)
- "Upgrade to Pro" button → pricing page (if Free)
- "Manage subscription" link → Stripe/Razorpay portal (if Pro)
- Features comparison mini-table

**WhatsApp section:**
- Link/unlink UI (built D26)

**Storage section:**
- Usage bar: `XXX MB / 1 GB` (Free) or `X.X GB / 10 GB` (Pro)
- Breakdown: files by type
- "Manage files" link → subject file views

**Appearance section:**
- Light / Dark / System toggle (updates localStorage + ThemeProvider)

**Danger zone:**
- "Delete account" button → confirmation dialog → calls Clerk `deleteUser()` + cascades in DB via FK

#### 27.2 Profile Update API
`PUT /api/user/profile` — updates `student_profiles` row: name, university, branch, year.

#### 27.3 Appearance Toggle
Use `next-themes` `setTheme()`:
```tsx
const { theme, setTheme } = useTheme()
<button onClick={() => setTheme('light')}>Light</button>
<button onClick={() => setTheme('dark')}>Dark</button>
<button onClick={() => setTheme('system')}>System</button>
```

#### 27.4 Storage API
`GET /api/storage/usage` — queries `storage_files` SUM(size) grouped by mime_type, returns:
```json
{
  "used": 524288000,
  "limit": 1073741824,
  "breakdown": { "pdf": 400000000, "image": 100000000, "other": 24288000 }
}
```

### Acceptance Criteria
- Profile page loads all sections with real data
- Name, university, branch, year are editable and save to DB
- Plan status shows correct plan (free vs pro)
- Storage bar shows correct used/limit values
- Light/dark/system theme toggle persists after refresh
- "Delete account" dialog has a confirmation step before executing

---

## Day 28 — Jul 23 · Buffer
**SCHOLV1-31 · 3 SP**

### Objective
Fix any issues from D22–D27, run end-to-end billing and WhatsApp tests.

### Tasks

#### 28.1 Billing E2E Test
1. Use Stripe test card `4242 4242 4242 4242` → complete checkout
2. Verify `subscriptions.plan` = "pro" in DB within 30 seconds
3. Verify AI features are now unlimited (no rate limit error after 3 uses)
4. Open Stripe customer portal → cancel subscription
5. Verify `subscriptions.plan` reverts to "free" after webhook fires

#### 28.2 Razorpay E2E Test
1. Use Razorpay test UPI ID `success@razorpay`
2. Verify plan upgrade in DB

#### 28.3 WhatsApp E2E Test
Use a real phone with WhatsApp:
1. Text the bot without linking → receive link-prompt
2. Link via profile page OTP flow
3. Text "save note: Test | This is from WhatsApp" → verify note in DB
4. Text "ask: What is photosynthesis?" → receive AI reply
5. Text "bunk" → receive all subjects attendance
6. Text "help" → receive command list

#### 28.4 Community Upload Verification
- Upload a file as a free user → confirm it works
- Upload same file again → confirm no duplicate in Storage

#### 28.5 Sprint 4 Close
Move all Sprint 4 Jira stories to Done.

---

## Sprint 4 — Files Created

```
src/
├── app/
│   ├── (dashboard)/
│   │   ├── community/page.tsx
│   │   └── profile/page.tsx
│   ├── pricing/page.tsx
│   └── api/
│       ├── community/
│       │   ├── route.ts
│       │   └── [id]/
│       │       ├── route.ts
│       │       ├── download/route.ts
│       │       └── verify/route.ts
│       ├── billing/
│       │   ├── stripe/
│       │   │   ├── checkout/route.ts
│       │   │   └── portal/route.ts
│       │   └── razorpay/
│       │       ├── subscribe/route.ts
│       │       └── verify/route.ts
│       ├── webhooks/
│       │   ├── stripe/route.ts
│       │   ├── razorpay/route.ts
│       │   └── whatsapp/route.ts
│       ├── storage/usage/route.ts
│       ├── user/profile/route.ts
│       └── cron/send-reminders/route.ts
├── components/
│   ├── community/
│   │   ├── CommunityFileCard.tsx
│   │   └── UploadCommunitySheet.tsx
│   └── billing/
│       └── RazorpayButton.tsx
└── lib/
    ├── whatsapp.ts
    └── plan-gate.ts
vercel.json                 # cron config
```

---

*Vespor · Sprint 4 PRD · Beta V1 · July 2026 · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
