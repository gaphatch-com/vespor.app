#if DEBUG
import SwiftUI

/// Every component in one scroll, for checking light, dark and large text
/// quickly. Reached from Me › Developer in Debug builds only.
struct ComponentGallery: View {
  @State private var done = false

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: VesporSpace.xxl) {
        group("Type") {
          Text("Display").vesporFont(.display)
          Text("Title").vesporFont(.title)
          Text("Heading").vesporFont(.heading)
          Text("Body — the quick brown fox").vesporFont(.body)
          Text("Callout").vesporFont(.callout)
          Text("Caption").vesporFont(.caption)
          Text("82.50%").vesporFont(.number)
        }
        group("Buttons") {
          PillButton(title: "Add a subject", systemImage: "plus") {}
          PillButton(title: "Not now", style: .secondary) {}
          PillButton(title: "Learn more", style: .ghost) {}
          PillButton(title: "Saving", isLoading: true) {}
        }
        group("Attendance bar") {
          AttendanceLine(name: "Data Structures", percentage: 90, required: 75, state: .safe, sentence: "3 classes to spare")
          AttendanceLine(name: "DBMS", percentage: 78, required: 75, state: .caution, sentence: "1 class to spare")
          AttendanceLine(name: "Maths", percentage: 60, required: 75, state: .critical, sentence: "Below requirement")
        }
        group("Attendance") {
          MarginRow(subject: "Data Structures", sentence: "2 classes to spare", state: .safe)
          MarginRow(subject: "DBMS", sentence: "0 classes to spare — next absence drops you below", state: .caution)
          MarginRow(subject: "Operating Systems", sentence: "Below requirement — attend 6 in a row to recover", state: .critical)
          MarginRow(subject: "Workshop", sentence: "No attendance requirement set", state: .neutral)
        }
        group("Rows") {
          ClassRow(startTime: "10:00", endTime: "11:00", subject: "Algorithms", room: "B204", isNext: true)
          ClassRow(startTime: "11:15", endTime: "12:15", subject: "DBMS Lab", room: "Lab 3")
          TaskRow(title: "Lab record", detail: "Due today, 5:00 PM", isDone: done) { done.toggle() }
          TaskRow(title: "Assignment 2", detail: "Was due yesterday", isOverdue: true)
        }
        group("Chips") {
          HStack {
            Chip(text: "Neutral")
            Chip(text: "Selected", tone: .selected)
            Chip(text: "Safe", tone: .safe)
            Chip(text: "Caution", tone: .caution)
            Chip(text: "Critical", tone: .critical)
          }
        }
        group("Banners") {
          Banner(tone: .info, message: "Your timetable synced.")
          Banner(tone: .warning, message: "You're offline. We'll catch up when you're back.")
          Banner(tone: .danger, message: "Couldn't save that.", actionTitle: "Try again") {}
        }
        group("Empty state") {
          Card { EmptyState(title: "Nothing on today", message: "No classes and nothing due.") }
        }
      }
      .padding(VesporSpace.gutter)
    }
    .background(VesporColor.bg)
    .navigationTitle("Components")
  }

  private func group<Content: View>(_ title: String, @ViewBuilder _ content: () -> Content) -> some View {
    VStack(alignment: .leading, spacing: VesporSpace.md) {
      SectionHeader(title: title)
      content()
    }
    .foregroundStyle(VesporColor.ink)
  }
}
#endif
