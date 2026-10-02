import Foundation

// MARK: - AI explain

/// POST /api/ai/explain. Ephemeral: the server does not store it.
struct ExplainResponse: Decodable {
  let explanation: Explanation
}

struct Explanation: Codable, Equatable {
  struct Section: Codable, Equatable, Hashable {
    let heading: String
    let body: String
  }

  struct Term: Codable, Equatable, Hashable {
    let term: String
    let definition: String
  }

  let title: String
  let summary: String
  let sections: [Section]
  let analogy: String
  let keyTerms: [Term]
}

// MARK: - Flashcards

/// GET /api/flashcards.
struct Deck: Codable, Equatable, Identifiable {
  let id: String
  let title: String
  let cardCount: Int
  let createdAt: Date
}

/// GET /api/flashcards/{id}.
struct DeckDetail: Codable, Equatable {
  struct Card: Codable, Equatable, Identifiable {
    let id: String
    let front: String
    let back: String
  }

  let id: String
  let title: String
  let flashcards: [Card]
}

/// GET /api/flashcards/review: cards due today across every deck.
struct DueCard: Codable, Equatable, Identifiable {
  let id: String
  let front: String
  let back: String
  let deckId: String
  let deckTitle: String?
}

/// One card in a review session, from a deck or from the due list.
struct ReviewCard: Equatable, Identifiable {
  let id: String
  let front: String
  let back: String
  let deckTitle: String?
}

/// How well a card was remembered. The raw value is the SM-2 grade
/// POST /api/flashcards/{id}/review expects.
enum RecallGrade: Int, CaseIterable {
  case again = 1, hard = 3, good = 4, easy = 5

  var label: String {
    switch self {
    case .again: return "Again"
    case .hard: return "Hard"
    case .good: return "Good"
    case .easy: return "Easy"
    }
  }
}

/// A review session: "again" sends a card to the back to see it once more;
/// anything else clears it.
struct ReviewQueue {
  private var queue: [ReviewCard]
  private let total: Int
  private(set) var reviewed = 0
  private(set) var remembered = 0
  private var cleared = Set<String>()

  init(_ cards: [ReviewCard]) {
    queue = cards
    total = cards.count
  }

  var current: ReviewCard? { queue.first }
  var isDone: Bool { queue.isEmpty }
  var remaining: Int { queue.count }
  var progress: Double { total == 0 ? 1 : Double(cleared.count) / Double(total) }

  /// Grades the current card and returns the SM-2 grade to send.
  @discardableResult
  mutating func grade(_ grade: RecallGrade) -> Int {
    guard let card = queue.first else { return grade.rawValue }
    queue.removeFirst()
    reviewed += 1
    if grade == .again {
      queue.append(card)
    } else {
      cleared.insert(card.id)
      remembered += 1
    }
    return grade.rawValue
  }
}

// MARK: - Quiz

/// GET /api/quiz/{id}. Answers come back only once the quiz is submitted.
struct QuizSession: Codable, Equatable {
  struct Question: Codable, Equatable, Identifiable {
    let id: String
    let question: String
    let options: [String]
    let correctIndex: Int?
    let selectedIndex: Int?
    let explanation: String?

    var isCorrect: Bool? {
      guard let correctIndex else { return nil }
      return selectedIndex == correctIndex
    }
  }

  let id: String
  let total: Int
  let score: Int?
  let completed: Bool
  let questions: [Question]
}

// MARK: - Usage

/// GET /api/ai/usage. `limit` is null on Student Pro.
struct AIUsage: Codable, Equatable {
  let used: Int
  let limit: Int?
  let pro: Bool
  let aiReady: Bool

  var remaining: Int? { limit.map { max(0, $0 - used) } }

  var summary: String {
    guard let limit, let remaining else { return "Unlimited AI with Student Pro" }
    return "\(remaining) of \(limit) AI generations left today"
  }
}

// MARK: - Past papers

/// GET /api/pyq/papers.
struct PyqPaper: Codable, Equatable, Identifiable {
  let id: String
  let title: String
  let year: Int?
  let examType: String?
  let questionCount: Int
  let createdAt: Date
}

/// GET /api/pyq/papers/{id}.
struct PyqPaperDetail: Codable, Equatable {
  struct Question: Codable, Equatable, Identifiable {
    let id: String
    let question: String
    let topic: String?
    let frequency: Int
    let predicted: Bool
  }

  let id: String
  let title: String
  let year: Int?
  let examType: String?
  let questions: [Question]
}

// MARK: - Community library

/// GET /api/community.
struct CommunityList: Codable, Equatable {
  let files: [CommunityFile]
  let canUpload: Bool
}

struct CommunityFile: Codable, Equatable, Identifiable {
  let id: String
  let title: String
  let description: String?
  let size: Int
  let mimeType: String
  let verified: Bool
  let downloads: Int
  let stream: String?
  let createdAt: Date
  let uploader: String
  let university: String?
  let mine: Bool

  var sizeText: String {
    ByteCountFormatter.string(fromByteCount: Int64(size), countStyle: .binary)
      .replacingOccurrences(of: "KiB", with: "KB")
      .replacingOccurrences(of: "MiB", with: "MB")
  }

  var kindLabel: String {
    if mimeType == "application/pdf" { return "PDF" }
    if mimeType.hasPrefix("image/") { return "Image" }
    if mimeType.contains("presentation") { return "Slides" }
    if mimeType.contains("word") { return "Document" }
    return "File"
  }
}
