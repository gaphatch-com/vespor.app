import SwiftUI

/// The Plan tab: a day on a timeline, the week as a timetable, and habits.
/// Writes go through the outbox.
struct PlanView: View {
  enum Mode: String, CaseIterable, Identifiable {
    case day = "Day", week = "Week", month = "Month", habits = "Habits"
    var id: Self { self }
  }

  enum SlotTarget: Identifiable {
    case new(Weekday)
    case edit(ClassSlot)
    var id: String {
      switch self {
      case let .new(day): return "new-\(day.rawValue)"
      case let .edit(slot): return slot.id
      }
    }
  }

  struct BlockTarget: Identifiable {
    let id = UUID()
    var start = "16:00"
    var end = "17:00"
  }

  @Environment(AppModel.self) private var app
  @State private var model = PlanModel()
  @State private var dates = DatesModel()
  @State private var examTarget: ExamTarget?
  @State private var addingHoliday = false
  @State private var mode: Mode = DebugStart.value("PlanMode").flatMap(Mode.init(rawValue:)) ?? .day
  @State private var showFocus = false
  @State private var newBlock: BlockTarget?
  @State private var addingHabit = false
  @State private var slotTarget: SlotTarget?

  var body: some View {
    NavigationStack {
      Page(spacing: VesporSpace.xl) {
        HStack(alignment: .top, spacing: VesporSpace.sm) {
          WorkspaceHeading(title: "Plan")
          Button { showFocus = true } label: { round("timer") }.accessibilityLabel("Focus timer")
          addButton
        }
        Picker("View", selection: $mode) {
          ForEach(Mode.allCases) { Text($0.rawValue).tag($0) }
        }
        .pickerStyle(.segmented)
        if model.slots.isStale, model.slots.value != nil { StaleBanner(error: model.slots.refreshError) }
        switch mode {
        case .day: dayContent
        case .week: weekContent
        case .month: MonthView(plan: model, dates: dates) { exam in
          if !DatesModel.isLocal(exam.id) { examTarget = .edit(exam) }
        }
        case .habits: habitsContent
        }
      }
      .toolbar(.hidden, for: .navigationBar)
      .refreshable { await load() }
      .task { await load() }
      .onChange(of: app.syncStatus.pending) { old, new in
        if old > 0, new == 0 { Task { await load() } }
      }
      .examEditor($examTarget, model: dates)
      .sheet(isPresented: $addingHoliday) {
        HolidayEditor(day: DayKey.today()) { title, from, to in
          addingHoliday = false
          Task { await dates.addHoliday(title, from: from, to: to, using: app) }
        }
      }
      .sheet(isPresented: $showFocus) {
        FocusView(subjects: model.subjectList, sessions: model.sessions.value ?? []) { minutes, subjectId in
          Task { await model.logFocus(minutes: minutes, subjectId: subjectId, using: app) }
        }
      }
      .sheet(item: $newBlock) { target in
        BlockEditor(subjects: model.subjectList, start: target.start, end: target.end) { label, start, end, subjectId in
          newBlock = nil
          Task { await model.addBlock(label: label, start: start, end: end, subjectId: subjectId, using: app) }
        }
      }
      .sheet(isPresented: $addingHabit) {
        HabitEditor { habit in
          addingHabit = false
          Task { await model.addHabit(habit, using: app) }
        }
      }
      .sheet(item: $slotTarget) { target in
        TimetableSlotEditor(
          slot: slot(for: target), subjects: model.subjectList, isNew: isNew(target),
          onDelete: isNew(target) ? nil : {
            slotTarget = nil
            Task { await model.deleteSlot(slot(for: target), using: app) }
          }
        ) { saved in
          slotTarget = nil
          Task { for slot in saved { await model.saveSlot(slot, isNew: isNew(target), using: app) } }
        }
      }
    }
  }

  private func load() async {
    async let d: Void = dates.load(using: app)
    await model.load(using: app)
    await d
  }

  private func round(_ icon: String) -> some View {
    Image(systemName: icon).frame(width: 44, height: 44)
      .foregroundStyle(VesporColor.ink)
      .background(VesporColor.raised, in: Circle())
  }

