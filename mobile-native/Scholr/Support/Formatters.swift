import Foundation

enum Fmt {
  /// "Jul 8", "Jul 8, 2025" if not this year.
  static func mediumDate(_ date: Date) -> String {
    let cal = Calendar.current
    let f = DateFormatter()
    f.dateFormat = cal.isDate(date, equalTo: Date(), toGranularity: .year) ? "MMM d" : "MMM d, yyyy"
    return f.string(from: date)
  }

  /// Relative-ish due label: "Today", "Tomorrow", "Overdue", or a date.
  static func dueLabel(_ date: Date) -> String {
    let cal = Calendar.current
    if cal.isDateInToday(date) { return "Today" }
    if cal.isDateInTomorrow(date) { return "Tomorrow" }
    if cal.isDateInYesterday(date) { return "Yesterday" }
    if date < Date() { return "Overdue · \(mediumDate(date))" }
    return mediumDate(date)
  }

  static func percent(_ value: Double, decimals: Int = 0) -> String {
    String(format: "%.\(decimals)f%%", value)
  }

  static func bytes(_ value: Double) -> String {
    let f = ByteCountFormatter()
    f.allowedUnits = [.useMB, .useGB]
    f.countStyle = .binary
    return f.string(fromByteCount: Int64(value))
  }

  private static let ymd: DateFormatter = {
    let f = DateFormatter()
    f.dateFormat = "yyyy-MM-dd"
    f.timeZone = TimeZone(identifier: "UTC")
    return f
  }()

  /// yyyy-MM-dd for the attendance API `date` field.
  static func ymdString(_ date: Date) -> String { ymd.string(from: date) }
}
