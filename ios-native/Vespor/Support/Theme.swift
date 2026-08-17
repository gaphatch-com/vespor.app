import SwiftUI
import UIKit

// MARK: - Color helpers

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

  /// HSL (hue 0-360, saturation %, lightness %) — the web tokens are authored
  /// in hsl(), so converting here (rather than hand-computing hex) keeps the
  /// native palette exact with `frontend/src/app/globals.css`.
  init(hue: Double, saturation: Double, lightness: Double, opacity: Double = 1) {
    let s = saturation / 100
    let l = lightness / 100
    let c = (1 - abs(2 * l - 1)) * s
    let hp = hue / 60
    let x = c * (1 - abs(hp.truncatingRemainder(dividingBy: 2) - 1))
    let (r1, g1, b1): (Double, Double, Double)
    switch hp {
    case ..<1: (r1, g1, b1) = (c, x, 0)
    case ..<2: (r1, g1, b1) = (x, c, 0)
    case ..<3: (r1, g1, b1) = (0, c, x)
    case ..<4: (r1, g1, b1) = (0, x, c)
    case ..<5: (r1, g1, b1) = (x, 0, c)
    default: (r1, g1, b1) = (c, 0, x)
    }
    let m = l - c / 2
    self.init(.sRGB, red: r1 + m, green: g1 + m, blue: b1 + m, opacity: opacity)
  }

  /// A color that resolves differently in light vs dark mode.
  init(light: Color, dark: Color) {
    self.init(uiColor: UIColor { traits in
      traits.userInterfaceStyle == .dark ? UIColor(dark) : UIColor(light)
    })
  }
}

// MARK: - Design tokens — "Ember" v2 (mirrors `frontend/src/app/globals.css`)
// Warm near-black dark canvas, burnt-orange primary, warm paper light mode.
// Both modes, exactly as the web's `:root` and `.dark` blocks define them.
// Contrast: dark primary #E87A45 takes near-black ink (~6.6:1, never white —
// 2.88:1 fails AA, DEC-027); light primary is deliberately darker (45% L)
// because the v2 value fails on the cream canvas.

extension Color {
  // Base
  static let vesporBackground = Color(light: .init(hue: 30, saturation: 25, lightness: 98), dark: .init(hue: 20, saturation: 10, lightness: 6))
  static let vesporForeground = Color(light: .init(hue: 20, saturation: 15, lightness: 10), dark: .init(hue: 40, saturation: 12, lightness: 94))
  static let vesporSurface = Color(light: .init(hue: 30, saturation: 22, lightness: 96), dark: .init(hue: 21, saturation: 9, lightness: 7))
  static let vesporCard = Color(light: .init(hue: 0, saturation: 0, lightness: 100), dark: .init(hue: 22, saturation: 9, lightness: 10))
  static let vesporCardForeground = Color(light: .init(hue: 20, saturation: 15, lightness: 10), dark: .init(hue: 40, saturation: 12, lightness: 94))
  static let vesporPopover = Color(light: .init(hue: 0, saturation: 0, lightness: 100), dark: .init(hue: 22, saturation: 9, lightness: 10))

  // Brand
  static let vesporPrimary = Color(light: .init(hue: 20, saturation: 72, lightness: 45), dark: .init(hue: 20, saturation: 78, lightness: 59))
  static let vesporPrimaryForeground = Color(light: .init(hue: 0, saturation: 0, lightness: 100), dark: .init(hue: 30, saturation: 40, lightness: 8))
  static let vesporSecondary = Color(light: .init(hue: 28, saturation: 25, lightness: 93), dark: .init(hue: 24, saturation: 8, lightness: 16))
  static let vesporSecondaryForeground = Color(light: .init(hue: 20, saturation: 15, lightness: 14), dark: .init(hue: 38, saturation: 12, lightness: 90))
  static let vesporTertiary = Color(light: .init(hue: 161, saturation: 45, lightness: 34), dark: .init(hue: 161, saturation: 45, lightness: 42))
  static let vesporWarning = Color(light: .init(hue: 28, saturation: 68, lightness: 42), dark: .init(hue: 28, saturation: 68, lightness: 50))
  static let vesporWarningForeground = Color(light: .init(hue: 0, saturation: 0, lightness: 100), dark: .init(hue: 26, saturation: 60, lightness: 8))