  @ViewBuilder private var addButton: some View {
    switch mode {
    case .day:
      Button { newBlock = BlockTarget() } label: { round("plus") }.accessibilityLabel("Add study block")
    case .week:
      Button { slotTarget = .new(Weekday.of(dayKey: DayKey.today()) ?? .mon) } label: { round("plus") }
        .accessibilityLabel("Add class")
        .disabled(model.subjectList.isEmpty)
    case .month:
      Menu {
        Button("Exam", systemImage: "graduationcap") { examTarget = .new }.disabled(model.subjectList.isEmpty)
        Button("Holiday or break", systemImage: "sun.max") { addingHoliday = true }
      } label: { round("plus") }
      .accessibilityLabel("Add to the calendar")
    case .habits:
      Button { addingHabit = true } label: { round("plus") }.accessibilityLabel("Add habit")
    }
  }

  private func isNew(_ target: SlotTarget) -> Bool {
    if case .new = target { return true }
    return false
  }

  private func slot(for target: SlotTarget) -> ClassSlot {
    switch target {
    case let .new(day):
      return ClassSlot(
        id: "", subjectId: model.subjectList.first?.id ?? "", day: day, startTime: "09:00",
        endTime: "10:00", room: nil, effectiveFrom: nil, effectiveTo: nil, subject: nil
      )
    case let .edit(slot):
      return slot
    }
  }

