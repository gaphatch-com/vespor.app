# Security & Privacy — Vespor

*Phase 2 · After building · Owner: Eng/Security · Status: living*

## Threat model (top risks)


| Threat                      | Impact                                       | Control                                                                                                                                        |
| --------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **IDOR / cross-user reads** | One student reads another's notes/attendance | RLS on every table keyed to user id; integration tests.                                                                                        |
| **Webhook forgery**         | Fake payment → free Pro; spoofed bot msgs    | Verify signatures (Stripe, Razorpay, WhatsApp HMAC, Clerk) + Telegram secret-token header; `update_id`/`message.id` dedup; reject on mismatch. |
| **Secret leakage**          | Provider keys exposed to browser             | No secrets in `NEXT_PUBLIC_`; server-only `supabase-server.ts`; `.env.local` gitignored.                                                       |
| **AI abuse / cost blowup**  | Runaway spend, DoS                           | Per-tier rate limits; `ai_usage` logging; server-side keys only.                                                                               |
| **File abuse**              | Malicious uploads                            | Type/size validation; scoped storage buckets; signed URLs.                                                                                     |
| **Auth bypass**             | Access without session                       | Clerk-guarded routes; server-side session checks.                                                                                              |




## Controls in place / required



### Authentication & authorization

- Clerk v6 for auth; every API route checks the server-side session.
- Authorization enforced at the DB via RLS (`user_id = auth.uid()` pattern), not only in app code.
- Entitlement (Free vs Student Pro) checked server-side before gated features.



### Secrets management

- Secrets in `.env.local` (gitignored); template in `.env.example`.
- Only truly public values use `NEXT_PUBLIC_`.
- Admin Supabase client never imported client-side.



### Data protection

- TLS everywhere (Vercel/Supabase managed).
- Storage buckets scoped; access via signed URLs.
- Minimize PII; Telegram chatId / WhatsApp number stored only for linked users.



### Webhooks

- All inbound webhooks verify provider signatures before processing.
- Idempotency on payment events to avoid double-processing.



## Privacy commitments

- Student data is theirs: isolated per user, never sold.
- **Deletion:** user can delete account → cascade rows + storage objects.
- **Export:** provide data export on request (roadmap).
- **AI:** user material sent to our AI provider (**DeepSeek**) only to fulfill the user's request; document provider data handling in the privacy policy.
- India-first data expectations; see [../03-before-launch/LEGAL_COMPLIANCE.md](../03-before-launch/LEGAL_COMPLIANCE.md) (DPDP Act, etc.).



## Security review cadence

- `/security-review` at the end of every sprint and before production deploy (quality gate).
- Focus areas: auth gaps, RLS/IDOR, webhook signature verification, `NEXT_PUBLIC_` leaks, AI rate-limit bypass.
- Sentry monitors runtime errors; investigate security-relevant exceptions promptly.



## Incident handling

Security incidents follow [../04-during-launch/INCIDENT_RESPONSE_ROLLBACK.md](../04-during-launch/INCIDENT_RESPONSE_ROLLBACK.md): contain → assess → notify affected users if data exposed → remediate → post-mortem.

## Pre-launch security checklist

- [ ] RLS policy present and tested on all 44 tables.
- [ ] IDOR test suite passes (user A ≠ user B).
- [ ] All webhooks verify signatures + idempotent.
- [ ] No secret in any `NEXT_PUBLIC_` var or client bundle.
- [ ] AI routes rate-limited; abuse tested.
- [ ] File upload validation in place.
- [ ] Dependency audit clean (`npm audit` triaged).
- [ ] Sentry + logging capture security-relevant events.

---

Related: [DATA_MODEL.md](DATA_MODEL.md) · [TESTING_QA_PL](TESTING_QA_PLAN.md)

[AN.md](TESTING_QA_PLAN.md) · [../03-before-launch/LEGAL_COMPLIANCE.md](../03-before-launch/LEGAL_COMPLIANCE.md) · `docs/legal/`.