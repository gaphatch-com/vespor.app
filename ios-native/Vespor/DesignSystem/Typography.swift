import SwiftUI
import UIKit

/// The type scale. Every style is a system Dynamic Type style, as the theme kit
/// asks, so sizes and line heights are Apple's and grow with the person's text
/// size.
enum VesporTextStyle: CaseIterable {
  case display, title, heading, body, callout, caption
  /// Big tabular numerals: attendance percentages, GPA, countdowns.
  case number

  /// The system style behind each one, with the kit's name for it.
  fileprivate var systemStyle: UIFont.TextStyle {
    switch self {
    case .number: return .largeTitle
    case .display: return .title1 // screenTitle
    case .title: return .title3 // cardTitle
    case .heading: return .headline // headline
    case .body, .callout: return .subheadline // body
    case .caption: return .footnote // caption
    }
  }

  fileprivate var weight: UIFont.Weight {
    switch self {
    case .display, .number: return .bold
    case .title, .heading: return .semibold
    case .body, .callout, .caption: return .regular
    }
  }

  fileprivate var tabular: Bool { self == .number }
}

/// Weight overrides for a style. Use these instead of SwiftUI's
/// `.fontWeight()`, which has no effect on fonts built from a UIFont.
enum VesporWeight {
  case medium, bold, heavy

  fileprivate var uiWeight: UIFont.Weight {
    switch self {
    case .medium: return .medium
    case .bold: return .semibold
    case .heavy: return .bold
    }
  }
}

enum VesporTypography {
  /// The font for a style at a given content size category.
  static func uiFont(
    _ style: VesporTextStyle,
    weight: VesporWeight? = nil,
    sizeCategory: UIContentSizeCategory
  ) -> UIFont {
    let traits = UITraitCollection(preferredContentSizeCategory: sizeCategory)
    let size = UIFont.preferredFont(forTextStyle: style.systemStyle, compatibleWith: traits).pointSize
    let uiWeight = weight?.uiWeight ?? style.weight
    return style.tabular
      ? .monospacedDigitSystemFont(ofSize: size, weight: uiWeight)
      : .systemFont(ofSize: size, weight: uiWeight)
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
  /// Apply a text style, optionally at a different weight. Re-renders
  /// when the user changes text size.
  func vesporFont(_ style: VesporTextStyle, weight: VesporWeight? = nil) -> some View {
    modifier(VesporFontModifier(style: style, weight: weight))
  }
}