  private func failed(_ error: APIError) -> some View {
    Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
      Task { await model.load(using: app) }
    }
  }

  // MARK: Day

  @ViewBuilder private var dayContent: some View {
    DayStrip(selected: model.selectedDay) { day in
      Task { await model.select(day: day, using: app) }
    }
    if model.slots.value == nil {
      if let error = model.slots.error { failed(error) } else { LoadingView(label: "Loading your day") }
    } else {
      let off = dates.holidays.value?.first { $0.dayKey == model.selectedDay }
      if let off {
        Label("\(off.title), no classes", systemImage: "sun.max").vesporFont(.heading).foregroundStyle(VesporColor.ink)
      }
      let items = DayTimeline.items(slots: off == nil ? model.classesForSelectedDay : [], blocks: model.blocks.value ?? [])
      if items.isEmpty {
        VStack(alignment: .leading, spacing: VesporSpace.xs) {
          Text("Nothing planned").vesporFont(.title).foregroundStyle(VesporColor.ink)
          Text(off == nil ? "No classes on this day. Add a study block, or let Vespor place some." : "A free day. Add a study block if you want one.")
            .vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
        }
      } else {
        VStack(spacing: 0) {
          ForEach(Array(items.enumerated()), id: \.element.id) { i, item in
            stop(item, isFirst: i == 0, isLast: i == items.count - 1)
          }
        }
      }
      if model.blocks.value == nil, let error = model.blocks.error { failed(error) }
      VStack(alignment: .leading, spacing: VesporSpace.sm) {
        PillButton(
          title: "Fill my free time", systemImage: "wand.and.stars", style: .secondary,
          isLoading: model.generating, fullWidth: true
        ) { Task { await model.generateBlocks(using: app) } }
          .disabled(!app.isOnline)
        if !app.isOnline {
          Text("This needs a connection.").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
        } else if let error = model.generateError {
          Text(error).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
        }
      }
    }
    worklist
  }

  private func stop(_ item: DayTimeline.Item, isFirst: Bool, isLast: Bool) -> some View {
    let isToday = model.selectedDay == DayKey.today()
    let isGap: Bool = { if case .gap = item { return true } else { return false } }()
    return TimelineStop(
      start: item.start, end: item.end,
      moment: isGap ? .gap : DayMoment.of(start: item.start, end: item.end, isToday: isToday),
      isFirst: isFirst, isLast: isLast
    ) {
      switch item {
      case let .lesson(slot):
        VStack(alignment: .leading, spacing: 2) {
          Text(slot.subject?.name ?? model.subjectName(slot.subjectId) ?? "Class").vesporFont(.heading).foregroundStyle(VesporColor.ink)
          if let room = slot.room { Text(room).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted) }
        }
        .accessibilityElement(children: .combine)
      case let .gap(start, end):
        Button { newBlock = suggestion(start, end) } label: {
          HStack(spacing: VesporSpace.sm) {
            Text("Free for \(DayTimeline.length(start, end))").vesporFont(.callout)
            Image(systemName: "plus.circle").imageScale(.medium)
          }
          .foregroundStyle(VesporColor.inkMuted)
          .frame(minHeight: 44, alignment: .top)
          .contentShape(Rectangle())
        }
        .accessibilityLabel("Free from \(start) to \(end). Add a study block.")
      case let .block(block):
        self.block(block)
      }
    }
  }

  /// An hour at the start of the gap, or the whole gap when it is shorter.
  private func suggestion(_ start: String, _ end: String) -> BlockTarget {
    let from = ClassClock.minutes(start) ?? 0
    let to = min(from + 60, ClassClock.minutes(end) ?? from + 60)
    return BlockTarget(start: start, end: String(format: "%02d:%02d", to / 60, to % 60))
  }

  private func block(_ block: ScheduleBlock) -> some View {
    let local = PlanModel.isLocal(block.id)
    let suggested = block.source == "GENERATED" || block.source == "AI_PLAN"
    let subject = block.subject?.name ?? model.subjectName(block.subjectId)
    let detail = [
      local ? "Waiting to sync" : subject.flatMap { block.label.localizedCaseInsensitiveContains($0) ? nil : $0 },
      suggested ? "Suggested by Vespor" : nil,
    ].compactMap { $0 }.joined(separator: ", ")
    return HStack(alignment: .top, spacing: VesporSpace.md) {
      VStack(alignment: .leading, spacing: 2) {
        Text(block.label).vesporFont(.heading).strikethrough(block.completed)
          .foregroundStyle(block.completed ? VesporColor.inkMuted : VesporColor.ink)
        if !detail.isEmpty { Text(detail).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted) }
      }
      .accessibilityElement(children: .combine)
      Spacer(minLength: 0)
      if !local {
        Button { Task { await model.toggleBlock(block, using: app) } } label: {
          Image(systemName: block.completed ? "checkmark.circle.fill" : "circle").font(.title2)
            .foregroundStyle(block.completed ? VesporColor.ink : VesporColor.controlBorder)
            .frame(width: 44, height: 44)
        }
        .accessibilityLabel(block.completed ? "Mark \(block.label) not done" : "Mark \(block.label) done")
        Menu {
          Button("Delete", systemImage: "trash", role: .destructive) {
            Task { await model.deleteBlock(block, using: app) }
          }
        } label: {
          Image(systemName: "ellipsis").foregroundStyle(VesporColor.inkMuted).frame(width: 32, height: 44)
        }
        .accessibilityLabel("More for \(block.label)")
      }
    }
    .padding(.leading, VesporSpace.lg)
    .padding(.vertical, VesporSpace.md)
    .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous))
  }

  @ViewBuilder private var worklist: some View {
    let items = model.worklist
    VStack(alignment: .leading, spacing: VesporSpace.xs) {
      SectionHeader(title: "Work on")
      if model.tasks.value == nil, let error = model.tasks.error {
        failed(error)
      } else if items.isEmpty {
        Text("Nothing due. You're ahead.").vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
      } else {
        Rows(data: items, spacing: VesporSpace.md) { WorkRow(item: $0) }
      }
    }
    .padding(.top, VesporSpace.md)
  }

  // MARK: Week

  @ViewBuilder private var weekContent: some View {
    if model.subjectList.isEmpty, model.subjects.value != nil {
      EmptyState(
        title: "Add a subject first",
        message: "Classes belong to a subject. Add yours, then build the timetable here.",
        actionTitle: "Go to Subjects"
      ) { app.selectedTab = .subjects }
    } else if let slots = model.slots.value {
      if slots.isEmpty {
        EmptyState(
          title: "No timetable yet",
          message: "Add each class once. It repeats every week, and attendance builds from it.",
          actionTitle: "Add a class"
        ) { slotTarget = .new(.mon) }
      } else {
        WeekTimetable(slots: slots, name: { $0.subject?.name ?? model.subjectName($0.subjectId) ?? "Class" }) { slot in
          if !PlanModel.isLocal(slot.id) { slotTarget = .edit(slot) }
        }
      }
    } else if let error = model.slots.error {
      failed(error)
    } else {
      LoadingView(label: "Loading timetable")
    }
  }

  // MARK: Habits

  @ViewBuilder private var habitsContent: some View {
    let today = DayKey.today()
    if let habits = model.habits.value {
      if habits.isEmpty {
        EmptyState(
          title: "No habits yet",
          message: "Small things you want to do often: revise for 20 minutes, read a chapter, go for a walk.",
          actionTitle: "Add a habit"
        ) { addingHabit = true }
      } else {
        Rows(data: habits) { habit in
          HabitRow(
            habit: habit, today: today, isLocal: PlanModel.isLocal(habit.id),
            onToggle: { Task { await model.toggleHabit(habit, on: today, using: app) } },
            onArchive: { Task { await model.archiveHabit(habit, using: app) } }
          )
        }
      }
    } else if let error = model.habits.error {
      failed(error)
    } else {
      LoadingView(label: "Loading habits")
    }
  }
}

