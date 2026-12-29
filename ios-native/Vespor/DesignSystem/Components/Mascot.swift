import SwiftUI

/// "Vesper", the placeholder mascot: a soft round sprout-moth in quiet
/// grey with gold leaves. Used only in onboarding, empty states and milestone moments —
/// never on dense data screens (Phase 1 spec §5). Final art comes later.
struct Mascot: View {
  enum Pose { case waving, thinking, celebrating }
  var pose: Pose = .waving
  var size: CGFloat = 120

  var body: some View {
    ZStack {
      // Antennae / sprout leaves.
      HStack(spacing: size * 0.22) {
        leaf.rotationEffect(.degrees(-24))
        leaf.rotationEffect(.degrees(24)).scaleEffect(x: -1)
      }
      .offset(y: -size * 0.42)

      // Body.
      Ellipse()
        .fill(VesporColor.line)
        .frame(width: size * 0.82, height: size * 0.74)
        .offset(y: size * 0.04)

      // Face.
      VStack(spacing: size * 0.05) {
        HStack(spacing: size * 0.18) {
          eye
          eye
        }
        .offset(y: pose == .thinking ? -size * 0.03 : 0)
        mouth
      }
      .offset(y: -size * 0.01)

      // Cheeks.
      HStack(spacing: size * 0.4) {
        Circle().fill(VesporColor.accent).frame(width: size * 0.1)
        Circle().fill(VesporColor.accent).frame(width: size * 0.1)
      }
      .offset(y: size * 0.12)

      extras
    }
    .frame(width: size, height: size)
    .accessibilityHidden(true)
  }

  private var leaf: some View {
    Capsule()
      .fill(VesporColor.accent)
      .frame(width: size * 0.12, height: size * 0.26)
  }

  private var eye: some View {
    Circle().fill(VesporColor.ink).frame(width: size * 0.09)
  }

  @ViewBuilder private var mouth: some View {
    switch pose {
    case .thinking:
      Capsule().fill(VesporColor.ink).frame(width: size * 0.1, height: size * 0.025)
    case .waving, .celebrating:
      Circle()
        .trim(from: 0.05, to: 0.45)
        .stroke(VesporColor.ink, style: StrokeStyle(lineWidth: size * 0.025, lineCap: .round))
        .frame(width: size * 0.2)
        .offset(y: -size * 0.06)
    }
  }

  @ViewBuilder private var extras: some View {
    switch pose {
    case .waving:
      Capsule()
        .fill(VesporColor.line)
        .frame(width: size * 0.1, height: size * 0.28)
        .rotationEffect(.degrees(35))
        .offset(x: size * 0.44, y: -size * 0.04)
    case .thinking:
      HStack(spacing: size * 0.04) {
        ForEach(0..<3, id: \.self) { _ in
          Circle().fill(VesporColor.inkMuted).frame(width: size * 0.05)
        }
      }
      .offset(x: size * 0.42, y: -size * 0.36)
    case .celebrating:
      ForEach(0..<3, id: \.self) { i in
        Image(systemName: "sparkle")
          .font(.system(size: size * 0.14))
          .foregroundStyle(VesporColor.accent)
          .offset(
            x: [-0.46, 0.46, 0.38][i] * size,
            y: [-0.3, -0.34, 0.2][i] * size
          )
      }
    }
  }
}

/// An empty state is an invitation, not an apology (Phase 1 voice rules).
struct EmptyState: View {
  var pose: Mascot.Pose = .waving
  let title: String
  let message: String
  var actionTitle: String?
  var action: (() -> Void)?

  var body: some View {
    VStack(spacing: VesporSpace.lg) {
      Mascot(pose: pose, size: 112)
      VStack(spacing: VesporSpace.sm) {
        Text(title)
          .vesporFont(.title)
          .foregroundStyle(VesporColor.ink)
          .multilineTextAlignment(.center)
        Text(message)
          .vesporFont(.body)
          .foregroundStyle(VesporColor.inkMuted)
          .multilineTextAlignment(.center)
      }
      if let actionTitle, let action {
        PillButton(title: actionTitle, action: action)
      }
    }
    .padding(VesporSpace.xxl)
    .frame(maxWidth: .infinity)
    .accessibilityElement(children: .contain)
  }
}

#Preview {
  HStack {
    Mascot(pose: .waving)
    Mascot(pose: .thinking)
    Mascot(pose: .celebrating)
  }
  .padding()
  .background(VesporColor.bg)
}
