import { describe, expect, it } from "vitest"
import {
  devBypassConfig,
  devBypassRequested,
  isLocalDbUrl,
} from "@/lib/auth/dev-bypass"

const LOCAL = "postgresql://me@localhost:5433/vespor_dev"
const base = {
  DEV_AUTH_BYPASS: "1",
  NODE_ENV: "development",
  DATABASE_URL: LOCAL,
  DIRECT_URL: LOCAL,
}

describe("isLocalDbUrl", () => {
  it("accepts local hosts", () => {
    expect(isLocalDbUrl("postgresql://me@localhost:5433/db")).toBe(true)
    expect(isLocalDbUrl("postgresql://me:pw@127.0.0.1:5432/db")).toBe(true)
    expect(isLocalDbUrl("postgresql://me@[::1]:5432/db")).toBe(true)
  })
  it("rejects remote hosts, lookalikes and junk", () => {
    expect(
      isLocalDbUrl("postgresql://postgres:pw@db.jhzlyipurjooqclnlijk.supabase.co:5432/postgres")
    ).toBe(false)
    expect(isLocalDbUrl("postgresql://me@localhost.evil.com:5432/db")).toBe(false)
    expect(isLocalDbUrl("postgresql://me@evil.com/localhost")).toBe(false)
    expect(isLocalDbUrl("not a url")).toBe(false)
    expect(isLocalDbUrl(undefined)).toBe(false)
    expect(isLocalDbUrl("")).toBe(false)
  })
})

describe("devBypassRequested", () => {
  it("needs the flag, development mode, and no Vercel", () => {
    expect(devBypassRequested(base)).toBe(true)
    expect(devBypassRequested({ ...base, DEV_AUTH_BYPASS: "0" })).toBe(false)
    expect(devBypassRequested({ ...base, DEV_AUTH_BYPASS: undefined })).toBe(false)
    expect(devBypassRequested({ ...base, NODE_ENV: "production" })).toBe(false)
    expect(devBypassRequested({ ...base, NODE_ENV: "test" })).toBe(false)
    expect(devBypassRequested({ ...base, VERCEL: "1" })).toBe(false)
    expect(devBypassRequested({ ...base, VERCEL_ENV: "preview" })).toBe(false)
  })
})

describe("devBypassConfig", () => {
  it("returns the dev identity when everything is local", () => {
    expect(devBypassConfig(base)).toEqual({
      clerkId: "dev_bypass_user",
      email: "dev@vespor.local",
      name: "Dev User",
      plan: "FREE",
    })
  })
  it("honors a custom email and plan", () => {
    const c = devBypassConfig({
      ...base,
      DEV_AUTH_EMAIL: " Me@Example.com ",
      DEV_AUTH_PLAN: "pro",
    })
    expect(c?.email).toBe("me@example.com")
    expect(c?.plan).toBe("PRO")
  })
  it("falls back to FREE for an unknown plan", () => {
    expect(devBypassConfig({ ...base, DEV_AUTH_PLAN: "GOLD" })?.plan).toBe("FREE")
  })
  it("is off unless requested", () => {
    expect(devBypassConfig({ ...base, DEV_AUTH_BYPASS: undefined })).toBeNull()
    expect(devBypassConfig({ ...base, NODE_ENV: "production" })).toBeNull()
    expect(devBypassConfig({ ...base, VERCEL: "1" })).toBeNull()
  })
  it("refuses when either database URL is not local", () => {
    const prod = "postgresql://postgres:pw@db.example.supabase.co:5432/postgres"
    expect(devBypassConfig({ ...base, DATABASE_URL: prod })).toBeNull()
    expect(devBypassConfig({ ...base, DIRECT_URL: prod })).toBeNull()
  })
  it("refuses when a database URL is missing", () => {
    expect(devBypassConfig({ ...base, DATABASE_URL: undefined })).toBeNull()
    expect(devBypassConfig({ ...base, DIRECT_URL: undefined })).toBeNull()
  })
})
