import { test } from "node:test"
import assert from "node:assert/strict"
import { hexToRgb, renderSwift, renderKotlin } from "./gen-tokens.mjs"
import { contrast, checkPairs } from "./check-contrast.mjs"

test("hexToRgb parses 6-digit hex with or without #", () => {
  assert.deepEqual(hexToRgb("#2FBF87"), [47, 191, 135])
  assert.deepEqual(hexToRgb("ffffff"), [255, 255, 255])
  assert.throws(() => hexToRgb("#abc"), /invalid hex/i)
})

test("contrast matches known WCAG ratios", () => {
  assert.equal(contrast("#000000", "#FFFFFF").toFixed(2), "21.00")
  assert.equal(contrast("#FFFFFF", "#FFFFFF").toFixed(2), "1.00")
  assert.equal(contrast("#12261E", "#2FBF87").toFixed(2), "6.75")
  // order does not matter
  assert.equal(contrast("#2FBF87", "#12261E").toFixed(2), "6.75")
})

const tiny = {
  color: {
    ink: { light: "#000000", dark: "#FFFFFF" },
    bg: { light: "#FFFFFF", dark: "#000000" },
    mint: { light: "#2FBF87", dark: "#4FD9A3" },
  },
  radius: { card: 16 },
  space: { md: 12 },
  contrastPairs: [{ fg: "ink", bg: "bg", min: 4.5 }],
}

test("checkPairs passes valid pairs in both modes", () => {
  assert.deepEqual(checkPairs(tiny), [])
})

test("checkPairs reports a failing pair with mode and ratio", () => {
  const bad = {
    ...tiny,
    contrastPairs: [{ fg: "mint", bg: "bg", min: 4.5 }],
  }
  const failures = checkPairs(bad)
  assert.equal(failures.length, 1)
  assert.match(failures[0], /mint on bg \(light\): 2\.\d\d < 4\.5/)
})

test("checkPairs reports unknown token names", () => {
  const bad = { ...tiny, contrastPairs: [{ fg: "nope", bg: "bg", min: 4.5 }] }
  assert.match(checkPairs(bad)[0], /unknown token/i)
})

test("renderSwift is deterministic and emits every color, radius and space", () => {
  const a = renderSwift(tiny)
  assert.equal(a, renderSwift(tiny))
  assert.match(a, /static let ink = Color\(light: 0x000000, dark: 0xFFFFFF\)/)
  assert.match(a, /static let mint = Color\(light: 0x2FBF87, dark: 0x4FD9A3\)/)
  assert.match(a, /static let card: CGFloat = 16/)
  assert.match(a, /static let md: CGFloat = 12/)
  assert.match(a, /GENERATED/)
})

test("renderCss scopes the light values to .mint (the public site is light only)", async () => {
  const { renderCss } = await import("./gen-tokens.mjs")
  const css = renderCss(tiny)
  assert.match(css, /\.mint \{[^}]*--m-ink: 0 0 0;/)
  assert.doesNotMatch(css, /\.dark/)
  assert.match(css, /color-scheme: light;/)
  // shadcn variables are remapped inside the scope, as HSL channels.
  assert.match(css, /\.mint \{[^}]*--background: 0 0% 100%;/)
  assert.match(css, /\.mint \{[^}]*--primary: 157 61% 47%;/)
})

test("renderKotlin emits ARGB pairs for every color, radius and space token", () => {
  const out = renderKotlin(tiny)
  assert.match(out, /package com\.vespor\.android\.design/)
  assert.match(out, /val mint = ColorPair\(light = 0xFF2FBF87, dark = 0xFF4FD9A3\)/)
  assert.match(out, /val ink = ColorPair\(light = 0xFF000000, dark = 0xFFFFFFFF\)/)
  assert.match(out, /const val card: Int = 16/)
  assert.match(out, /const val md: Int = 12/)
})
