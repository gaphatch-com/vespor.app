#if DEBUG
import SwiftUI

/// Every Mint component in one scroll, for checking light, dark and large text
/// quickly. Reached from Me › Developer in Debug builds only.
struct ComponentGallery: View {
  @State private var done = false

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: VesporSpace.xxl) {
        group("Type") {
          Text("Display 34").vesporFont(.display)
          Text("Title 26").vesporFont(.title)
          Text("Heading 20").vesporFont(.heading)
          Text("Body 16 — the quick brown fox").vesporFont(.body)
          Text("Callout 14").vesporFont(.callout)
          Text("Caption 12").vesporFont(.caption)
          Text("82.50%").vesporFont(.number)
        }
        group("Buttons") {
          PillButton(title: "Add a subject", systemImage: "plus") {}
          PillButton(title: "Not now", style: .outline) {}
          PillButton(title: "Learn more", style: .ghost) {}
          PillButton(title: "Saving", isLoading: true) {}
        }
        group("Rings") {
          HStack(spacing: VesporSpace.lg) {
            RingStat(progress: 0.9, value: "90%", caption: "DSA", state: .safe)
            RingStat(progress: 0.78, value: "78%", caption: "DBMS", state: .caution)
            RingStat(progress: 0.6, value: "60%", caption: "OS", state: .critical)
          }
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
            Chip(text: "Mint", tone: .mint)
            Chip(text: "Butter", tone: .butter)
            Chip(text: "Coral", tone: .coral)
          }
        }
        group("Banners") {
          Banner(tone: .info, message: "Your timetable synced.")
          Banner(tone: .warning, message: "You're offline. We'll catch up when you're back.")
          Banner(tone: .danger, message: "Couldn't save that.", actionTitle: "Try again") {}
        }
        group("Empty state") {
          Card { EmptyState(pose: .celebrating, title: "Nothing on today", message: "No classes and nothing due.") }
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
