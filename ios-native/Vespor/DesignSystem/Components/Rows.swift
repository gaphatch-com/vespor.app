import SwiftUI

/// One class in a timetable list. The next class is highlighted in butter.
struct ClassRow: View {
  let startTime: String
  let endTime: String
  let subject: String
  var room: String?
  var isNext = false

  @Environment(\.dynamicTypeSize) private var dynamicTypeSize

  var body: some View {
    // At accessibility text sizes the side-by-side layout squeezes the time
    // and subject into broken words, so the row stacks vertically instead.
    let layout = dynamicTypeSize.isAccessibilitySize
      ? AnyLayout(VStackLayout(alignment: .leading, spacing: VesporSpace.sm))
      : AnyLayout(HStackLayout(spacing: VesporSpace.lg))
    layout {
      HStack(alignment: .firstTextBaseline, spacing: VesporSpace.sm) {
        if dynamicTypeSize.isAccessibilitySize {
          Text("\(startTime)–\(endTime)").vesporFont(.body, weight: .heavy).monospacedDigit()
        } else {
          VStack(alignment: .leading, spacing: 2) {
            Text(startTime).vesporFont(.body, weight: .heavy).monospacedDigit()
            Text(endTime).vesporFont(.caption).monospacedDigit().opacity(0.8)
          }
          .frame(minWidth: 52, alignment: .leading)
        }
      }
      VStack(alignment: .leading, spacing: 2) {
        Text(subject).vesporFont(.body, weight: .bold)
        if let room { Text(room).vesporFont(.callout).opacity(0.8) }
      }
      if !dynamicTypeSize.isAccessibilitySize { Spacer(minLength: 0) }
      if isNext {
        Text("Next").vesporFont(.caption, weight: .bold)
          .padding(.horizontal, VesporSpace.sm).padding(.vertical, 2)
          .overlay(Capsule().strokeBorder(VesporColor.onButter, lineWidth: 1))
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .foregroundStyle(isNext ? VesporColor.onButter : VesporColor.ink)
    .padding(VesporSpace.lg)
    .background(
      isNext ? VesporColor.butter : VesporColor.surface,
      in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous)
    )
    .overlay(
      RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous)
        .strokeBorder(isNext ? .clear : VesporColor.line, lineWidth: 1)
    )
    .accessibilityElement(children: .combine)
    .accessibilityLabel(
      "\(isNext ? "Next class. " : "")\(subject), \(startTime) to \(endTime)\(room.map { ", \($0)" } ?? "")"
    )
  }
}

/// A task with an optional completion checkbox.
struct TaskRow: View {
  let title: String
  var detail: String?
  var isOverdue = false
  var isDone = false
  var onToggle: (() -> Void)?

  @Environment(\.dynamicTypeSize) private var dynamicTypeSize

  var body: some View {
    HStack(spacing: VesporSpace.md) {
      if let onToggle {
        Button(action: onToggle) {
          Image(systemName: isDone ? "checkmark.circle.fill" : "circle")
            .font(.title2)
            .foregroundStyle(isDone ? VesporColor.mintDeep : VesporColor.inkMuted)
            .frame(width: 44, height: 44)
        }
        .buttonStyle(PressScale())
        .accessibilityLabel(isDone ? "Mark not done" : "Mark done")
      } else {
        Image(systemName: "circle.dotted")
          .font(.title3)
          .foregroundStyle(VesporColor.inkMuted)
          .frame(width: 32)
          .accessibilityHidden(true)
      }
      VStack(alignment: .leading, spacing: 2) {
        Text(title)
          .vesporFont(.body, weight: .bold)
          .strikethrough(isDone)
          .foregroundStyle(isDone ? VesporColor.inkMuted : VesporColor.ink)
        if let detail {
          Text(detail)
            .vesporFont(.callout)
            .foregroundStyle(isOverdue ? VesporColor.coral : VesporColor.inkMuted)
        }
      }
      Spacer(minLength: 0)
      // The overdue detail line already says so in words; the chip is extra
      // and is dropped when there is no room for it at large text sizes.
      if isOverdue && !dynamicTypeSize.isAccessibilitySize {
        Chip(text: "Overdue", systemImage: "clock.badge.exclamationmark", tone: .coral)
      }
    }
    .frame(minHeight: 44)
    .accessibilityElement(children: .combine)
  }
}
