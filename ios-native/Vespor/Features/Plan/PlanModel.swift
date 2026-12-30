import Foundation
import Observation

/// The Plan tab's data and writes. Every write is applied locally first and
/// queued in the outbox; creates made offline carry a local id until the
/// server has them (the same rule as tasks).
@MainActor
@Observable
final class PlanModel {
  static let localPrefix = "local-"

  let slots = CachedResource<[ClassSlot]>(path: "api/class-slots")
  let tasks = CachedResource<[TaskItem]>(path: "api/tasks")
  let assessments = CachedResource<[Assessment]>(path: "api/assessments")
  let subjects = CachedResource<[SubjectRef]>(path: "api/subjects")
  let habits = CachedResource<[Habit]>(path: "api/habits")
  let sessions = CachedResource<[StudySessionEntry]>(path: "api/study-sessions")
  private var blockResources: [String: CachedResource<[ScheduleBlock]>] = [:]

  private(set) var selectedDay = DayKey.today()
  private(set) var generating = false
  private(set) var generateError: String?

  static func isLocal(_ id: String) -> Bool { id.hasPrefix(localPrefix) }
  private static func localId() -> String { localPrefix + UUID().uuidString }

  // MARK: Loading

  func load(using app: AppModel) async {
    // Left open overnight: the day strip starts at today, so follow it.
    if selectedDay < DayKey.today() { selectedDay = DayKey.today() }
    ensureBlocks(for: selectedDay)
    async let a: Void = slots.load(api: app.api, cache: app.cache)
    async let b: Void = tasks.load(api: app.api, cache: app.cache)
    async let c: Void = assessments.load(api: app.api, cache: app.cache)
    async let d: Void = subjects.load(api: app.api, cache: app.cache)
    async let e: Void = habits.load(api: app.api, cache: app.cache)
    async let f: Void = sessions.load(api: app.api, cache: app.cache)
    async let g: Void = blocks.load(api: app.api, cache: app.cache)
    _ = await (a, b, c, d, e, f, g)
    if let error = slots.error { app.handle(error) }
  }

  func select(day: String, using app: AppModel) async {
    selectedDay = day
    generateError = nil
    ensureBlocks(for: day)
    await blocks.load(api: app.api, cache: app.cache)
  }

  private func ensureBlocks(for day: String) {
    if blockResources[day] == nil {
      blockResources[day] = CachedResource(path: "api/schedule", query: ["date": day])
    }
  }

  var blocks: CachedResource<[ScheduleBlock]> {
    blockResources[selectedDay] ?? CachedResource(path: "api/schedule", query: ["date": selectedDay])
  }

  // MARK: Derived

  var subjectList: [SubjectRef] { subjects.value ?? [] }

  func subjectName(_ id: String?) -> String? {
    guard let id else { return nil }
    return subjectList.first { $0.id == id }?.name
  }

  var classesForSelectedDay: [ClassSlot] {
    Timetable.slots(on: selectedDay, from: slots.value ?? [])
  }

  var worklist: [WorkItem] {
    // Noon on the selected day in the student's own calendar.
    let date = localDate(selectedDay).flatMap {
      Calendar.current.date(bySettingHour: 12, minute: 0, second: 0, of: $0)
    } ?? .now
    return Worklist.rank(
      tasks: tasks.value ?? [], assessments: assessments.value ?? [],
      subjects: subjectList, on: date
    )
  }

  private func localDate(_ day: String) -> Date? {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd"
    return f.date(from: day)
  }

  // MARK: Timetable writes

  struct SlotBody: Encodable {
    let subjectId: String
    let day: Weekday
    let startTime: String
    let endTime: String
    let room: String?

    func encode(to encoder: Encoder) throws {
      var c = encoder.container(keyedBy: CodingKeys.self)
      try c.encode(subjectId, forKey: .subjectId)
      try c.encode(day, forKey: .day)
      try c.encode(startTime, forKey: .startTime)
      try c.encode(endTime, forKey: .endTime)
      try c.encode(room, forKey: .room) // null clears the room on edit
    }

