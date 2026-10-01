import SwiftUI
import UIKit

/// The Mint type scale (Phase 1 spec §3). One family, Nunito, used as a
/// variable font: weight comes from the `wght` axis, size scales with Dynamic
/// Type through UIFontMetrics.
enum VesporTextStyle: CaseIterable {
  case display, title, heading, body, callout, caption
  /// Big tabular numerals: attendance percentages, GPA, countdowns.
  case number

  fileprivate var size: CGFloat {
    switch self {
    case .display, .number: return 34
    case .title: return 26
    case .heading: return 20
    case .body: return 16
    case .callout: return 14
    case .caption: return 12
    }
  }

  /// Nunito weight axis value (500 body, 700 headings/labels, 800 display).
  fileprivate var weight: CGFloat {
    switch self {
    case .display, .number: return 800
    case .title, .heading: return 700
    case .body, .callout, .caption: return 500
    }
  }

  /// Which system text style this scales like under Dynamic Type.
  fileprivate var metricsStyle: UIFont.TextStyle {
    switch self {
    case .display, .number: return .largeTitle
    case .title: return .title1
    case .heading: return .title3
    case .body: return .body
    case .callout: return .callout
    case .caption: return .caption1
    }
  }

  fileprivate var tabular: Bool { self == .number }
}

/// Weight overrides for a style (Nunito wght axis). Use these instead of
/// SwiftUI's `.fontWeight()`, which has no effect on fonts built from a UIFont.
enum VesporWeight: CGFloat {
  case medium = 500
  case bold = 700
  case heavy = 800
}

enum VesporTypography {
  /// 'wght' as a four-char code.
  private static let weightAxis = 0x7767_6874

  /// The font for a style at a given content size category. Falls back to the
  /// system rounded design if Nunito failed to register, so text never
  /// disappears.
  static func uiFont(
    _ style: VesporTextStyle,
    weight: VesporWeight? = nil,
    sizeCategory: UIContentSizeCategory
  ) -> UIFont {
    let w = weight?.rawValue ?? style.weight
    let base = nunito(size: style.size, weight: w, tabular: style.tabular)
      ?? roundedSystem(size: style.size, weight: w)
    let traits = UITraitCollection(preferredContentSizeCategory: sizeCategory)
    return UIFontMetrics(forTextStyle: style.metricsStyle)
      .scaledFont(for: base, compatibleWith: traits)
  }

  private static func nunito(size: CGFloat, weight: CGFloat, tabular: Bool) -> UIFont? {
    var attributes: [UIFontDescriptor.AttributeName: Any] = [
      .family: "Nunito",
      UIFontDescriptor.AttributeName(rawValue: kCTFontVariationAttribute as String):
        [weightAxis: weight],
    ]
    if tabular {
      attributes[.featureSettings] = [[
        UIFontDescriptor.FeatureKey.type: kNumberSpacingType,
        UIFontDescriptor.FeatureKey.selector: kMonospacedNumbersSelector,
      ]]
    }
    let font = UIFont(descriptor: UIFontDescriptor(fontAttributes: attributes), size: size)
    return font.familyName == "Nunito" ? font : nil
  }

  private static func roundedSystem(size: CGFloat, weight: CGFloat) -> UIFont {
    let uiWeight: UIFont.Weight = weight >= 800 ? .heavy : weight >= 700 ? .bold : .medium
    let system = UIFont.systemFont(ofSize: size, weight: uiWeight)
    guard let rounded = system.fontDescriptor.withDesign(.rounded) else { return system }
    return UIFont(descriptor: rounded, size: size)
  }
}

extension DynamicTypeSize {
  var contentSizeCategory: UIContentSizeCategory {
    switch self {
    case .xSmall: return .extraSmall
    case .small: return .small
    case .medium: return .medium
    case .large: return .large
    case .xLarge: return .extraLarge
    case .xxLarge: return .extraExtraLarge
    case .xxxLarge: return .extraExtraExtraLarge
    case .accessibility1: return .accessibilityMedium
    case .accessibility2: return .accessibilityLarge
    case .accessibility3: return .accessibilityExtraLarge
    case .accessibility4: return .accessibilityExtraExtraLarge
    case .accessibility5: return .accessibilityExtraExtraExtraLarge
    @unknown default: return .large
    }
  }
}

private struct VesporFontModifier: ViewModifier {
  let style: VesporTextStyle
  let weight: VesporWeight?
  @Environment(\.dynamicTypeSize) private var dynamicTypeSize

  func body(content: Content) -> some View {
    content.font(
      Font(VesporTypography.uiFont(style, weight: weight, sizeCategory: dynamicTypeSize.contentSizeCategory))
    )
  }
}

extension View {
  /// Apply a Mint text style, optionally at a different weight. Re-renders
  /// when the user changes text size.
  func vesporFont(_ style: VesporTextStyle, weight: VesporWeight? = nil) -> some View {
    modifier(VesporFontModifier(style: style, weight: weight))
  }
}
