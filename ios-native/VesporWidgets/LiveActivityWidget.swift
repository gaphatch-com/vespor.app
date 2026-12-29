import ActivityKit
import SwiftUI
import WidgetKit

@main
struct VesporWidgetsBundle: WidgetBundle {
  var body: some Widget {
    NextClassWidget()
    AttendanceWidget()
    DueSoonWidget()
    DayWidget()
    ClassLiveActivity()
  }
}

// MARK: - Live Activity

/// The Dynamic Island is black in light mode too, so it always takes the dark gold.
private let islandGold = Color(
  uiColor: UIColor(VesporColor.accent).resolvedColor(with: UITraitCollection(userInterfaceStyle: .dark))
)

struct ClassLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: ClassActivityAttributes.self) { context in
      LockScreenClassView(context: context)
        .activityBackgroundTint(VesporColor.surface)
        .activitySystemActionForegroundColor(VesporColor.ink)
        .widgetURL(URL(string: "vespor://subject/\(context.attributes.subjectId)"))
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          VStack(alignment: .leading, spacing: 2) {
            Text(context.state.phase == .live ? "IN CLASS" : "NEXT CLASS")
              .font(.system(size: 11, weight: .heavy)).foregroundStyle(.secondary)
            Text(context.attributes.subject).font(.system(size: 16, weight: .heavy)).lineLimit(1)
          }
        }
        DynamicIslandExpandedRegion(.trailing) {
          VStack(alignment: .trailing, spacing: 2) {
            Text(context.state.phase == .live ? "Ends in" : "Starts in")
              .font(.system(size: 11, weight: .bold)).foregroundStyle(.secondary)
            ClassTimer(state: context.state).font(.system(size: 16, weight: .heavy))
          }
        }
        DynamicIslandExpandedRegion(.bottom) {
          VStack(alignment: .leading, spacing: 6) {
            if let room = context.attributes.room {
              Label(room, systemImage: "mappin.and.ellipse").font(.system(size: 13, weight: .semibold))
            }
            ClassProgress(state: context.state, tint: islandGold)
          }
        }
      } compactLeading: {
        Image(systemName: context.state.phase == .live ? "book.fill" : "clock.fill").foregroundStyle(islandGold)
      } compactTrailing: {
        ClassTimer(state: context.state).font(.system(size: 14, weight: .heavy)).frame(maxWidth: 52)
      } minimal: {
        Image(systemName: "book.fill").foregroundStyle(islandGold)
      }
      .widgetURL(URL(string: "vespor://subject/\(context.attributes.subjectId)"))
      .keylineTint(islandGold)
    }
  }
}

private struct ClassTimer: View {
  let state: ClassActivityAttributes.ContentState

  var body: some View {
    let target = state.phase == .live ? state.end : state.start
    Text(timerInterval: Date.now...max(target, Date.now), countsDown: true)
      .monospacedDigit()
      .multilineTextAlignment(.trailing)
  }
}

private struct ClassProgress: View {
  let state: ClassActivityAttributes.ContentState
  var tint = VesporColor.accent

  var body: some View {
    if state.phase == .live {
      ProgressView(timerInterval: state.start...state.end, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
        .tint(tint)
    } else {
      ProgressView(value: 0).tint(tint)
    }
  }
}

private struct LockScreenClassView: View {
  let context: ActivityViewContext<ClassActivityAttributes>

  var body: some View {
    HStack(alignment: .center, spacing: 14) {
      ZStack {
        Circle().fill(VesporColor.raised)
        Image(systemName: context.state.phase == .live ? "book.fill" : "clock.fill")
          .font(.system(size: 20, weight: .bold)).foregroundStyle(VesporColor.accent)
      }
      .frame(width: 46, height: 46)

      VStack(alignment: .leading, spacing: 3) {
        Text(context.state.phase == .live ? "IN CLASS NOW" : "NEXT CLASS")
          .font(.system(size: 11, weight: .heavy)).foregroundStyle(VesporColor.inkMuted)
        Text(context.attributes.subject)
          .font(.system(size: 18, weight: .heavy)).foregroundStyle(VesporColor.ink).lineLimit(1)
        Text(times + (context.attributes.room.map { " · \($0)" } ?? ""))
          .font(.system(size: 13, weight: .semibold)).foregroundStyle(VesporColor.inkMuted)
        ClassProgress(state: context.state).padding(.top, 2)
      }

      VStack(alignment: .trailing, spacing: 2) {
        Text(context.state.phase == .live ? "Ends in" : "Starts in")
          .font(.system(size: 11, weight: .bold)).foregroundStyle(VesporColor.inkMuted)
        ClassTimer(state: context.state)
          .font(.system(size: 22, weight: .heavy)).foregroundStyle(VesporColor.ink)
          .frame(width: 84, alignment: .trailing)
      }
    }
    .padding(16)
  }

  private var times: String {
    "\(context.attributes.startTime)–\(context.attributes.endTime)"
  }
}
