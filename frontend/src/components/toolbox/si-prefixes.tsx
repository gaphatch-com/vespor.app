import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface Prefix {
  symbol: string
  name: string
  exponent: number
}

const PREFIXES: Prefix[] = [
  { symbol: "Y", name: "yotta", exponent: 24 },
  { symbol: "Z", name: "zetta", exponent: 21 },
  { symbol: "E", name: "exa", exponent: 18 },
  { symbol: "P", name: "peta", exponent: 15 },
  { symbol: "T", name: "tera", exponent: 12 },
  { symbol: "G", name: "giga", exponent: 9 },
  { symbol: "M", name: "mega", exponent: 6 },
  { symbol: "k", name: "kilo", exponent: 3 },
  { symbol: "h", name: "hecto", exponent: 2 },
  { symbol: "da", name: "deka", exponent: 1 },
  { symbol: "—", name: "(base unit)", exponent: 0 },
  { symbol: "d", name: "deci", exponent: -1 },
  { symbol: "c", name: "centi", exponent: -2 },
  { symbol: "m", name: "milli", exponent: -3 },
  { symbol: "μ", name: "micro", exponent: -6 },
  { symbol: "n", name: "nano", exponent: -9 },
  { symbol: "p", name: "pico", exponent: -12 },
  { symbol: "f", name: "femto", exponent: -15 },
  { symbol: "a", name: "atto", exponent: -18 },
  { symbol: "z", name: "zepto", exponent: -21 },
  { symbol: "y", name: "yocto", exponent: -24 },
]

// String-built decimal expansion — exact for both 10^24 and 10^-24, where
// floating point would lose precision or fall back to exponential notation.
function decimalString(exponent: number): string {
  if (exponent === 0) return "1"
  if (exponent > 0) {
    const digits = "1" + "0".repeat(exponent)
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  }
  return "0." + "0".repeat(-exponent - 1) + "1"
}

/**
 * Reference table of SI prefixes from yotta (10^24) down to yocto (10^-24):
 * symbol, name, exponent, and the full decimal expansion.
 */
export function SiPrefixes() {
  return (
    <div className="overflow-hidden rounded-md border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-xs font-medium text-muted-foreground">Symbol</TableHead>
            <TableHead className="text-xs font-medium text-muted-foreground">Name</TableHead>
            <TableHead className="text-xs font-medium text-muted-foreground">Exponent</TableHead>
            <TableHead className="text-xs font-medium text-muted-foreground">Decimal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {PREFIXES.map((p) => (
            <TableRow
              key={p.symbol + p.exponent}
              className={p.exponent === 0 ? "bg-primary/10" : undefined}
            >
              <TableCell className="readout text-base font-semibold text-primary">{p.symbol}</TableCell>
              <TableCell>{p.name}</TableCell>
              <TableCell className="readout text-muted-foreground">
                10<sup>{p.exponent >= 0 ? p.exponent : `−${-p.exponent}`}</sup>
              </TableCell>
              <TableCell className="readout">{decimalString(p.exponent)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