/// A habit with this week as seven marks, so a gap is seen, not counted.
private struct HabitRow: View {
  let habit: Habit
  let today: String
  let isLocal: Bool
  let onToggle: () -> Void
  let onArchive: () -> Void

  private var done: Bool { HabitProgress.isDone(habit, on: today) }

  var body: some View {
    HStack(spacing: VesporSpace.md) {
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        VStack(alignment: .leading, spacing: 2) {
          Text(habit.title).vesporFont(.heading).foregroundStyle(VesporColor.ink)
          Text(isLocal ? "Waiting to sync" : HabitProgress.summary(habit, today: today))
            .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
        }
        week
      }
      .accessibilityElement(children: .combine)
      Spacer(minLength: 0)
      if !isLocal {
        Button(action: onToggle) {
          Image(systemName: done ? "checkmark" : "circle.dotted")
            .font(.title2.weight(.semibold))
            .foregroundStyle(done ? VesporColor.bg : VesporColor.inkMuted)
            .frame(width: 56, height: 56)
            .background(done ? VesporColor.ink : VesporColor.raised, in: Circle())
        }
        .buttonStyle(PressScale())
        .sensoryFeedback(.success, trigger: done) { _, now in now }
        .accessibilityLabel(done ? "Undo \(habit.title) for today" : "Do \(habit.title) today")
      }
    }
    .contentShape(Rectangle())
    .contextMenu {
      if !isLocal { Button("Archive habit", systemImage: "archivebox", action: onArchive) }
    }
    .accessibilityAction(named: "Archive") { if !isLocal { onArchive() } }
  }

  private var week: some View {
    HStack(spacing: VesporSpace.sm) {
      ForEach(HabitProgress.weekDays(of: today), id: \.self) { day in
        let logged = HabitProgress.isDone(habit, on: day)
        let due = HabitProgress.isScheduled(habit, on: day)
        VStack(spacing: VesporSpace.xs) {
          Circle()
            .fill(logged ? VesporColor.ink : due ? VesporColor.raised : .clear)
            .overlay(Circle().strokeBorder(day == today ? VesporColor.accent : .clear, lineWidth: 2))
            .frame(width: 18, height: 18)
          Text(String((Weekday.of(dayKey: day)?.short ?? "").prefix(1)))
            .font(.caption2).foregroundStyle(VesporColor.inkMuted)
        }
      }
    }
    .accessibilityHidden(true)
  }
}

/// The week as a college timetable: days across, hours down. At very large
/// text sizes the grid can't hold words, so it becomes a list by day.
private struct WeekTimetable: View {
  let slots: [ClassSlot]
  let name: (ClassSlot) -> String
  let onTap: (ClassSlot) -> Void

  @Environment(\.dynamicTypeSize) private var dynamicTypeSize
  private let hour: CGFloat = 60
  private let gutter: CGFloat = 26

  var body: some View {
    if dynamicTypeSize >= .xxxLarge { list } else { grid }
  }

