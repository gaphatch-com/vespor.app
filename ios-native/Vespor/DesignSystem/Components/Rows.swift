import SwiftUI

/// A task with an optional completion checkbox.
struct TaskRow: View {
  let title: String
  var detail: String?
  var isOverdue = false
  var isDone = false
  var onToggle: (() -> Void)?

  var body: some View {
    HStack(spacing: VesporSpace.md) {
      if let onToggle {
        Button(action: onToggle) {
          Image(systemName: isDone ? "checkmark.circle.fill" : "circle")
            .font(.title2)
            .foregroundStyle(isDone ? VesporColor.ink : VesporColor.controlBorder)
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
            .foregroundStyle(isOverdue ? VesporColor.critical : VesporColor.inkMuted)
        }
      }
      Spacer(minLength: 0)
    }
    .frame(minHeight: 44)
    .accessibilityElement(children: .combine)
  }
}