  // Neutral
  static let vesporMuted = Color(light: .init(hue: 28, saturation: 20, lightness: 94), dark: .init(hue: 23, saturation: 8, lightness: 13))
  static let vesporMutedForeground = Color(light: .init(hue: 24, saturation: 8, lightness: 42), dark: .init(hue: 38, saturation: 8, lightness: 64))
  static let vesporAccent = Color(light: .init(hue: 28, saturation: 22, lightness: 92), dark: .init(hue: 24, saturation: 8, lightness: 15))
  static let vesporAccentForeground = Color(light: .init(hue: 20, saturation: 15, lightness: 10), dark: .init(hue: 40, saturation: 12, lightness: 94))
  static let vesporDestructive = Color(light: .init(hue: 0, saturation: 72, lightness: 47), dark: .init(hue: 0, saturation: 68, lightness: 56))
  static let vesporBorder = Color(light: .init(hue: 28, saturation: 18, lightness: 88), dark: .init(hue: 26, saturation: 9, lightness: 17))
  static let vesporInput = Color(light: .init(hue: 28, saturation: 18, lightness: 85), dark: .init(hue: 26, saturation: 9, lightness: 20))
  static let vesporRing = Color(light: .init(hue: 20, saturation: 72, lightness: 45), dark: .init(hue: 20, saturation: 78, lightness: 59))
  static let vesporScrim = Color(light: .init(hue: 24, saturation: 14, lightness: 8), dark: .init(hue: 20, saturation: 12, lightness: 3))

  // Academic status — separate from UI-intent tokens on purpose: "attendance is
  // critical" is a fact about the term, not a destructive button. Never the
  // only signal — marginSentence() states it in words.
  static let vesporSafe = Color(light: .init(hue: 161, saturation: 45, lightness: 34), dark: .init(hue: 161, saturation: 45, lightness: 42))
  static let vesporCaution = Color(light: .init(hue: 28, saturation: 68, lightness: 42), dark: .init(hue: 28, saturation: 68, lightness: 50))
  static let vesporCritical = Color(light: .init(hue: 0, saturation: 72, lightness: 47), dark: .init(hue: 0, saturation: 68, lightness: 56))

  // Tick strip — one cell per class held.
  static let vesporTickFilled = Color(light: .init(hue: 161, saturation: 45, lightness: 34), dark: .init(hue: 161, saturation: 45, lightness: 42))
  static let vesporTickEmpty = Color(light: .init(hue: 28, saturation: 18, lightness: 85), dark: .init(hue: 26, saturation: 9, lightness: 20))
  static let vesporTickPending = Color(light: .init(hue: 24, saturation: 8, lightness: 62), dark: .init(hue: 38, saturation: 8, lightness: 46))
  static let vesporTickThreshold = Color(light: .init(hue: 20, saturation: 15, lightness: 10), dark: .init(hue: 40, saturation: 12, lightness: 94))

  // Subject palette — stored Subject.color value is the KEY "subject-1"…
  // "subject-6". Light + dark pairs per the web tokens.
  static func subjectColor(_ key: String) -> Color {
    switch key {
    case "subject-1": return Color(light: .init(hue: 18, saturation: 73, lightness: 45), dark: .init(hue: 18, saturation: 78, lightness: 60))
    case "subject-2": return Color(light: .init(hue: 31, saturation: 72, lightness: 50), dark: .init(hue: 31, saturation: 75, lightness: 60))
    case "subject-3": return Color(light: .init(hue: 152, saturation: 39, lightness: 40), dark: .init(hue: 152, saturation: 40, lightness: 52))
    case "subject-4": return Color(light: .init(hue: 258, saturation: 47, lightness: 56), dark: .init(hue: 258, saturation: 52, lightness: 68))
    case "subject-5": return Color(light: .init(hue: 340, saturation: 56, lightness: 51), dark: .init(hue: 340, saturation: 60, lightness: 64))
    case "subject-6": return Color(light: .init(hue: 213, saturation: 53, lightness: 50), dark: .init(hue: 213, saturation: 60, lightness: 62))
    default: return Color(light: .init(hue: 18, saturation: 73, lightness: 45), dark: .init(hue: 18, saturation: 78, lightness: 60))
    }
  }

