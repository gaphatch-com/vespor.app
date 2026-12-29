import SwiftUI

/// The Plan tab: the day (classes, study blocks, what to work on), the
/// weekly timetable, habits, and a focus timer. Writes go through the outbox.
struct PlanView: View {
  enum Mode: String, CaseIterable, Identifiable {
    case day = "Day", week = "Week", habits = "Habits"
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

  @Environment(AppModel.self) private var app
  @State private var model = PlanModel()
  @State private var mode: Mode = .day
  @State private var showFocus = false
  @State private var addingBlock = false
  @State private var addingHabit = false
  @State private var slotTarget: SlotTarget?

  var body: some View {
    NavigationStack {
      List {
        Section {
          WorkspaceHeading(title: "Plan", subtitle: "Timetable, study blocks and habits")
            .listRowBackground(Color.clear)
            .listRowInsets(EdgeInsets(top: VesporSpace.lg, leading: VesporSpace.xs, bottom: 0, trailing: 0))
            .listRowSeparator(.hidden)
          Picker("View", selection: $mode) {
            ForEach(Mode.allCases) { Text($0.rawValue).tag($0) }
          }
          .pickerStyle(.segmented)
          .listRowBackground(Color.clear)
          .listRowInsets(EdgeInsets())
        }
        if model.slots.isStale, model.slots.value != nil {
          Banner(tone: .warning, message: "You're offline. Changes will sync when you're back.")
            .listRowBackground(Color.clear)
            .listRowSeparator(.hidden)
        }
        switch mode {
        case .day: dayContent
        case .week: weekContent
        case .habits: habitsContent
        }
      }
      .listStyle(.insetGrouped)
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .topBarLeading) {
          Button { showFocus = true } label: { Label("Focus", systemImage: "timer") }
        }
        ToolbarItem(placement: .primaryAction) { addButton }
      }
      .refreshable { await model.load(using: app) }
      .task { await model.load(using: app) }
      .onChange(of: app.syncStatus.pending) { old, new in
        if old > 0, new == 0 { Task { await model.load(using: app) } }
      }
      .sheet(isPresented: $showFocus) {
        FocusView(subjects: model.subjectList, sessions: model.sessions.value ?? []) { minutes, subjectId in
          Task { await model.logFocus(minutes: minutes, subjectId: subjectId, using: app) }
        }
      }
      .sheet(isPresented: $addingBlock) {
        BlockEditor(subjects: model.subjectList) { label, start, end, subjectId in
          addingBlock = false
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
        TimetableSlotEditor(slot: slot(for: target), subjects: model.subjectList, isNew: isNew(target)) { saved in
          slotTarget = nil
          Task { await model.saveSlot(saved, isNew: isNew(target), using: app) }
        }
      }
    }
  }

