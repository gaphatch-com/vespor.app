# Security Policy

We take the security of Vespor and its users' academic data seriously.

## Reporting a vulnerability

**Please do not open a public issue for security vulnerabilities.**

Instead, report it privately:

- Email **devc.nisham@gmail.com** with the subject line `SECURITY: <short summary>`, or
- Use GitHub's [private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)
  on this repository.

Please include:

- A description of the vulnerability and its impact
- Steps to reproduce (proof-of-concept if possible)
- Affected area (auth, data access, payments, AI endpoints, WhatsApp webhook, etc.)

## What to expect

- **Acknowledgement** within 72 hours.
- An assessment and remediation plan once triaged.
- Credit for responsible disclosure, if you'd like it.

## Scope

Areas we care about most:

- **Auth gaps** and broken access control
- **RLS / IDOR** — one user reading or modifying another user's data
- **Webhook signature verification** (Stripe, Razorpay, WhatsApp)
- **Secret leakage** via `NEXT_PUBLIC_` env vars
- **AI rate-limit bypass** and prompt-injection leading to data exposure

Thank you for helping keep students' data safe.