  /// v2 gold accent (`.v2-landing` secondary accent, 49 78% 59%).
  static let vesporGold = Color(hex: "E8C945")
}

// MARK: - Typography
// Bricolage Grotesque (display/headings/numbers), Hanken Grotesk (body),
// Instrument Serif (one italic accent word per heading), JetBrains Mono
// (labels). Fonts are bundled TTFs (see Info.plist UIAppFonts); the system
// fallbacks keep the app legible if a font fails to load.

extension Font {
  static let displayFamily = "BricolageGrotesque"
  static let bodyFamily = "HankenGrotesk"
  static let serifFamily = "InstrumentSerif"
  static let monoFamily = "JetBrainsMono"

  static func display(_ size: CGFloat, _ weight: Font.Weight = .bold) -> Font {
    if let custom = customFont(displayFamily, size: size, weight: weight) { return custom }
    return .system(size: size, weight: weight, design: .rounded)
  }

  static func body(_ size: CGFloat, _ weight: Font.Weight = .regular) -> Font {
    if let custom = customFont(bodyFamily, size: size, weight: weight) { return custom }
    return .system(size: size, weight: weight)
  }

  static func serifAccent(_ size: CGFloat) -> Font {
    if let custom = customFont(serifFamily, size: size, weight: .regular, italic: true) { return custom }
    return .system(size: size, weight: .regular, design: .serif).italic()
  }

  static func mono(_ size: CGFloat, _ weight: Font.Weight = .regular) -> Font {
    if let custom = customFont(monoFamily, size: size, weight: weight) { return custom }
    return .system(size: size, weight: weight, design: .monospaced)
  }

  /// Resolves a bundled family to a registered font, or nil if not present.
  private static func customFont(
    _ family: String,
    size: CGFloat,
    weight: Font.Weight,
    italic: Bool = false
  ) -> Font? {
    let traits: UIFontDescriptor.SymbolicTraits = italic ? .traitItalic : []
    let descriptor = UIFontDescriptor(fontAttributes: [
      .family: family,
      .traits: [UIFontDescriptor.TraitKey.weight: weight.uiWeight] as [UIFontDescriptor.TraitKey: Any],
    ]).withSymbolicTraits(traits) ?? UIFontDescriptor(fontAttributes: [.family: family])
    let ui = UIFont(descriptor: descriptor, size: size)
    guard ui.familyName == family else { return nil }
    return Font(ui)
  }

  static let vesporLargeTitle = display(30, .heavy)
  static let vesporTitle = display(22, .bold)
  static let vesporHeadline = display(17, .semibold)
  static let vesporBody = body(16)
  static let vesporCaption = body(13)
  static func vesporStat(_ size: CGFloat = 34) -> Font { display(size, .heavy) }
  static func vesporLabelMono(_ size: CGFloat = 11) -> Font { mono(size, .medium) }
}

private extension Font.Weight {
  var uiWeight: UIFont.Weight {
    switch self {
    case .ultraLight: return .ultraLight
    case .thin: return .thin
    case .light: return .light
    case .regular: return .regular
    case .medium: return .medium
    case .semibold: return .semibold
    case .bold: return .bold
    case .heavy: return .heavy
    case .black: return .black
    default: return .regular
    }
  }
}

// MARK: - Spacing / radius

enum Metric {
  static let radius: CGFloat = 12   // --radius 0.75rem
  static let radiusSmall: CGFloat = 8
  static let cardPadding: CGFloat = 16
  static let gap: CGFloat = 12
}

// MARK: - Shared surfaces

/// The one card treatment (web `.panel`): raised surface + hairline border.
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

/// Full-screen warm canvas (respects safe area).
struct VesporBackground: ViewModifier {
  func body(content: Content) -> some View {
    content
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .background(Color.vesporBackground)
  }
}

extension View {
  func vesporBackground() -> some View { modifier(VesporBackground()) }
}

/// One emphasis word per heading — Instrument Serif italic in the primary.
struct SerifAccent: View {
  let text: String

  var body: some View {
    Text(text)
      .font(.serifAccent(20))
      .foregroundStyle(Color.vesporPrimary)
  }
}