  @ViewBuilder private var addButton: some View {
    switch mode {
    case .day:
      Button { addingBlock = true } label: { Label("Add study block", systemImage: "plus") }
    case .week:
      Button { slotTarget = .new(Weekday.of(dayKey: DayKey.today()) ?? .mon) } label: {
        Label("Add class", systemImage: "plus")
      }
      .disabled(model.subjectList.isEmpty)
    case .habits:
      Button { addingHabit = true } label: { Label("Add habit", systemImage: "plus") }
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

  // MARK: Day

  @ViewBuilder private var dayContent: some View {
    Section {
      DayStrip(selected: model.selectedDay) { day in
        Task { await model.select(day: day, using: app) }
      }
      .listRowBackground(Color.clear)
      .listRowInsets(EdgeInsets())
    }

    Section {
      let classes = model.classesForSelectedDay
      if model.slots.value == nil, model.slots.error == nil {
        LoadingView(label: "Loading timetable").listRowBackground(Color.clear)
      } else if classes.isEmpty {
        Text("No classes on this day.").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted).listRowBackground(VesporColor.surface)
      } else {
        ForEach(classes) { slot in
          ClassRow(
            startTime: slot.startTime, endTime: slot.endTime,
            subject: slot.subject?.name ?? model.subjectName(slot.subjectId) ?? "Class", room: slot.room
          )
          .listRowInsets(EdgeInsets(top: 4, leading: 0, bottom: 4, trailing: 0))
          .listRowBackground(Color.clear)
          .listRowSeparator(.hidden)
        }
      }
    } header: {
      SectionHeader(title: "Classes")
    }

    Section {
      let blocks = model.blocks.value ?? []
      if blocks.isEmpty {
        Text("No study blocks yet. Add one, or let Vespor fill the free gaps.")
          .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          .listRowBackground(VesporColor.surface)
      }
      ForEach(blocks) { block in
        let local = PlanModel.isLocal(block.id)
        TaskRow(
          title: block.label,
          detail: local ? "Waiting to sync" : blockDetail(block),
          isDone: block.completed,
          onToggle: local ? nil : { Task { await model.toggleBlock(block, using: app) } }
        )
        .listRowBackground(VesporColor.surface)
        .swipeActions(edge: .trailing) {
          if !local {
            Button(role: .destructive) { Task { await model.deleteBlock(block, using: app) } } label: {
              Label("Delete", systemImage: "trash")
            }
          }
        }
      }
      VStack(alignment: .leading, spacing: VesporSpace.sm) {
        PillButton(
          title: "Fill my day", systemImage: "wand.and.stars", style: .secondary,
          isLoading: model.generating, fullWidth: true
        ) { Task { await model.generateBlocks(using: app) } }
          .disabled(!app.isOnline)
        if !app.isOnline {
          Text("Filling your day needs a connection.").vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
        } else if let error = model.generateError {
          Text(error).vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
        }
      }
      .listRowBackground(Color.clear)
      .listRowSeparator(.hidden)
      .listRowInsets(EdgeInsets(top: VesporSpace.sm, leading: 0, bottom: VesporSpace.sm, trailing: 0))
    } header: {
      SectionHeader(title: "Study blocks")
    }

    Section {
      let items = model.worklist
      if items.isEmpty {
        Text("Nothing due. You're ahead.").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted).listRowBackground(VesporColor.surface)
      }
      ForEach(items) { item in
        WorkRow(item: item).listRowBackground(VesporColor.surface)
      }
    } header: {
      SectionHeader(title: "Work on")
    }
  }

  private func blockDetail(_ block: ScheduleBlock) -> String {
    var parts = ["\(block.startTime)–\(block.endTime)"]
    if let name = block.subject?.name ?? model.subjectName(block.subjectId) { parts.append(name) }
    if block.source == "GENERATED" || block.source == "AI_PLAN" { parts.append("Suggested") }
    return parts.joined(separator: " · ")
  }

  // MARK: Week

