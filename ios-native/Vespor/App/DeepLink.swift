import Foundation

enum AppTab: Hashable {
  case today, plan, subjects, study, me
}

/// `vespor://` links used by push notifications and widgets.
enum DeepLink: Equatable {
  case today
  case plan
  case subject(String)
  case task(String)

  init?(url: URL) {
    guard url.scheme == "vespor", let host = url.host() else { return nil }
    let id = url.pathComponents.filter { $0 != "/" }.first
    switch (host, id) {
    case ("today", _): self = .today
    case ("plan", _): self = .plan
    case let ("subject", id?) where !id.isEmpty: self = .subject(id)
    case let ("task", id?) where !id.isEmpty: self = .task(id)
    default: return nil
    }
  }

  var tab: AppTab {
    switch self {
    case .today, .task: return .today
    case .plan: return .plan
    case .subject: return .subjects
    }
  }
}
