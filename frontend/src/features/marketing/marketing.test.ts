import { describe, expect, it } from "vitest"
import { ctaFor, parseStage } from "@/features/marketing/marketing"

describe("launch stage CTA", () => {
  it("defaults to the waitlist", () => {
    expect(parseStage(undefined)).toBe("waitlist")
    expect(parseStage("nonsense")).toBe("waitlist")
    expect(ctaFor("waitlist", {})).toEqual({
      label: "Sign up",
      href: "/waitlist",
      external: false,
    })
  })

  it("points at the stores once the apps are out", () => {
    expect(parseStage("live")).toBe("live")
    expect(ctaFor("live", { ios: "https://apps.apple.com/x" })).toEqual({
      label: "Get the app",
      href: "https://apps.apple.com/x",
      external: true,
    })
    expect(ctaFor("beta", { android: "https://play.google.com/x" }).href).toBe(
      "https://play.google.com/x"
    )
  })

  it("lets visitors choose a store when both apps are live", () => {
    expect(
      ctaFor("live", {
        ios: "https://apps.apple.com/x",
        android: "https://play.google.com/x",
      })
    ).toEqual({
      label: "Get the app",
      href: "/waitlist#download",
      external: false,
    })
  })

  it("falls back to the waitlist when no store link exists yet", () => {
    expect(ctaFor("live", {}).href).toBe("/waitlist")
  })
})

describe("site mode", () => {
  it("keeps the product under wraps unless the full site is switched on", async () => {
    const { parseSiteMode } = await import("@/features/marketing/marketing")
    expect(parseSiteMode(undefined)).toBe("teaser")
    expect(parseSiteMode("anything")).toBe("teaser")
    expect(parseSiteMode("full")).toBe("full")
  })
})