    enum CodingKeys: String, CodingKey { case subjectId, day, startTime, endTime, room }
  }

  func saveSlot(_ slot: ClassSlot, isNew: Bool, using app: AppModel) async {
    var list = slots.value ?? []
    var saved = slot
    saved.subject = subjectList.first { $0.id == slot.subjectId }
    let body = SlotBody(
      subjectId: slot.subjectId, day: slot.day, startTime: slot.startTime,
      endTime: slot.endTime, room: slot.room?.isEmpty == true ? nil : slot.room
    )
    if isNew {
      saved = ClassSlot(
        id: Self.localId(), subjectId: saved.subjectId, day: saved.day, startTime: saved.startTime,
        endTime: saved.endTime, room: body.room, effectiveFrom: nil, effectiveTo: nil, subject: saved.subject
      )
      list.append(saved)
      await slots.replace(list, cache: app.cache)
      await app.enqueue(method: "POST", path: "api/class-slots", body: body)
    } else {
      guard !Self.isLocal(slot.id), let i = list.firstIndex(where: { $0.id == slot.id }) else { return }
      list[i] = saved
      await slots.replace(list, cache: app.cache)
      await app.enqueue(method: "PATCH", path: "api/class-slots/\(slot.id)", body: body)
    }
    app.remindersChanged()
    await reloadIfSynced(slots, using: app)
  }

  func deleteSlot(_ slot: ClassSlot, using app: AppModel) async {
    guard !Self.isLocal(slot.id) else { return }
    await slots.replace((slots.value ?? []).filter { $0.id != slot.id }, cache: app.cache)
    await app.enqueue(method: "DELETE", path: "api/class-slots/\(slot.id)", body: Empty())
    app.remindersChanged()
  }

  // MARK: Study blocks

  struct BlockBody: Encodable {
    let date: String
    let label: String
    let startTime: String
    let endTime: String
    let subjectId: String?
  }

  func addBlock(label: String, start: String, end: String, subjectId: String?, using app: AppModel) async {
    let resource = blocks
    let block = ScheduleBlock(
      id: Self.localId(), taskId: nil, subjectId: subjectId, label: label,
      date: DayKey.stored(selectedDay) ?? .now, startTime: start, endTime: end, completed: false,
      source: "MANUAL", subject: subjectName(subjectId).map(ScheduleBlock.BlockSubject.init(name:))
    )
    await resource.replace(((resource.value ?? []) + [block]).sorted { $0.startTime < $1.startTime }, cache: app.cache)
    await app.enqueue(
      method: "POST", path: "api/schedule",
      body: BlockBody(date: selectedDay, label: label, startTime: start, endTime: end, subjectId: subjectId)
    )
    await reloadIfSynced(resource, using: app)
  }

  func toggleBlock(_ block: ScheduleBlock, using app: AppModel) async {
    guard !Self.isLocal(block.id) else { return }
    let resource = blocks
    var list = resource.value ?? []
    guard let i = list.firstIndex(where: { $0.id == block.id }) else { return }
    list[i].completed.toggle()
    await resource.replace(list, cache: app.cache)
    struct Body: Encodable { let completed: Bool }
    await app.enqueue(method: "PATCH", path: "api/schedule/\(block.id)", body: Body(completed: list[i].completed))
  }

  func deleteBlock(_ block: ScheduleBlock, using app: AppModel) async {
    guard !Self.isLocal(block.id) else { return }
    let resource = blocks
    await resource.replace((resource.value ?? []).filter { $0.id != block.id }, cache: app.cache)
    await app.enqueue(method: "DELETE", path: "api/schedule/\(block.id)", body: Empty())
  }