  private var grid: some View {
    let layout = WeekGridLayout(slots)
    let today = Weekday.of(dayKey: DayKey.today())
    let height = CGFloat(layout.lastHour - layout.firstHour) * hour
    return VStack(alignment: .leading, spacing: VesporSpace.sm) {
      HStack(spacing: 4) {
        Color.clear.frame(width: gutter, height: 1)
        ForEach(layout.days) { day in
          Text(day.short)
            .vesporFont(.caption, weight: .bold)
            .foregroundStyle(day == today ? VesporColor.accent : VesporColor.inkMuted)
            .frame(maxWidth: .infinity)
            .accessibilityLabel(day.name)
        }
      }
      HStack(alignment: .top, spacing: 4) {
        ZStack(alignment: .topTrailing) {
          ForEach(layout.firstHour..<layout.lastHour, id: \.self) { h in
            Text("\(h)").font(.caption2).monospacedDigit().foregroundStyle(VesporColor.inkMuted)
              .offset(y: CGFloat(h - layout.firstHour) * hour)
          }
        }
        .frame(width: gutter, height: height, alignment: .topTrailing)
        .accessibilityHidden(true)
        ForEach(layout.days) { day in
          GeometryReader { geo in
            ZStack(alignment: .topLeading) {
              ForEach(layout.firstHour..<layout.lastHour, id: \.self) { h in
                Rectangle().fill(VesporColor.line).frame(height: 1).offset(y: CGFloat(h - layout.firstHour) * hour)
              }
              ForEach(layout.columns[day] ?? []) { placed in
                let width = geo.size.width / CGFloat(placed.lanes)
                cell(placed.slot, isToday: day == today, height: CGFloat(placed.minutes) / 60 * hour - 3)
                  .frame(width: width - (placed.lanes > 1 ? 2 : 0))
                  .offset(x: CGFloat(placed.lane) * width, y: CGFloat(placed.top) / 60 * hour + 2)
              }
            }
          }
          .frame(height: height)
        }
      }
    }
  }

  private func cell(_ slot: ClassSlot, isToday: Bool, height: CGFloat) -> some View {
    Button { onTap(slot) } label: {
      VStack(alignment: .leading, spacing: 1) {
        Text(name(slot)).font(.caption2.weight(.semibold)).foregroundStyle(VesporColor.ink)
          .lineLimit(height > 80 ? 4 : 2).minimumScaleFactor(0.85)
        if let room = slot.room, height >= 50 {
          Text(room).font(.caption2).foregroundStyle(VesporColor.inkMuted).lineLimit(1).minimumScaleFactor(0.8)
        }
      }
      .multilineTextAlignment(.leading)
      .padding(5)
      .frame(maxWidth: .infinity, alignment: .topLeading)
      .frame(height: max(height, 24), alignment: .topLeading)
      .background(isToday ? VesporColor.raised : VesporColor.surface, in: RoundedRectangle(cornerRadius: 8, style: .continuous))
      .clipped()
    }
    .buttonStyle(PressScale())
    .accessibilityLabel("\(slot.day.name), \(name(slot)), \(slot.startTime) to \(slot.endTime)\(slot.room.map { ", \($0)" } ?? "")")
    .accessibilityHint("Edit this class")
  }

  private var list: some View {
    ForEach(Timetable.byWeekday(slots).filter { !$0.slots.isEmpty }, id: \.day) { entry in
      VStack(alignment: .leading, spacing: VesporSpace.xs) {
        SectionHeader(title: entry.day.name)
        Rows(data: entry.slots, spacing: VesporSpace.md) { slot in
          Button { onTap(slot) } label: {
            VStack(alignment: .leading) {
              Text(name(slot)).vesporFont(.heading).foregroundStyle(VesporColor.ink)
              Text(["\(slot.startTime) to \(slot.endTime)", slot.room].compactMap { $0 }.joined(separator: ", "))
                .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
            }
            .multilineTextAlignment(.leading)
          }
        }
      }
    }
  }
}

/// Seven days from today; the selected one is filled with the text colour.
private struct DayStrip: View {
  let selected: String
  let onSelect: (String) -> Void

  var body: some View {
    let today = DayKey.today()
    HStack(spacing: 0) {
      ForEach(0..<7, id: \.self) { offset in
        let day = DayKey.adding(offset, to: today)
        let isSelected = day == selected
        Button { onSelect(day) } label: {
          VStack(spacing: VesporSpace.sm) {
            Text(Weekday.of(dayKey: day)?.short ?? "")
              .vesporFont(.caption)
              .foregroundStyle(offset == 0 ? VesporColor.accent : VesporColor.inkMuted)
              .lineLimit(1).minimumScaleFactor(0.6)
            Text(String(Int(day.suffix(2)) ?? 0))
              .vesporFont(.heading)
              .monospacedDigit()
              .lineLimit(1).minimumScaleFactor(0.6)
              .foregroundStyle(isSelected ? VesporColor.bg : VesporColor.ink)
              .frame(width: 44, height: 44)
              .background(isSelected ? VesporColor.ink : .clear, in: Circle())
          }
          .frame(maxWidth: .infinity)
          .contentShape(Rectangle())
        }
        .buttonStyle(PressScale())
        .accessibilityLabel(offset == 0 ? "Today" : "\(Weekday.of(dayKey: day)?.name ?? "") \(Int(day.suffix(2)) ?? 0)")
        .accessibilityAddTraits(isSelected ? .isSelected : [])
      }
    }
  }
}

