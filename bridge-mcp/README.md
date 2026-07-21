# Vespor metrics bridge

A read-only feed of Vespor's numbers — revenue (MRR/ARR), users, waitlist and
product usage — for an external portfolio dashboard (`apps.gaphatch.com`) and for
Claude via MCP.

Two pieces:

1. **The API** — `GET /api/bridge/metrics` on the Vespor deployment.
2. **The MCP server** — this package, which wraps that API as MCP tools.

---

## 1. Set the shared secret

Generate a key and set it in **both** places (same value):

```bash
openssl rand -hex 32
```

- Vespor deployment (Vercel → project → Environment Variables): `BRIDGE_API_KEY`
- Wherever the consumer runs (apps.gaphatch.com server, or this MCP server)

`BRIDGE_API_KEY` is **server-to-server**. It is deliberately not `NEXT_PUBLIC_`,
and the route sends **no CORS headers**, so a browser can't call it. Call it from
your server (route handler / cron / server component) — never from client JS, or
the key ends up in the page bundle.

## 2. The API

```bash
curl -H "Authorization: Bearer $BRIDGE_API_KEY" https://vespor.app/api/bridge/metrics
```

```json
{
  "app": "vespor",
  "generatedAt": "2026-07-20T07:20:00.000Z",
  "currency": "INR",
  "revenue": { "mrr": 99, "arr": 1188, "activePro": 1, "trialing": 0,
               "pastDue": 0, "churned": 0, "proPriceMonthly": 99 },
  "users":   { "total": 9, "telegramLinked": 0 },
  "waitlist":{ "total": 1, "last24h": 0, "last7d": 1 },
  "usage":   { "subjects": 9, "notes": 19, "tasks": 12, "files": 2,
               "aiGenerations": 23 }
}
```

Responses:

| Status | Meaning |
| --- | --- |
| `200` | Metrics |
| `401` | Missing/incorrect key |
| `429` | Rate limited — ~60/min per IP, plus a global cap of 20 *failed* auths/min |
| `502` | Upstream database error — metrics genuinely unavailable |
| `503` | `DATABASE_URL` or a valid `BRIDGE_API_KEY` missing on the deployment |

The rate limiter is in-memory and **per serverless instance**, so treat 60/min as
approximate, not a contract — a cold instance starts a fresh window, and several
concurrent instances each keep their own count. The failed-auth cap is what
bounds key guessing; it is deliberately global rather than per-IP, because a
per-IP budget can be reset by rotating the source address.

`BRIDGE_API_KEY` must be **at least 32 characters** — the endpoint fails closed
(503) on a shorter one rather than serving revenue data behind a weak secret.

**Aggregates only — no personal data.** No emails, no names, no per-user rows.
If the dashboard ever needs per-user detail, add a separate, tightly scoped
endpoint rather than widening this one.

A `502` means *unknown*, not zero. The endpoint deliberately fails loudly instead
of reporting `0` when the database is unreachable — otherwise a transient error
would look like revenue collapsing to ₹0.

## 3. The MCP server

```bash
cd bridge-mcp && npm install

# verify credentials without an MCP client:
BRIDGE_API_KEY=xxx npm run check
```

Add to your MCP client config (e.g. `~/.claude.json`):

```jsonc
{
  "mcpServers": {
    "vespor-bridge": {
      "command": "node",
      "args": ["/Users/nishhaamm/Desktop/projects/vespor/bridge-mcp/src/index.js"],
      "env": {
        "BRIDGE_API_KEY": "your-key-here",
        "VESPOR_BASE_URL": "https://vespor.app"
      }
    }
  }
}
```

Tools:

| Tool | Returns |
| --- | --- |
| `vespor_metrics` | Everything (`format: "summary"` \| `"json"`) |
| `vespor_revenue` | MRR, ARR, active Pro, trialing, past due, churned |
| `vespor_growth` | Users, waitlist total / 24h / 7d |

## 4. Consuming from apps.gaphatch.com

Server-side only. Example Next.js route handler:

```ts
export async function GET() {
  const res = await fetch("https://vespor.app/api/bridge/metrics", {
    headers: { Authorization: `Bearer ${process.env.BRIDGE_API_KEY!}` },
    cache: "no-store",
  })
  if (!res.ok) return Response.json({ error: "vespor unavailable" }, { status: 502 })
  return Response.json(await res.json())
}
```

Adding more apps later: give each its own `/api/bridge/metrics` with the same
response shape and its own key, then fan out from the dashboard.

## Notes

- MRR is derived (`activePro × ₹99`) from DB subscription state, not from
  Stripe/Razorpay. Once billing is live, treat the provider as authoritative for
  revenue and this as a fast approximation.
- Rotate the key by updating it in both places; there is no key list.
