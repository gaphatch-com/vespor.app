import SwiftUI

/// Mint motion (Phase 1 spec §4): quick taps, a little overshoot on fills and
/// check-offs, and nothing decorative when the user asks for reduced motion.
enum VesporMotion {
  static let tap = Animation.easeOut(duration: 0.18)
  static let fill = Animation.spring(response: 0.32, dampingFraction: 0.72)

  /// The animation to use, or none under Reduce Motion.
  static func decorative(_ animation: Animation, reduceMotion: Bool) -> Animation? {
    reduceMotion ? nil : animation
  }
}
