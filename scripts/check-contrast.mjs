#!/usr/bin/env node
// WCAG 2.x contrast check over the pairs declared in design/tokens.json, in
// both light and dark mode. Exits 1 on any failure (run in CI).

import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { hexToRgb } from "./gen-tokens.mjs"

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export function checkPairs(tokens) {
  const failures = []
  for (const { fg, bg, min } of tokens.contrastPairs) {
    const f = tokens.color[fg]
    const b = tokens.color[bg]
    if (!f || !b) {
      failures.push(`Unknown token in pair ${fg} on ${bg}`)
      continue
    }
    for (const mode of ["light", "dark"]) {
      const ratio = contrast(f[mode], b[mode])
      if (ratio < min) {
        failures.push(`${fg} on ${bg} (${mode}): ${ratio.toFixed(2)} < ${min}`)
      }
    }
  }
  return failures
}

const self = fileURLToPath(import.meta.url)
if (process.argv[1] && self === path.resolve(process.argv[1])) {
  const file = path.join(path.dirname(self), "../design/tokens.json")
  const tokens = JSON.parse(readFileSync(file, "utf8"))
  const failures = checkPairs(tokens)
  if (failures.length > 0) {
    console.error("Contrast check FAILED:")
    for (const f of failures) console.error(`  - ${f}`)
    process.exit(1)
  }
  console.log(
    `Contrast OK: ${tokens.contrastPairs.length} pairs pass in light and dark.`
  )
}
