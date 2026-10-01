// Renders the Vespor app icon (1024×1024 PNG): the mascot on a light mint
// background. Same geometry as components/brand/mascot.tsx (120×120 viewBox).
//
//   swift scripts/render-app-icon.swift Vespor/Resources/Assets.xcassets/AppIcon.appiconset/icon.png
import AppKit
import CoreGraphics

func rgb(_ hex: UInt32) -> CGColor {
  CGColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
}

let size = 1024
let out = CommandLine.arguments.dropFirst().first ?? "icon.png"
let ctx = CGContext(
  data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
  space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
)!

// Background: light mint, a touch brighter at the top.
let gradient = CGGradient(colorsSpace: CGColorSpace(name: CGColorSpace.sRGB)!, colors: [rgb(0xEFFCF5), rgb(0xCDF3E1)] as CFArray, locations: [0, 1])!
ctx.drawLinearGradient(gradient, start: CGPoint(x: 0, y: CGFloat(size)), end: CGPoint(x: 0, y: 0), options: [])

// Mascot space: y down, 120 units, centred.
ctx.translateBy(x: 0, y: CGFloat(size))
ctx.scaleBy(x: 1, y: -1)
let scale: CGFloat = 7.4
ctx.translateBy(x: 512 - 60 * scale, y: 548 - 60 * scale)
ctx.scaleBy(x: scale, y: scale)

func ear(x: CGFloat, angle: CGFloat, pivot: CGPoint) {
  ctx.saveGState()
  ctx.translateBy(x: pivot.x, y: pivot.y)
  ctx.rotate(by: angle * .pi / 180)
  ctx.translateBy(x: -pivot.x, y: -pivot.y)
  ctx.addPath(CGPath(roundedRect: CGRect(x: x, y: 10, width: 13, height: 30), cornerWidth: 6.5, cornerHeight: 6.5, transform: nil))
  ctx.setFillColor(rgb(0xFFD766))
  ctx.fillPath()
  ctx.restoreGState()
}
ear(x: 38, angle: -18, pivot: CGPoint(x: 44, y: 25))
ear(x: 69, angle: 18, pivot: CGPoint(x: 76, y: 25))

ctx.setFillColor(rgb(0x2FBF87))
ctx.fillEllipse(in: CGRect(x: 18, y: 36, width: 84, height: 72))

ctx.setFillColor(rgb(0x12261E))
ctx.fillEllipse(in: CGRect(x: 42.5, y: 61.5, width: 9, height: 9))
ctx.fillEllipse(in: CGRect(x: 68.5, y: 61.5, width: 9, height: 9))

ctx.setFillColor(rgb(0xFFD766))
ctx.fillEllipse(in: CGRect(x: 33, y: 73, width: 10, height: 10))
ctx.fillEllipse(in: CGRect(x: 77, y: 73, width: 10, height: 10))

ctx.setStrokeColor(rgb(0x12261E))
ctx.setLineWidth(3.5)
ctx.setLineCap(.round)
ctx.move(to: CGPoint(x: 50, y: 80))
ctx.addQuadCurve(to: CGPoint(x: 70, y: 80), control: CGPoint(x: 60, y: 90))
ctx.strokePath()

let image = ctx.makeImage()!
let rep = NSBitmapImageRep(cgImage: image)
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out))
print("Wrote \(out)")
