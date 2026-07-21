#!/usr/bin/env node
/**
 * Vespor bridge MCP server.
 *
 * Exposes the read-only metrics bridge (GET /api/bridge/metrics) as MCP tools so
 * Claude — or any MCP client, including a portfolio dashboard on
 * apps.gaphatch.com — can ask for Vespor's analytics, revenue and user numbers.
 *
 * Config (env):
 *   BRIDGE_API_KEY   required — same secret as the Vespor deployment
 *   VESPOR_BASE_URL  optional — defaults to https://vespor.app
 *
 * The key is read from the environment and sent as a Bearer header. It is never
 * logged, never echoed in tool output, and never placed in a URL.
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js"
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js"

const BASE_URL = (process.env.VESPOR_BASE_URL || "https://vespor.app").replace(
  /\/+$/,
  ""
)
const API_KEY = process.env.BRIDGE_API_KEY

// The bridge key is a bearer credential: it must only ever leave this process
// over TLS. A plain-http base URL would put it on the wire in clear text, so
// refuse it outright — except for localhost, where there is no network hop.
function assertSecureBaseUrl(url) {
  const { protocol, hostname } = new URL(url)
  const isLoopback = hostname === "localhost" || hostname === "127.0.0.1"
  if (protocol !== "https:" && !isLoopback) {
    throw new Error(
      `Refusing to send BRIDGE_API_KEY over ${protocol}// — set VESPOR_BASE_URL to an https:// URL.`
    )
  }
}

// A hung upstream must not hang the MCP client's tool call forever: Node's
// fetch has no default timeout, so the request would never settle.
const REQUEST_TIMEOUT_MS = 30_000

async function fetchMetrics() {
  if (!API_KEY) {
    throw new Error(
      "BRIDGE_API_KEY is not set. Add it to the MCP server's env config."
    )
  }
  assertSecureBaseUrl(BASE_URL)

  const res = await fetch(`${BASE_URL}/api/bridge/metrics`, {
    headers: { Authorization: `Bearer ${API_KEY}` },
    // Never follow a redirect: a 3xx to another origin would replay the
    // Authorization header at whatever host the redirect names.
    redirect: "error",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })

  if (res.status === 401) {
    throw new Error(
      "Unauthorized — BRIDGE_API_KEY does not match the deployment."
    )
  }
  if (res.status === 429) {
    throw new Error("Rate limited by the bridge. Try again in a minute.")
  }
  if (res.status === 503) {
    throw new Error(
      "Bridge not configured on the server — set BRIDGE_API_KEY in the Vespor deployment."
    )
  }
  if (!res.ok) {
    throw new Error(`Bridge returned HTTP ${res.status}.`)
  }

  // A 200 is not proof of JSON — deployment protection and WAF challenges both
  // answer 200 with an HTML interstitial. Say so, instead of surfacing a raw
  // "Unexpected token '<'" that reads like a bug in this server.
  const body = await res.text()
  try {
    return JSON.parse(body)
  } catch {
    throw new Error(
      "Bridge returned a non-JSON body (HTTP 200). Check for deployment protection or a proxy interstitial in front of the endpoint."
    )
  }
}

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`

function summarize(m) {
  return [
    `Vespor — ${m.generatedAt}`,
    ``,
    `Revenue (${m.currency})`,
    `  MRR              ${inr(m.revenue.mrr)}`,
    `  ARR              ${inr(m.revenue.arr)}`,
    `  Active Pro       ${m.revenue.activePro} × ${inr(m.revenue.proPriceMonthly)}/mo`,
    `  Trialing         ${m.revenue.trialing}`,
    `  Past due         ${m.revenue.pastDue}`,
    `  Churned          ${m.revenue.churned}`,
    ``,
    `Users`,
    `  Total            ${m.users.total}`,
    `  Telegram linked  ${m.users.telegramLinked}`,
    ``,
    `Waitlist`,
    `  Total            ${m.waitlist.total}`,
    `  Last 24h         ${m.waitlist.last24h}`,
    `  Last 7d          ${m.waitlist.last7d}`,
    ``,
    `Usage`,
    `  Subjects ${m.usage.subjects} · Notes ${m.usage.notes} · Tasks ${m.usage.tasks} · Files ${m.usage.files} · AI generations ${m.usage.aiGenerations}`,
  ].join("\n")
}

const TOOLS = [
  {
    name: "vespor_metrics",
    description:
      "Full Vespor snapshot: revenue (MRR/ARR, active Pro, trialing, past due, churned), users, waitlist and product usage. Aggregates only — contains no personal data.",
    inputSchema: {
      type: "object",
      properties: {
        format: {
          type: "string",
          enum: ["summary", "json"],
          description:
            "'summary' for a readable table (default), 'json' for the raw payload.",
        },
      },
    },
  },
  {
    name: "vespor_revenue",
    description:
      "Just Vespor's revenue: MRR, ARR, active Pro subscriptions, trialing, past due and churned counts.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "vespor_growth",
    description:
      "Just Vespor's growth: total users, waitlist total and signups in the last 24 hours and 7 days.",
    inputSchema: { type: "object", properties: {} },
  },
]

const server = new Server(
  { name: "vespor-bridge", version: "0.1.0" },
  { capabilities: { tools: {} } }
)

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }))

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params

  // Reject an unknown tool BEFORE hitting the bridge. Doing it after the fetch
  // meant any bogus tool name still cost a full eleven-query snapshot upstream.
  if (!TOOLS.some((t) => t.name === name)) {
    return {
      isError: true,
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
    }
  }

  try {
    const m = await fetchMetrics()

    let text
    if (name === "vespor_revenue") {
      text = JSON.stringify({ currency: m.currency, ...m.revenue }, null, 2)
    } else if (name === "vespor_growth") {
      text = JSON.stringify({ users: m.users, waitlist: m.waitlist }, null, 2)
    } else {
      text = args.format === "json" ? JSON.stringify(m, null, 2) : summarize(m)
    }

    return { content: [{ type: "text", text }] }
  } catch (err) {
    return {
      isError: true,
      content: [{ type: "text", text: `Vespor bridge error: ${err.message}` }],
    }
  }
})

// `--selftest` hits the bridge once and prints the summary — handy for checking
// credentials without wiring up an MCP client.
if (process.argv.includes("--selftest")) {
  fetchMetrics()
    .then((m) => {
      console.log(summarize(m))
      process.exit(0)
    })
    .catch((e) => {
      console.error("selftest failed:", e.message)
      process.exit(1)
    })
} else {
  await server.connect(new StdioServerTransport())
}
