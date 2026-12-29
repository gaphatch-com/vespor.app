import Foundation

/// A row of GET /api/notes.
struct NoteSummary: Codable, Equatable, Identifiable {
  let id: String
  var subjectId: String?
  var title: String
  var pinned: Bool
  var updatedAt: Date
}

/// GET /api/notes/[id].
struct NoteDetail: Codable, Equatable {
  let id: String
  var title: String
  var subjectId: String?
  var pinned: Bool
  var content: JSONValue?
}

/// Any JSON, for content whose shape the app only partly reads.
enum JSONValue: Codable, Equatable {
  case null, bool(Bool), number(Double), string(String), array([JSONValue]), object([String: JSONValue])

  init(from decoder: Decoder) throws {
    let c = try decoder.singleValueContainer()
    if c.decodeNil() { self = .null }
    else if let v = try? c.decode(Bool.self) { self = .bool(v) }
    else if let v = try? c.decode(Double.self) { self = .number(v) }
    else if let v = try? c.decode(String.self) { self = .string(v) }
    else if let v = try? c.decode([JSONValue].self) { self = .array(v) }
    else { self = .object(try c.decode([String: JSONValue].self)) }
  }

  func encode(to encoder: Encoder) throws {
    var c = encoder.singleValueContainer()
    switch self {
    case .null: try c.encodeNil()
    case let .bool(v): try c.encode(v)
    case let .number(v): try c.encode(v)
    case let .string(v): try c.encode(v)
    case let .array(v): try c.encode(v)
    case let .object(v): try c.encode(v)
    }
  }

  subscript(_ key: String) -> JSONValue? {
    if case let .object(o) = self { return o[key] }
    return nil
  }

  var text: String? {
    if case let .string(s) = self { return s }
    return nil
  }

  var items: [JSONValue] {
    if case let .array(a) = self { return a }
    return []
  }
}

/// The stored rich-text document as plain lines and back. "# " is a heading
/// and "- " a list item; everything else is a paragraph.
enum NoteText {
  static func plain(_ doc: JSONValue?) -> String {
    (doc?["content"]?.items ?? []).flatMap(lines).joined(separator: "\n")
  }

  private static func lines(_ node: JSONValue) -> [String] {
    let children = node["content"]?.items ?? []
    switch node["type"]?.text {
    case "heading": return ["# " + inline(children)]
    case "bulletList", "taskList": return children.flatMap { listItem($0, marker: "- ") }
    case "orderedList": return children.enumerated().flatMap { listItem($1, marker: "\($0 + 1). ") }
    case "blockquote": return children.flatMap(lines)
    case "horizontalRule": return ["---"]
    case "codeBlock": return inline(children).components(separatedBy: "\n")
    default: return inline(children).components(separatedBy: "\n")
    }
  }

  private static func listItem(_ item: JSONValue, marker: String) -> [String] {
    let all = (item["content"]?.items ?? []).flatMap(lines)
    guard let first = all.first else { return [marker] }
    return [marker + first] + all.dropFirst()
  }

  private static func inline(_ nodes: [JSONValue]) -> String {
    nodes.map { node in
      if node["type"]?.text == "hardBreak" { return "\n" }
      return node["text"]?.text ?? inline(node["content"]?.items ?? [])
    }.joined()
  }

  static func document(_ text: String) -> JSONValue {
    var blocks: [JSONValue] = []
    var bullets: [JSONValue] = []
    func flush() {
      if !bullets.isEmpty { blocks.append(.object(["type": .string("bulletList"), "content": .array(bullets)])) }
      bullets = []
    }
    for line in text.components(separatedBy: "\n") {
      if line.hasPrefix("- ") {
        bullets.append(.object(["type": .string("listItem"), "content": .array([paragraph(String(line.dropFirst(2)))])]))
        continue
      }
      flush()
      if line.hasPrefix("# ") {
        blocks.append(.object([
          "type": .string("heading"), "attrs": .object(["level": .number(2)]),
          "content": .array(run(String(line.dropFirst(2)))),
        ]))
      } else {
        blocks.append(paragraph(line))
      }
    }
    flush()
    return .object(["type": .string("doc"), "content": .array(blocks)])
  }

  private static func run(_ text: String) -> [JSONValue] {
    text.isEmpty ? [] : [.object(["type": .string("text"), "text": .string(text)])]
  }

  private static func paragraph(_ text: String) -> JSONValue {
    let content = run(text)
    return .object(content.isEmpty ? ["type": .string("paragraph")] : ["type": .string("paragraph"), "content": .array(content)])
  }

  /// True when saving plain lines would drop something: bold, links, images,
  /// tables, checked boxes.
  static func losesFormatting(_ doc: JSONValue?) -> Bool {
    let kept: Set<String> = ["doc", "paragraph", "text", "heading", "bulletList", "listItem", "hardBreak"]
    func rich(_ node: JSONValue) -> Bool {
      if let type = node["type"]?.text, !kept.contains(type) { return true }
      if !(node["marks"]?.items.isEmpty ?? true) { return true }
      return (node["content"]?.items ?? []).contains(where: rich)
    }
    return doc.map(rich) ?? false
  }
}
