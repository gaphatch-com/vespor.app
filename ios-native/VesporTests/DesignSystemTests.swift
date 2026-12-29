import SwiftUI
import UIKit
import XCTest
@testable import Vespor

final class DesignSystemTests: XCTestCase {
  private func rgb(_ color: Color, _ style: UIUserInterfaceStyle) -> [Int] {
    let resolved = UIColor(color).resolvedColor(
      with: UITraitCollection(userInterfaceStyle: style)
    )
    var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
    resolved.getRed(&r, green: &g, blue: &b, alpha: &a)
    return [r, g, b].map { Int(($0 * 255).rounded()) }
  }

  func testColorResolvesPerInterfaceStyle() {
    let c = Color(light: 0x2FBF87, dark: 0x4FD9A3)
    XCTAssertEqual(rgb(c, .light), [0x2F, 0xBF, 0x87])
    XCTAssertEqual(rgb(c, .dark), [0x4F, 0xD9, 0xA3])
  }

  func testGeneratedTokensMatchTheThemeKit() {
    XCTAssertEqual(rgb(VesporColor.accent, .light), [0x8A, 0x64, 0x20])
    XCTAssertEqual(rgb(VesporColor.accent, .dark), [0xD4, 0xAF, 0x6A])
    XCTAssertEqual(rgb(VesporColor.bg, .dark), [0x00, 0x00, 0x00])
    XCTAssertEqual(rgb(VesporColor.surface, .dark), [0x0F, 0x0F, 0x10])
    XCTAssertEqual(rgb(VesporColor.raised, .light), [0xE9, 0xE9, 0xED])
    XCTAssertEqual(VesporRadius.control, 22)
    XCTAssertEqual(VesporRadius.card, 28)
  }

  func testAttendanceStatesNeverUseTheAccent() {
    for style in [UIUserInterfaceStyle.light, .dark] {
      let states: [Attendance.State] = [.safe, .caution, .critical, .neutral]
      let colors = states.map { rgb($0.color, style) }
      XCTAssertEqual(Set(colors).count, states.count)
      XCTAssertFalse(colors.contains(rgb(VesporColor.accent, style)))
    }
  }

  func testExplicitWeightOverridesTheStyleWeight() {
    // SwiftUI's .fontWeight() is ignored for fonts built from a UIFont, so
    // bold body text must come from the weight parameter.
    let text = "Data Structures"
    func width(_ weight: VesporWeight?) -> CGFloat {
      let font = VesporTypography.uiFont(.body, weight: weight, sizeCategory: .large)
      return (text as NSString).size(withAttributes: [.font: font]).width
    }
    XCTAssertGreaterThan(width(.bold), width(nil))
    XCTAssertGreaterThan(width(.heavy), width(.bold))
  }

  func testDynamicTypeScalesUp() {
    let normal = VesporTypography.uiFont(.body, sizeCategory: .large)
    let huge = VesporTypography.uiFont(
      .body,
      sizeCategory: .accessibilityExtraExtraExtraLarge
    )
    XCTAssertEqual(normal.pointSize, 15, accuracy: 0.5)
    XCTAssertGreaterThan(huge.pointSize, normal.pointSize * 2)
  }

  func testEveryStyleUsesItsSystemTextStyle() {
    let expected: [VesporTextStyle: UIFont.TextStyle] = [
      .display: .title1, .title: .title3, .heading: .headline, .body: .subheadline,
      .callout: .subheadline, .caption: .footnote, .number: .largeTitle,
    ]
    let large = UITraitCollection(preferredContentSizeCategory: .large)
    for style in VesporTextStyle.allCases {
      XCTAssertEqual(
        VesporTypography.uiFont(style, sizeCategory: .large).pointSize,
        UIFont.preferredFont(forTextStyle: expected[style]!, compatibleWith: large).pointSize,
        accuracy: 0.5,
        "\(style)"
      )
    }
  }
}
