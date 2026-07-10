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

// MARK: - Design tokens (mirrors frontend/src/app/globals.css MD3 vars)

extension Color {
  static let vesporBackground = Color(light: "FFFFFF", dark: "0A0A0A")
  static let vesporSurface = Color(light: "F7F7FB", dark: "101010")
  static let vesporCard = Color(light: "FFFFFF", dark: "141414")
  static let vesporForeground = Color(light: "0F0E1A", dark: "F2F0EC")
  static let vesporMutedForeground = Color(light: "5B5A6E", dark: "A8A49B")
  static let vesporBorder = Color(light: "E4E3EF", dark: "292929")

  static let vesporPrimary = Color(light: "3525CD", dark: "CF6D4C")
  static let vesporSecondary = Color(light: "9D4300", dark: "C57025")
  static let vesporTertiary = Color(light: "005338", dark: "3B9C7D")
  static let vesporDestructive = Color(light: "DC2626", dark: "E05252")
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