/// One worklist item: what it is and why it is on the list.
private struct WorkRow: View {
  let item: WorkItem

  var body: some View {
    HStack(spacing: VesporSpace.md) {
      Image(systemName: icon)
        .font(.title3)
        .foregroundStyle(item.isOverdue ? VesporColor.critical : VesporColor.inkMuted)
        .frame(width: 36, height: 36)
        .accessibilityHidden(true)
      VStack(alignment: .leading, spacing: 2) {
        Text(item.title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
        Text([item.reason, item.subjectName].compactMap { $0 }.joined(separator: ", "))
          .vesporFont(.callout)
          .foregroundStyle(item.isOverdue ? VesporColor.critical : VesporColor.inkMuted)
      }
      Spacer(minLength: 0)
    }
    .padding(.vertical, VesporSpace.xs)
    .accessibilityElement(children: .combine)
  }

  private var icon: String {
    switch item.source {
    case .task: return item.isOverdue ? "exclamationmark.circle" : "checklist"
    case .assessment: return "graduationcap"
    }
  }
}

// MARK: Editors

/// Add or edit a timetable slot.
struct TimetableSlotEditor: View {
  let subjects: [SubjectRef]
  let isNew: Bool
  var onDelete: (() -> Void)?
  /// One class, or for a new one a class for each chosen day.
  let onSave: ([ClassSlot]) -> Void

  @State private var slot: ClassSlot
  @State private var days: Set<Weekday>
  @Environment(\.dismiss) private var dismiss

  init(slot: ClassSlot, subjects: [SubjectRef], isNew: Bool, onDelete: (() -> Void)? = nil, onSave: @escaping ([ClassSlot]) -> Void) {
    _days = State(initialValue: [slot.day])
    self.onDelete = onDelete
    self.subjects = subjects
    self.isNew = isNew
    self.onSave = onSave
    _slot = State(initialValue: slot)
  }

  private var timesValid: Bool { slot.startTime < slot.endTime }

  var body: some View {
    NavigationStack {
      Form {
        Group {
          Section {
            Picker("Subject", selection: $slot.subjectId) {
              ForEach(subjects) { Text($0.name).tag($0.id) }
            }
            if isNew {
              VStack(alignment: .leading, spacing: VesporSpace.sm) {
                Text("Repeats every")
                HStack(spacing: VesporSpace.xs) {
                  ForEach(Weekday.allCases) { day in
                    let on = days.contains(day)
                    Button { if on { days.remove(day) } else { days.insert(day) } } label: {
                      Text(String(day.short.prefix(1)))
                        .vesporFont(.callout, weight: .bold)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .foregroundStyle(on ? VesporColor.bg : VesporColor.ink)
                        .background(on ? VesporColor.ink : VesporColor.raised, in: Circle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(day.name)
                    .accessibilityAddTraits(on ? .isSelected : [])
                  }
                }
              }
            } else {
              Picker("Day", selection: $slot.day) {
                ForEach(Weekday.allCases) { Text($0.name).tag($0) }
              }
            }
          }
          Section {
            DatePicker("Starts", selection: time(\.startTime), displayedComponents: .hourAndMinute)
            DatePicker("Ends", selection: time(\.endTime), displayedComponents: .hourAndMinute)
            if !timesValid {
              Text("The class has to end after it starts.").vesporFont(.caption).foregroundStyle(VesporColor.critical)
            }
          }
          Section {
            TextField("Room (optional)", text: Binding(
              get: { slot.room ?? "" },
              set: { slot.room = $0.isEmpty ? nil : $0 }
            ))
          }
          if let onDelete {
            Section {
              Button("Delete class", role: .destructive, action: onDelete).foregroundStyle(VesporColor.critical)
            } footer: {
              Text("Removes it from every week.")
            }
          }
        }
        .listRowBackground(VesporColor.surface)
      }
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationTitle(isNew ? "New class" : "Edit class")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        ToolbarItem(placement: .confirmationAction) {
          Button(isNew ? "Add" : "Save") {
            onSave(isNew ? Weekday.allCases.filter(days.contains).map { day in
              var copy = slot
              copy.day = day
              return copy
            } : [slot])
          }
          .disabled(!timesValid || slot.subjectId.isEmpty || days.isEmpty)
        }
      }
    }
  }

  private func time(_ key: WritableKeyPath<ClassSlot, String>) -> Binding<Date> {
    Binding(get: { ClockTime.date(slot[keyPath: key]) }, set: { slot[keyPath: key] = ClockTime.string($0) })
  }
}

/// Add a study block to the selected day.
struct BlockEditor: View {
  let subjects: [SubjectRef]
  let onSave: (String, String, String, String?) -> Void

