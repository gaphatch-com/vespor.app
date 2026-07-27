/**
 * Minimal RFC 4180 CSV parser.
 *
 * Written rather than pulled in: the import surface is one paste box, and a
 * dependency for this would be more code to audit than the parser itself.
 * Handles the things that actually break real spreadsheet exports —
 * quoted fields containing commas, escaped quotes, newlines inside quotes,
 * CRLF line endings, and the UTF-8 BOM Excel prepends.
 */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^﻿/, "") // Excel's BOM
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotes = false
  let i = 0

  const pushField = () => {
    row.push(field.trim())
    field = ""
  }
  const pushRow = () => {
    pushField()
    // Ignore lines that are entirely empty
    if (row.some((c) => c !== "")) rows.push(row)
    row = []
  }

  while (i < text.length) {
    const ch = text[i]

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"' // escaped quote
          i += 2
          continue
        }
        inQuotes = false
        i++
        continue
      }
      field += ch
      i++
      continue
    }

    if (ch === '"') {
      inQuotes = true
      i++
      continue
    }
    if (ch === ",") {
      pushField()
      i++
      continue
    }
    if (ch === "\r") {
      // CRLF or lone CR
      if (text[i + 1] === "\n") i++
      pushRow()
      i++
      continue
    }
    if (ch === "\n") {
      pushRow()
      i++
      continue
    }

    field += ch
    i++
  }

  // Final field / row, when the file doesn't end in a newline
  if (field !== "" || row.length > 0) pushRow()

  return rows
}

/** Normalises a header cell so "Max Marks", "max_marks" and "MAXMARKS" match. */
export function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[\s_\-.]/g, "")
}
