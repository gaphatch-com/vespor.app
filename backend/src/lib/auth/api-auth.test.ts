import { afterEach, describe, expect, it, vi } from "vitest"
import { serviceConfigured } from "@/lib/auth/api-auth"

afterEach(() => vi.unstubAllEnvs())

function env(vars: Record<string, string>) {
  for (const k of [
    "CLERK_SECRET_KEY",
    "NEXT_PUBLIC_SUPABASE_URL",
    "DEV_AUTH_BYPASS",
    "DATABASE_URL",
    "DIRECT_URL",
    "VERCEL",
    "VERCEL_ENV",
  ]) {
    vi.stubEnv(k, "")
  }
  vi.stubEnv("NODE_ENV", "development")
  for (const [k, v] of Object.entries(vars)) vi.stubEnv(k, v)
}

const LOCAL = "postgresql://me@localhost:5433/vespor_dev"

describe("serviceConfigured", () => {
  it("needs Clerk and Supabase keys in normal operation", () => {
    env({})
    expect(serviceConfigured()).toBe(false)
    env({ CLERK_SECRET_KEY: "sk", NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co" })
    expect(serviceConfigured()).toBe(true)
  })

  it("needs only the local database while the dev bypass is active", () => {
    env({ DEV_AUTH_BYPASS: "1", DATABASE_URL: LOCAL, DIRECT_URL: LOCAL })
    expect(serviceConfigured()).toBe(true)
  })

  it("does not treat a bypass pointed at a remote database as configured", () => {
    const remote = "postgresql://postgres:pw@db.example.supabase.co:5432/postgres"
    env({ DEV_AUTH_BYPASS: "1", DATABASE_URL: remote, DIRECT_URL: remote })
    expect(serviceConfigured()).toBe(false)
  })
})