  @State private var label = ""
  @State private var start: String
  @State private var end: String
  @State private var subjectId: String?
  @Environment(\.dismiss) private var dismiss

  init(
    subjects: [SubjectRef], start: String, end: String,
    onSave: @escaping (String, String, String, String?) -> Void
  ) {
    self.subjects = subjects
    self.onSave = onSave
    _start = State(initialValue: start)
    _end = State(initialValue: end)
  }

  private var trimmed: String { label.trimmingCharacters(in: .whitespacesAndNewlines) }

  var body: some View {
    NavigationStack {
      Form {
        Group {
          Section {
            TextField("What will you study?", text: $label)
            Picker("Subject", selection: $subjectId) {
              Text("None").tag(String?.none)
              ForEach(subjects) { Text($0.name).tag(String?.some($0.id)) }
            }
          }
          Section {
            DatePicker("Starts", selection: binding($start), displayedComponents: .hourAndMinute)
            DatePicker("Ends", selection: binding($end), displayedComponents: .hourAndMinute)
            if start >= end {
              Text("The block has to end after it starts.").vesporFont(.caption).foregroundStyle(VesporColor.critical)
            }
          }
        }
        .listRowBackground(VesporColor.surface)
      }
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationTitle("New study block")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        ToolbarItem(placement: .confirmationAction) {
          Button("Add") { onSave(trimmed, start, end, subjectId) }
            .disabled(trimmed.isEmpty || start >= end)
        }
      }
    }
  }

  private func binding(_ value: Binding<String>) -> Binding<Date> {
    Binding(get: { ClockTime.date(value.wrappedValue) }, set: { value.wrappedValue = ClockTime.string($0) })
  }
}

/// Add a habit: what, and how often.
struct HabitEditor: View {
  let onSave: (Habit) -> Void

  @State private var habit = Habit(
    id: "", title: "", icon: nil, frequencyType: .daily, daysOfWeek: [.mon, .wed, .fri],
    timesPerWeek: 3, archived: false, logDates: []
  )
  @Environment(\.dismiss) private var dismiss

  private var trimmed: String { habit.title.trimmingCharacters(in: .whitespacesAndNewlines) }
  private var valid: Bool {
    !trimmed.isEmpty && (habit.frequencyType != .weekdays || !habit.daysOfWeek.isEmpty)
  }

  var body: some View {
    NavigationStack {
      Form {
        Group {
          Section {
            TextField("For example, revise for 20 minutes", text: $habit.title)
          }
          Section {
            Picker("How often", selection: $habit.frequencyType) {
              ForEach(Habit.Frequency.allCases, id: \.self) { Text($0.label).tag($0) }
            }
            if habit.frequencyType == .weekdays {
              ForEach(Weekday.allCases) { day in
                Toggle(day.name, isOn: Binding(
                  get: { habit.daysOfWeek.contains(day) },
                  set: { on in
                    if on { habit.daysOfWeek.append(day) } else { habit.daysOfWeek.removeAll { $0 == day } }
                  }
                ))
              }
            }
            if habit.frequencyType == .timesPerWeek {
              Stepper(
                "\(habit.timesPerWeek ?? 3) times a week",
                value: Binding(get: { habit.timesPerWeek ?? 3 }, set: { habit.timesPerWeek = $0 }),
                in: 1...7
              )
            }
          }
        }
        .listRowBackground(VesporColor.surface)
      }
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationTitle("New habit")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        ToolbarItem(placement: .confirmationAction) {
          Button("Add") {
            habit.title = trimmed
            habit.daysOfWeek = Weekday.allCases.filter(habit.daysOfWeek.contains)
            onSave(habit)
          }
          .disabled(!valid)
        }
      }
    }
  }
}