  @ViewBuilder private var weekContent: some View {
    if model.subjectList.isEmpty, model.subjects.value != nil {
      EmptyState(
        pose: .thinking, title: "Add a subject first",
        message: "Classes belong to a subject. Add your subjects, then build your timetable here."
      )
      .listRowBackground(Color.clear)
    }
    ForEach(Timetable.byWeekday(model.slots.value ?? []), id: \.day) { entry in
      Section {
        if entry.slots.isEmpty {
          Text("No classes").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted).listRowBackground(VesporColor.surface)
        }
        ForEach(entry.slots) { slot in
          let local = PlanModel.isLocal(slot.id)
          ClassRow(
            startTime: slot.startTime, endTime: slot.endTime,
            subject: slot.subject?.name ?? model.subjectName(slot.subjectId) ?? "Class",
            room: local ? "Waiting to sync" : slot.room
          )
          .contentShape(Rectangle())
          .onTapGesture { if !local { slotTarget = .edit(slot) } }
          .accessibilityAction(named: "Edit") { if !local { slotTarget = .edit(slot) } }
          .listRowInsets(EdgeInsets(top: 4, leading: 0, bottom: 4, trailing: 0))
          .listRowBackground(Color.clear)
          .listRowSeparator(.hidden)
          .swipeActions(edge: .trailing) {
            if !local {
              Button(role: .destructive) { Task { await model.deleteSlot(slot, using: app) } } label: {
                Label("Delete", systemImage: "trash")
              }
            }
          }
        }
      } header: {
        HStack {
          SectionHeader(title: entry.day.name)
          if !model.subjectList.isEmpty {
            Button { slotTarget = .new(entry.day) } label: {
              Image(systemName: "plus.circle").frame(width: 44, height: 44)
            }
            .accessibilityLabel("Add a class on \(entry.day.name)")
          }
        }
      }
    }
  }

  // MARK: Habits

  @ViewBuilder private var habitsContent: some View {
    let today = DayKey.today()
    let habits = model.habits.value ?? []
    if model.habits.value == nil, model.habits.error == nil {
      LoadingView(label: "Loading habits").listRowBackground(Color.clear)
    } else if habits.isEmpty {
      EmptyState(
        pose: .waving, title: "No habits yet",
        message: "Small things you want to do often: revise for 20 minutes, read a chapter, go for a walk.",
        actionTitle: "Add a habit"
      ) { addingHabit = true }
        .listRowBackground(Color.clear)
    } else {
      Section {
        ForEach(habits) { habit in
          let local = PlanModel.isLocal(habit.id)
          let scheduled = HabitProgress.isScheduled(habit, on: today)
          TaskRow(
            title: habit.title,
            detail: local ? "Waiting to sync" : scheduled
              ? HabitProgress.summary(habit, today: today)
              : "Not scheduled today · \(HabitProgress.summary(habit, today: today))",
            isDone: HabitProgress.isDone(habit, on: today),
            onToggle: local ? nil : { Task { await model.toggleHabit(habit, on: today, using: app) } }
          )
          .listRowBackground(VesporColor.surface)
          .swipeActions(edge: .trailing) {
            if !local {
              Button { Task { await model.archiveHabit(habit, using: app) } } label: {
                Label("Archive", systemImage: "archivebox")
              }
              .tint(VesporColor.inkMuted)
            }
          }
        }
      } header: {
        SectionHeader(title: "Today")
      }
    }
  }
}

/// Seven days from today; the selected one is filled with the text colour.
private struct DayStrip: View {
  let selected: String
  let onSelect: (String) -> Void
  @ScaledMetric(relativeTo: .caption) private var chipWidth: CGFloat = 52

  var body: some View {
    let today = DayKey.today()
    ScrollView(.horizontal, showsIndicators: false) {
      HStack(spacing: VesporSpace.sm) {
        ForEach(0..<7, id: \.self) { offset in
          let day = DayKey.adding(offset, to: today)
          let isSelected = day == selected
          Button { onSelect(day) } label: {
            VStack(spacing: 2) {
              Text(offset == 0 ? "Today" : (Weekday.of(dayKey: day)?.short ?? ""))
                .vesporFont(.caption, weight: .bold)
              Text(String(Int(day.suffix(2)) ?? 0)).vesporFont(.heading)
            }
            .padding(.horizontal, VesporSpace.sm)
            .frame(minWidth: chipWidth, minHeight: 60)
            .foregroundStyle(isSelected ? VesporColor.bg : VesporColor.ink)
            .background(
              isSelected ? VesporColor.ink : VesporColor.surface,
              in: RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous)
            )
          }
          .buttonStyle(PressScale())
          .accessibilityLabel(Weekday.of(dayKey: day)?.name ?? day)
          .accessibilityAddTraits(isSelected ? .isSelected : [])
        }
      }
      .padding(.vertical, VesporSpace.xs)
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
        Text([item.reason, item.subjectName].compactMap { $0 }.joined(separator: " · "))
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
  let onSave: (ClassSlot) -> Void

  @State private var slot: ClassSlot
  @Environment(\.dismiss) private var dismiss

  init(slot: ClassSlot, subjects: [SubjectRef], isNew: Bool, onSave: @escaping (ClassSlot) -> Void) {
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
            Picker("Day", selection: $slot.day) {
              ForEach(Weekday.allCases) { Text($0.name).tag($0) }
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
          Button(isNew ? "Add" : "Save") { onSave(slot) }
            .disabled(!timesValid || slot.subjectId.isEmpty)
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
  @State private var start = "16:00"
  @State private var end = "17:00"
  @State private var subjectId: String?
  @Environment(\.dismiss) private var dismiss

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
