import SwiftUI
import UIKit

// MARK: - Hex + dynamic color helpers

extension Color {
  init(hex: String) {
    let s = hex.trimmingCharacters(in: CharacterSet(charactersIn: "#"))
    var v: UInt64 = 0
    Scanner(string: s).scanHexInt64(&v)
    let r, g, b, a: Double
    switch s.count {
    case 8:
      r = Double((v >> 24) & 0xFF) / 255
      g = Double((v >> 16) & 0xFF) / 255
      b = Double((v >> 8) & 0xFF) / 255
      a = Double(v & 0xFF) / 255
    default:
      r = Double((v >> 16) & 0xFF) / 255
      g = Double((v >> 8) & 0xFF) / 255
      b = Double(v & 0xFF) / 255
      a = 1
    }
    self.init(.sRGB, red: r, green: g, blue: b, opacity: a)
  }

  /// A color that resolves differently in light vs dark mode.
  init(light: String, dark: String) {
    self.init(uiColor: UIColor { traits in
      let hex = traits.userInterfaceStyle == .dark ? dark : light
      return UIColor(Color(hex: hex))
    })
  }
}

// MARK: - Design tokens — "Vespor v2" (mirrors the web's `.v2-landing` palette)
// Warm-black canvas, burnt-orange primary, gold secondary. Deliberately
// dark-locked (light and dark resolve to the same values) because v2 is a dark
// identity — the same reason the web landing is dark-locked.

extension Color {
  static let vesporBackground = Color(light: "12100D", dark: "12100D")
  static let vesporSurface = Color(light: "16130F", dark: "16130F")
  static let vesporCard = Color(light: "1A1713", dark: "1A1713")
  static let vesporForeground = Color(light: "F0E9DD", dark: "F0E9DD")
  static let vesporMutedForeground = Color(light: "8A8172", dark: "8A8172")
  static let vesporBorder = Color(light: "332E26", dark: "332E26")

  static let vesporPrimary = Color(light: "E87A45", dark: "E87A45")
  /// Ink for content sitting *on* `vesporPrimary`. Near-black, not white:
  /// white on #E87A45 is 2.88:1 and fails WCAG AA, this is ~6.6:1. Mirrors the
  /// web's `--primary-foreground` (30 40% 8%) and `.v2-landing`. See DEC-027.
  static let vesporPrimaryForeground = Color(light: "14100A", dark: "14100A")
  static let vesporSecondary = Color(light: "E8C945", dark: "E8C945")
  static let vesporTertiary = Color(light: "3B9C7D", dark: "3B9C7D")
  static let vesporDestructive = Color(light: "E05252", dark: "E05252")
}

// MARK: - Typography
// Manrope (display/headings/numbers) and Inter (body) aren't bundled here, so
// we approximate: rounded system for display, default system for body.

extension Font {
  static func display(_ size: CGFloat, _ weight: Font.Weight = .bold) -> Font {
    .system(size: size, weight: weight, design: .rounded)
  }

  static let vesporLargeTitle = display(30, .heavy)
  static let vesporTitle = display(22, .bold)
  static let vesporHeadline = display(17, .semibold)
  static let vesporBody = Font.system(size: 16, weight: .regular)
  static let vesporCaption = Font.system(size: 13, weight: .regular)
  static func vesporStat(_ size: CGFloat = 34) -> Font { display(size, .heavy) }
}

// MARK: - Spacing / radius

enum Metric {
  static let radius: CGFloat = 12
  static let radiusSmall: CGFloat = 8
  static let cardPadding: CGFloat = 16
  static let gap: CGFloat = 12
}

// MARK: - Reusable card surface

struct VesporCard<Content: View>: View {
  var padding: CGFloat = Metric.cardPadding
  @ViewBuilder var content: () -> Content

  var body: some View {
    content()
      .padding(padding)
      .frame(maxWidth: .infinity, alignment: .leading)
      .background(Color.vesporCard)
      .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
      .overlay(
        RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
          .stroke(Color.vesporBorder, lineWidth: 1)
      )
  }
}
