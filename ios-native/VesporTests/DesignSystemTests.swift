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

  func testGeneratedTokensMatchSpec() {
    XCTAssertEqual(rgb(VesporColor.mint, .light), [0x36, 0xBF, 0x8A])
    XCTAssertEqual(rgb(VesporColor.onMint, .dark), [0x11, 0x14, 0x12])
    XCTAssertEqual(VesporRadius.card, 22)
  }

  func testNunitoIsRegistered() {
    let font = VesporTypography.uiFont(.body, sizeCategory: .large)
    XCTAssertEqual(font.familyName, "Nunito")
  }

  func testWeightsActuallyDiffer() {
    // A variable font silently ignoring the weight axis would render every
    // style identically; a heavier weight is measurably wider.
    let text = "Attendance 82%"
    func width(_ style: VesporTextStyle) -> CGFloat {
      let font = VesporTypography.uiFont(style, sizeCategory: .large)
      let sized = font.withSize(20)
      return (text as NSString).size(withAttributes: [.font: sized]).width
    }
    XCTAssertGreaterThan(width(.display), width(.body))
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
    XCTAssertEqual(normal.pointSize, 16, accuracy: 0.5)
    XCTAssertGreaterThan(huge.pointSize, normal.pointSize * 2)
  }

  func testEveryStyleHasASpecSize() {
    let expected: [VesporTextStyle: CGFloat] = [
      .display: 34, .title: 26, .heading: 20, .body: 16, .callout: 14,
      .caption: 12, .number: 34,
    ]
    for (style, size) in expected {
      XCTAssertEqual(
        VesporTypography.uiFont(style, sizeCategory: .large).pointSize,
        size,
        accuracy: 0.5,
        "\(style)"
      )
    }
  }
}
