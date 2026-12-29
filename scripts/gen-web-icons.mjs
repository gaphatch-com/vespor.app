// Export the shared wing mark using Vespor's authoritative design tokens.
import fs from "node:fs/promises"
import sharp from "sharp"
const {
  web: { color },
} = JSON.parse(
  await fs.readFile(new URL("../design/tokens.json", import.meta.url), "utf8")
)
const path =
  "M2 24C13 8 30 12 47 1 39 16 24 14 2 24ZM0 31c10-10 24-8 36-15C29 29 15 25 0 31Z"
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${color.ink.light}"/><path transform="translate(8 15)" fill="${color.mint.light}" d="${path}"/></svg>\n`
const root = new URL("../frontend/", import.meta.url)
await fs.writeFile(new URL("src/app/icon.svg", root), svg)
await fs.writeFile(new URL("public/icons/icon.svg", root), svg)
await sharp(Buffer.from(svg))
  .resize(180, 180)
  .png()
  .toFile(new URL("src/app/apple-icon.png", root).pathname)
const png = await sharp(Buffer.from(svg)).resize(32, 32).png().toBuffer()
const header = Buffer.alloc(22)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(1, 4)
header[6] = 32
header[7] = 32
header.writeUInt16LE(1, 10)
header.writeUInt16LE(32, 12)
header.writeUInt32LE(png.length, 14)
header.writeUInt32LE(22, 18)
await fs.writeFile(
  new URL("src/app/favicon.ico", root),
  Buffer.concat([header, png])
)
