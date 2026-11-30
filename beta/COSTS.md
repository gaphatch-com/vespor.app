# Budget and cost evidence

Price references checked **2026-11-30** against official sources. Recheck before procurement and before the January launch. USD figures are vendor list prices, not a Vespor invoice, capacity quote, tax estimate or INR exchange-rate quote.

**Confirmed target:** ₹10,000–₹25,000/month operating spend, excluding marketing. Feasibility for the requested 10,000 simultaneous users/sign-ins/saves/uploads is **not established**. No provider plan is selected or purchased here.

## Verified reference prices

| Provider / option | Official reference as checked | Qualification |
|---|---|---|
| Vercel Pro | $20/month platform fee, one deploying seat and $20 usage credit; additional deploying seats $20/month | Usage/add-ons can exceed credit; neither base fee nor credit guarantees throughput. [Pro plan](https://vercel.com/docs/plans/pro-plan), [pricing](https://vercel.com/pricing) |
| Supabase Pro | From $25/month; $10/month compute credit. Reference compute prices: Micro $10, Medium $60, Large $110, XL $210 | Compute choice, extra projects and usage alter bill. [Pricing and compute table](https://supabase.com/pricing) |
| Supabase usage | Pro includes 8 GB DB disk/project, 100 GB object storage, 250 GB egress and 250 GB cached egress. Listed excess: DB disk $0.125/GB, object storage $0.0213/GB, egress $0.09/GB, cached egress $0.03/GB | Quota accounting and other charges still apply. Supabase Auth MAU allowances do not cover Clerk's authentication bill or prove burst performance. [Pricing](https://supabase.com/pricing) |
| Clerk | Hobby: free up to 50,000 monthly retained users (MRU). Pro page displays $20/month **billed annually**, includes 50,000 MRU, then $0.02/additional MRU | Annual display is not a $20 month-to-month quote. MRU measures returning users, not registered users, sessions or concurrency. Confirm monthly checkout/features before selecting a plan. [Pricing](https://clerk.com/pricing) |
| Resend transactional | Free: 3,000 emails/month with 100/day limit. Pro: $20/month for 50,000 emails, no daily limit; extra emails $0.90/1,000 | Sending rate, delivery and auth-provider mail are separate considerations. [Transactional pricing](https://resend.com/pricing?product=transactional) |
| Cloudflare R2 Standard — alternative only | $0.015/GB-month, $4.50/million Class A, $0.36/million Class B, Internet egress free; free allowance 10 GB-month, 1 million Class A and 10 million Class B/month | Requests, adjacent compute and backups can still cost money; this does not approve a migration. [R2 pricing](https://developers.cloudflare.com/r2/pricing/) |

Clerk's official explainer separately quotes $25/month Pro but says its figures were verified in June 2026. Because the live pricing page exposes an annual toggle, this plan deliberately leaves **current month-to-month Pro checkout unresolved** rather than treating the article as a current binding quote. [Official explainer](https://clerk.com/articles/clerk-pricing-explained).

Supabase's daily database backups are not uploaded-file backups; object backup storage/operations require a separate allowance. [Official backup documentation](https://supabase.com/docs/guides/platform/backups).

## Illustrative baseline arithmetic — not a capacity estimate

Assume one Vercel deploying seat ($20), one Supabase Pro project on Micro (plan $25, compute $10 offset by $10 credit), Resend Pro ($20), and Clerk Hobby if its features/terms are suitable. Reference subtotal **$65/month**, excluding usage overages, monitoring, backups, rate limiting, staging and tax. This is a cost floor for those assumptions, not a recommended production topology.

For comparison only, with the same assumptions and Supabase compute changed:

| Compute assumption | Supabase plan + compute − credit | Combined reference subtotal |
|---|---|---|
| Micro | $25 + $10 − $10 = $25 | $65 |
| Medium | $25 + $60 − $10 = $75 | $115 |
| Large | $25 + $110 − $10 = $125 | $165 |
| XL | $25 + $210 − $10 = $225 | $265 |

Compute is billed hourly, so monthly amounts are approximate. Supabase's pricing table lists Large at $110 while its [compute usage guide](https://supabase.com/docs/guides/platform/manage-your-usage/compute) gives approximately $111; this table uses the pricing-page reference for transparent arithmetic, not an invoice guarantee. The guide confirms the monthly compute credit and that compute hours are outside the spend cap (checked 2026-11-30).

These sizes are **not asserted to handle the workload**. At an arbitrary planning conversion of **₹90/USD (assumption, not verified FX)**, the subtotals are ₹5,850 / ₹10,350 / ₹14,850 / ₹23,850. XL would leave only ₹1,150 under the upper budget before the excluded costs; even Micro's low base says nothing about the 10,000-upload peak. Replace the conversion with actual invoice FX/fees and applicable taxes before approval. No tax rate is assumed here.

## Model usage before promising limits

Monthly object storage = registered users × fraction uploading × average retained bytes/user, plus versions and backup copies. Download egress = download count × mean bytes, adjusted for actual cache hit rate and provider accounting. A file quota is a maximum entitlement, not measured utilization.

Arithmetic examples only: if 5,000 users each retain 0.1 GB / 1 GB / 10 GB, primary objects total approximately 500 GB / 5 TB / 50 TB. None is an approved tier limit. A 10,000-upload test using hypothetical 20 MB files transfers 200 GB of payload in one burst, before retries and backups. Those file sizes are examples, not accepted upload sizes.

Model app requests and compute duration, active-memory time, DB query cost/connection pressure, object requests, cache behavior and logs from [capacity tests](CAPACITY_AND_TESTING.md). A burst's total cost depends on duration, repeat frequency and bytes—not just account count.

For email, 5,000 one-time welcomes are very different from 5,000 daily digests (about 150,000 sends in a 30-day month). Resend is not necessarily the sender for Clerk verification; avoid double-counting or assuming one vendor's allowance covers another. No-AI beta excludes AI-provider usage from the intended workload; existing AI endpoints must be gated to prevent accidental spend.

## Unpriced / unresolved items

- Suitable database compute, pool tier, geographic placement and repeat-peak duration.
- Vercel measured compute/transfer charges, additional seats and staging.
- Clerk monthly plan/features, verification methods, optional SMS and provider burst arrangements.
- Shared limiter, jobs/queues and independent uptime provider, if selected.
- Sentry/PostHog event volumes, retention/sampling, privacy settings and actual selected plans; no unverified prices quoted. Official references: [Sentry](https://sentry.io/pricing/), [PostHog](https://posthog.com/pricing).
- GitHub private-repository Actions minutes/storage, load generators, test mail sinks and temporary load-test infrastructure. [Official billing reference](https://docs.github.com/en/billing/concepts/product-billing/github-actions).
- Database/file backup copies, retention/versioning, restore exercises, domains/support tooling and abuse reserve.
- Whether the founder's monthly cap includes one-off stress/restore testing or whether tests need a separately approved budget.

## Proposed budget controls

Assign an owner, alerts by provider and total spend forecast. Decide soft/hard thresholds, reserve for incidents, and the behavior of hard caps (which may reduce availability). Reconcile actual invoices weekly during rollout. Do not enable auto-scaling or “unlimited” trials without a bounded forecast.

**Planning conclusion:** base fees can fall inside the target; peak-capacity feasibility remains open. Reconcile [TRIAL_AND_LIMITS.md](TRIAL_AND_LIMITS.md) with measured storage/egress and workload bills before promising benefits.
