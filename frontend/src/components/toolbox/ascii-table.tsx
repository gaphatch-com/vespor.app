"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// Control-character names for 0-31 and the DEL at 127 — the codes with no
// printable glyph of their own. 32 (space) gets a visible placeholder glyph
// so the row isn't a blank cell.
const CONTROL_NAMES: Record<number, string> = {
  0: "NUL",
  1: "SOH",
  2: "STX",
  3: "ETX",
  4: "EOT",
  5: "ENQ",
  6: "ACK",
  7: "BEL",
  8: "BS",
  9: "TAB",
  10: "LF",
  11: "VT",
  12: "FF",
  13: "CR",
  14: "SO",
  15: "SI",
  16: "DLE",
  17: "DC1",
  18: "DC2",
  19: "DC3",
  20: "DC4",
  21: "NAK",
  22: "SYN",
  23: "ETB",
  24: "CAN",
  25: "EM",
  26: "SUB",
  27: "ESC",
  28: "FS",
  29: "GS",
  30: "RS",
  31: "US",
  127: "DEL",
}

interface AsciiRow {
  dec: number
  hex: string
  oct: string
  bin: string
  char: string
  name: string
  searchable: string
}

const ROWS: AsciiRow[] = Array.from({ length: 128 }, (_, dec) => {
  const isControl = dec in CONTROL_NAMES
  const name = isControl ? CONTROL_NAMES[dec] : ""
  const char = dec === 32 ? "␣" : isControl ? "•" : String.fromCharCode(dec)
  return {
    dec,
    hex: dec.toString(16).toUpperCase().padStart(2, "0"),
    oct: dec.toString(8).padStart(3, "0"),
    bin: dec.toString(2).padStart(7, "0"),
    char,
    name: dec === 32 ? "SPACE" : name,
    searchable: `${dec} ${name} ${dec === 32 ? "space" : String.fromCharCode(dec)}`.toLowerCase(),
  }
})

/**
 * Searchable reference table of ASCII codes 0-127 — dec/hex/oct/binary/char,
 * with control-character names shown where there's no printable glyph.
 */
export function AsciiTable() {
  const [query, setQuery] = useState("")

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return ROWS
    return ROWS.filter((r) => r.searchable.includes(q))
  }, [query])

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by character, name, or number…"
          className="pl-9"
          aria-label="Search ASCII table"
        />
      </div>

      <div className="max-h-[28rem] overflow-y-auto rounded-md border border-border">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-card">
            <TableRow>
              <TableHead className="text-xs font-medium text-muted-foreground">Dec</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground">Hex</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground">Oct</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground">Binary</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground">Char</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                  No matches for &ldquo;{query}&rdquo;.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.dec}>
                  <TableCell className="readout">{r.dec}</TableCell>
                  <TableCell className="readout text-muted-foreground">
                    0x{r.hex}
                  </TableCell>
                  <TableCell className="readout text-muted-foreground">
                    {r.oct}
                  </TableCell>
                  <TableCell className="readout text-muted-foreground">
                    {r.bin}
                  </TableCell>
                  <TableCell>
                    <span className="readout text-base text-primary">{r.char}</span>
                    {r.name ? (
                      <span className="ml-2 text-xs font-medium text-muted-foreground">
                        {r.name}
                      </span>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
