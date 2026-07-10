import SwiftUI

// MARK: - Async load state

enum LoadState<Value> {
  case loading
  case loaded(Value)
  case failed(String)
}

// MARK: - Progress ring (attendance %, mastery)

struct ProgressRing: View {
  var progress: Double // 0...1
  var tint: Color
  var lineWidth: CGFloat = 8
  var size: CGFloat = 64
  var label: String?

  var body: some View {
    ZStack {
      Circle()
        .stroke(Color.vesporBorder, lineWidth: lineWidth)
      Circle()
        .trim(from: 0, to: max(0, min(1, progress)))
        .stroke(tint, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
        .rotationEffect(.degrees(-90))
      if let label {
        Text(label)
          .font(.display(size * 0.26, .heavy))
          .foregroundStyle(Color.vesporForeground)
      }
    }
    .frame(width: size, height: size)
    .animation(.easeOut(duration: 0.4), value: progress)
  }
}

// MARK: - Stat card

struct StatCard: View {
  var value: String
  var label: String
  var systemImage: String
  var tint: Color = .vesporPrimary

  var body: some View {
    VesporCard {
      VStack(alignment: .leading, spacing: 6) {
        Image(systemName: systemImage)
          .font(.system(size: 18, weight: .semibold))
          .foregroundStyle(tint)
        Text(value)
          .font(.vesporStat(28))
          .foregroundStyle(Color.vesporForeground)
        Text(label)
          .font(.vesporCaption)
          .foregroundStyle(Color.vesporMutedForeground)
      }
    }
  }
}

// MARK: - Section header

struct SectionHeader: View {
  var title: String
  var action: (() -> Void)?
  var actionLabel: String?

  var body: some View {
    HStack {
      Text(title)
        .font(.vesporHeadline)
        .foregroundStyle(Color.vesporForeground)
      Spacer()
      if let action, let actionLabel {
        Button(actionLabel, action: action)
          .font(.vesporCaption.weight(.semibold))
          .foregroundStyle(Color.vesporPrimary)
      }
    }
  }
}

// MARK: - Empty / error states

struct EmptyStateView: View {
  var systemImage: String
  var title: String
  var message: String
  var actionLabel: String?
  var action: (() -> Void)?

  var body: some View {
    VStack(spacing: 12) {
      Image(systemName: systemImage)
        .font(.system(size: 40, weight: .light))
        .foregroundStyle(Color.vesporMutedForeground)
      Text(title)
        .font(.vesporHeadline)
        .foregroundStyle(Color.vesporForeground)
      Text(message)
        .font(.vesporBody)
        .foregroundStyle(Color.vesporMutedForeground)
        .multilineTextAlignment(.center)
      if let actionLabel, let action {
        Button(actionLabel, action: action)
          .buttonStyle(.borderedProminent)
          .tint(.vesporPrimary)
          .padding(.top, 4)
      }
    }
    .frame(maxWidth: .infinity)
    .padding(32)
  }
}

struct ErrorStateView: View {
  var message: String
  var retry: (() -> Void)?

  var body: some View {
    VStack(spacing: 12) {
      Image(systemName: "exclamationmark.triangle")
        .font(.system(size: 36, weight: .light))
        .foregroundStyle(Color.vesporDestructive)
      Text("Something went wrong")
        .font(.vesporHeadline)
        .foregroundStyle(Color.vesporForeground)
      Text(message)
        .font(.vesporCaption)
        .foregroundStyle(Color.vesporMutedForeground)
        .multilineTextAlignment(.center)
      if let retry {
        Button("Try again", action: retry)
          .buttonStyle(.bordered)
          .tint(.vesporPrimary)
      }
    }
    .frame(maxWidth: .infinity)
    .padding(32)
  }
}

// MARK: - Chip / pill

struct Chip: View {
  var text: String
  var tint: Color = .vesporPrimary

  var body: some View {
    Text(text)
      .font(.system(size: 12, weight: .semibold))
      .foregroundStyle(tint)
      .padding(.horizontal, 10)
      .padding(.vertical, 5)
      .background(tint.opacity(0.14))
      .clipShape(Capsule())
  }
}

// MARK: - Screen background

struct VesporBackground: ViewModifier {
  func body(content: Content) -> some View {
    content
      .background(Color.vesporBackground.ignoresSafeArea())
  }
}

extension View {
  func vesporBackground() -> some View { modifier(VesporBackground()) }
}
