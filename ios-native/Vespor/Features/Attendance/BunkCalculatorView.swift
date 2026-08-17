import SwiftUI

/// The bunk calculator — what-if slider over a single subject's attendance.
/// Pure port of the web behavior: `calculateBunk` drives the projection, the
/// tick strip renders one cell per class held, and `marginSentence` states
/// the verdict in words (colour alone is never the signal).
struct BunkCalculatorView: View {
  let row: AttendanceSummaryRow

  @State private var futureBunks = 0

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: 16) {
          // Tick strip — one cell per class held: filled = attended,
          // empty = absent, pending = not yet held. The threshold marker
          // draws the line the strip is being judged against.
          let pendingCount = max(0, requiredAttended - row.attended)
          VStack(alignment: .leading, spacing: 8) {
            Text("Attendance strip")
              .font(.vesporLabelMono())
              .foregroundStyle(Color.vesporMutedForeground)
            GeometryReader { geo in
              let totalCells = max(1, row.total + pendingCount)
              let cellW = (geo.size.width - CGFloat(totalCells - 1) * 4) / CGFloat(totalCells)
              HStack(spacing: 4) {
                ForEach(0..<row.total, id: \.self) { i in
                  let isAttended = i < row.attended
                  RoundedRectangle(cornerRadius: 3, style: .continuous)
                    .fill(isAttended ? Color.vesporTickFilled : Color.vesporTickEmpty)
                    .frame(width: max(4, cellW), height: 22)
                }
                ForEach(0..<pendingCount, id: \.self) { _ in
                  RoundedRectangle(cornerRadius: 3, style: .continuous)
                    .fill(Color.vesporTickPending.opacity(0.5))
                    .frame(width: max(4, cellW), height: 22)
                }
              }
            }
            .frame(height: 22)
          }

          VesporCard {
            VStack(alignment: .leading, spacing: 10) {
              HStack {
                VStack(alignment: .leading, spacing: 2) {
                  Text(row.subjectName)
                    .font(.vesporHeadline)
                    .foregroundStyle(Color.vesporForeground)
                  Text("\(row.attended) attended · \(row.total) held")
                    .font(.vesporLabelMono(10))
                    .foregroundStyle(Color.vesporMutedForeground)
                }
                Spacer()
                Text(row.percentage.map { "\(Int($0.rounded()))%" } ?? "—")
                  .font(.display(26, .heavy))
                  .foregroundStyle(verdictColor)
              }

              Text(row.margin)
                .font(.vesporCaption)
                .foregroundStyle(Color.vesporMutedForeground)

              if let threshold = row.threshold {
                VStack(alignment: .leading, spacing: 6) {
                  Text("WHAT IF I BUNK \(futureBunks) MORE?")
                    .font(.vesporLabelMono())
                    .foregroundStyle(Color.vesporMutedForeground)
                  Slider(
                    value: Binding(
                      get: { Double(futureBunks) },
                      set: { futureBunks = Int($0.rounded()) }
                    ),
                    in: 0...20,
                    step: 1
                  )
                  .tint(.vesporPrimary)
                  Text(projectionSentence(threshold: threshold))
                    .font(.vesporBody)
                    .foregroundStyle(projectionColor(threshold: threshold))
                }
              }
            }
          }

          VesporCard {
            VStack(alignment: .leading, spacing: 6) {
              Text("How counting works")
                .font(.vesporHeadline)
                .foregroundStyle(Color.vesporForeground)
              Text("Present, late and excused count as attended. Absent counts against you. Cancelled classes and unmarked days count toward neither.")
                .font(.vesporCaption)
                .foregroundStyle(Color.vesporMutedForeground)
            }
          }
        }
        .padding(16)
      }
      .vesporBackground()
      .navigationTitle("Bunk calculator")
      .navigationBarTitleDisplayMode(.inline)
    }
  }

  /// How many more classes must be attended to satisfy the requirement from
  /// here (row.mustAttend already carries the server's arithmetic).
  private var requiredAttended: Int {
    guard let threshold = row.threshold else { return row.attended }
    // attended must satisfy (attended + x)/(total + x) >= threshold —
    // reuse the calculator's own arithmetic.
    let s = BunkCalculator.summarize(
      attended: row.attended,
      total: row.total,
      requiredPct: threshold
    )
    return row.attended + (s.mustAttend ?? 0)
  }

  private var verdictColor: Color {
    switch row.state {
    case "critical": return .vesporCritical
    case "caution": return .vesporCaution
    case "safe": return .vesporSafe
    default: return .vesporMutedForeground
    }
  }

  private func projectionSentence(threshold: Double) -> String {
    let result = BunkCalculator.calculateBunk(
      attended: row.attended,
      total: row.total,
      threshold: threshold
    )
    let projected = result.projectedPercentage(futureBunks: futureBunks)
    if projected < threshold {
      return "You'd fall below \(Int(threshold))% — projected \(String(format: "%.1f", projected))%."
    }
    return "Still safe — projected \(String(format: "%.1f", projected))%."
  }

  private func projectionColor(threshold: Double) -> Color {
    let result = BunkCalculator.calculateBunk(
      attended: row.attended,
      total: row.total,
      threshold: threshold
    )
    let projected = result.projectedPercentage(futureBunks: futureBunks)
    if projected < threshold { return .vesporCritical }
    if projected < threshold + 5 { return .vesporCaution }
    return .vesporSafe
  }
}