  /// "Fill my day": the server places blocks in the day's free gaps. Needs
  /// the network, so it is not queued.
  func generateBlocks(using app: AppModel) async {
    generating = true
    generateError = nil
    defer { generating = false }
    struct Body: Encodable { let date: String }
    do {
      let _: [ScheduleBlock] = try await app.api.send("POST", "api/schedule/generate", body: Body(date: selectedDay))
      await blocks.load(api: app.api, cache: app.cache)
      if blocks.value?.isEmpty ?? true {
        generateError = "No free time left to fill on this day."
      }
    } catch {
      app.handle(error)
      generateError = (error as? APIError)?.userMessage ?? APIError.offline.userMessage
    }
  }

  // MARK: Habits

  struct HabitBody: Encodable {
    let title: String
    let frequencyType: Habit.Frequency
    let daysOfWeek: [Weekday]?
    let timesPerWeek: Int?
  }

  func addHabit(_ habit: Habit, using app: AppModel) async {
    var local = habit
    local = Habit(
      id: Self.localId(), title: habit.title, icon: nil, frequencyType: habit.frequencyType,
      daysOfWeek: habit.frequencyType == .weekdays ? habit.daysOfWeek : [],
      timesPerWeek: habit.frequencyType == .timesPerWeek ? habit.timesPerWeek : nil,
      archived: false, logDates: []
    )
    await habits.replace((habits.value ?? []) + [local], cache: app.cache)
    await app.enqueue(
      method: "POST", path: "api/habits",
      body: HabitBody(
        title: local.title, frequencyType: local.frequencyType,
        daysOfWeek: local.frequencyType == .weekdays ? local.daysOfWeek : nil,
        timesPerWeek: local.timesPerWeek
      )
    )
    await reloadIfSynced(habits, using: app)
  }

  func toggleHabit(_ habit: Habit, on day: String, using app: AppModel) async {
    guard !Self.isLocal(habit.id), var list = habits.value,
          let i = list.firstIndex(where: { $0.id == habit.id }) else { return }
    let done = HabitProgress.isDone(habit, on: day)
    if done { list[i].logDates.removeAll { $0 == day } } else { list[i].logDates.append(day) }
    await habits.replace(list, cache: app.cache)
    await app.enqueue(method: done ? "DELETE" : "POST", path: "api/habits/\(habit.id)/log/\(day)", body: Empty())
  }

  func archiveHabit(_ habit: Habit, using app: AppModel) async {
    guard !Self.isLocal(habit.id) else { return }
    await habits.replace((habits.value ?? []).filter { $0.id != habit.id }, cache: app.cache)
    struct Body: Encodable { let archived: Bool }
    await app.enqueue(method: "PUT", path: "api/habits/\(habit.id)", body: Body(archived: true))
  }

  // MARK: Focus

  func logFocus(minutes: Int, subjectId: String?, using app: AppModel) async {
    guard minutes >= 1 else { return }
    let entry = StudySessionEntry(date: .now, minutes: minutes)
    await sessions.replace((sessions.value ?? []) + [entry], cache: app.cache)
    struct Body: Encodable {
      let minutes: Int
      let subjectId: String?
    }
    await app.enqueue(method: "POST", path: "api/study-sessions", body: Body(minutes: minutes, subjectId: subjectId))
  }

  // MARK: Helpers

  struct Empty: Encodable {}

  /// Online, a queued create has already gone through: fetch the real id.
  private func reloadIfSynced<T>(_ resource: CachedResource<T>, using app: AppModel) async {
    if app.syncStatus.pending == 0 { await resource.load(api: app.api, cache: app.cache) }
  }
}

/// "HH:mm" strings to and from dates for the time pickers.
enum ClockTime {
  static func date(_ hm: String, on base: Date = .now) -> Date {
    let minutes = ClassClock.minutes(hm) ?? 9 * 60
    return Calendar.current.date(bySettingHour: minutes / 60, minute: minutes % 60, second: 0, of: base) ?? base
  }

  static func string(_ date: Date) -> String {
    let c = Calendar.current.dateComponents([.hour, .minute], from: date)
    return String(format: "%02d:%02d", c.hour ?? 0, c.minute ?? 0)
  }
}
