#if DEBUG
import SwiftUI
import WidgetKit

/// Debug only: every Vespor widget rendered with the real widget views and
/// today's real data, at iPhone 17 Pro Max widget sizes. Used for website and
/// store screenshots. Launch with `-VesporWidgetGallery`.
struct WidgetGalleryView: View {
  let entry = DayProvider.currentEntry()

  // iPhone 17 Pro Max widget sizes, in points.
  private let small = CGSize(width: 170, height: 170)
  private let medium = CGSize(width: 364, height: 170)
  private let large = CGSize(width: 364, height: 382)

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 18) {
        section("Next class")
        HStack(spacing: 18) {
          tile(small) { NextClassView(entry: entry, familyOverride: .systemSmall) }
          tile(small) { AttendanceView(entry: entry, familyOverride: .systemSmall) }
        }
        tile(medium) { NextClassView(entry: entry, familyOverride: .systemMedium) }
        section("Attendance and deadlines")
        tile(medium) { AttendanceView(entry: entry, familyOverride: .systemMedium) }
        tile(small) { DueSoonView(entry: entry, familyOverride: .systemSmall) }
        tile(medium) { DueSoonView(entry: entry, familyOverride: .systemMedium) }
        section("My day")
        tile(large) { DayView(entry: entry, staticRender: true) }
        section("Lock screen")
        lockScreen
      }
      .padding(20)
    }
    .task { exportImages() }
    .background(
      VesporColor.bg.ignoresSafeArea()
    )
  }

  /// Writes every widget as a transparent 3× PNG to Documents/widgets, for
  /// the website (`xcrun simctl get_app_container … data`).
  @MainActor private func exportImages() {
    let folder = URL.documentsDirectory.appending(path: "widgets")
    try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    func save<V: View>(_ name: String, _ view: V) {
      let renderer = ImageRenderer(content: view)
      renderer.scale = 3
      renderer.isOpaque = false
      if let data = renderer.uiImage?.pngData() {
        try? data.write(to: folder.appending(path: "\(name).png"))
      }
    }
    save("next-small", tile(small) { NextClassView(entry: entry, familyOverride: .systemSmall) })
    save("next-medium", tile(medium) { NextClassView(entry: entry, familyOverride: .systemMedium) })
    save("attendance-small", tile(small) { AttendanceView(entry: entry, familyOverride: .systemSmall) })
    save("attendance-medium", tile(medium) { AttendanceView(entry: entry, familyOverride: .systemMedium) })
    save("due-small", tile(small) { DueSoonView(entry: entry, familyOverride: .systemSmall) })
    save("due-medium", tile(medium) { DueSoonView(entry: entry, familyOverride: .systemMedium) })
    save("day-large", tile(large) { DayView(entry: entry, staticRender: true) })
    save("lock-widgets", lockScreen.frame(width: 364))
  }

  private func section(_ title: String) -> some View {
    Text(title).font(.system(size: 13, weight: .heavy)).foregroundStyle(.secondary).textCase(.uppercase)
  }

  private func tile<V: View>(_ size: CGSize, @ViewBuilder content: () -> V) -> some View {
    content()
      .padding(16)
      .frame(width: size.width, height: size.height)
      .background(CardBackground())
      .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
  }

  /// Lock-screen widgets drawn the way iOS tints them: white on the wallpaper.
  private var lockScreen: some View {
    VStack(spacing: 14) {
      HStack(spacing: 14) {
        NextClassView(entry: entry, familyOverride: .accessoryCircular)
          .frame(width: 72, height: 72)
        NextClassView(entry: entry, familyOverride: .accessoryRectangular)
          .frame(width: 172, height: 72, alignment: .leading)
      }
      NextClassView(entry: entry, familyOverride: .accessoryInline)
        .font(.system(size: 15, weight: .semibold))
    }
    .foregroundStyle(.white)
    .tint(.white)
    .padding(20)
    .frame(maxWidth: .infinity)
    .background(
      Color(white: 0.2),
      in: RoundedRectangle(cornerRadius: 28, style: .continuous)
    )
  }
}
#endif
