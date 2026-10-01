import SwiftUI
import UIKit

extension UIColor {
  /// 0xRRGGBB, fully opaque.
  convenience init(rgb: UInt32) {
    self.init(
      red: CGFloat((rgb >> 16) & 0xFF) / 255,
      green: CGFloat((rgb >> 8) & 0xFF) / 255,
      blue: CGFloat(rgb & 0xFF) / 255,
      alpha: 1
    )
  }
}

extension Color {
  /// A color that follows the system appearance. Every token in
  /// Tokens.generated.swift is built with this, so light and dark are always
  /// designed as a pair rather than inverted.
  init(light: UInt32, dark: UInt32) {
    self.init(
      uiColor: UIColor { traits in
        traits.userInterfaceStyle == .dark
          ? UIColor(rgb: dark)
          : UIColor(rgb: light)
      }
    )
  }
}
