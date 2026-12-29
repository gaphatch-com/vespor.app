import XCTest
@testable import Vespor

// MARK: - Error mapping

final class APIErrorTests: XCTestCase {
  private func map(_ status: Int, _ body: String, retryAfter: String? = nil) -> APIError {
    APIError.from(status: status, body: Data(body.utf8), retryAfter: retryAfter)
  }

  func testMapsTheServerContract() {
    XCTAssertEqual(map(401, #"{"error":"Unauthorized"}"#), .unauthorized)
    XCTAssertEqual(map(403, #"{"error":"launch_gate"}"#), .launchGate)
    XCTAssertEqual(map(403, #"{"error":"pro_required","message":"x"}"#), .proRequired)
    XCTAssertEqual(map(429, #"{"error":"slow"}"#, retryAfter: "5"), .rateLimited(retryAfter: 5))
    XCTAssertEqual(map(503, #"{"error":"Service not configured"}"#), .notConfigured)
    XCTAssertEqual(
      map(404, #"{"error":"Subject not found"}"#),
      .server(status: 404, message: "Subject not found")
    )
    XCTAssertEqual(map(500, "<html>"), .server(status: 500, message: nil))
  }

  func testMessagesAreHumanAndNeverEmpty() {
    let all: [APIError] = [
      .unauthorized, .launchGate, .proRequired, .rateLimited(retryAfter: 5),
      .rateLimited(retryAfter: nil), .notConfigured, .offline,
      .server(status: 500, message: nil), .server(status: 404, message: "Subject not found"),
      .decoding, .notModified,
    ]
    for e in all {
      let text = e.userMessage
      XCTAssertFalse(text.isEmpty, "\(e)")
      XCTAssertFalse(text.lowercased().hasPrefix("error"), "\(e)")
    }
    XCTAssertEqual(APIError.server(status: 404, message: "Subject not found").userMessage, "Subject not found")
  }

  func testCancelledRequestsAreNotFailures() {
    XCTAssertEqual(APIError.from(URLError(.cancelled)), .cancelled)
  }

  func testOfflineURLErrorsMapToOffline() {
    XCTAssertEqual(APIError.from(URLError(.notConnectedToInternet)), .offline)
    XCTAssertEqual(APIError.from(URLError(.timedOut)), .offline)
    XCTAssertEqual(APIError.from(URLError(.cannotConnectToHost)), .offline)
  }
}

// MARK: - Client behavior against a stubbed network

final class StubProtocol: URLProtocol {
  /// Called for every request; returns status, headers, body.
  nonisolated(unsafe) static var handler: ((URLRequest) -> (Int, [String: String], Data))?
  nonisolated(unsafe) static var requests: [URLRequest] = []

  override class func canInit(with request: URLRequest) -> Bool { true }
  override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
  override func startLoading() {
    Self.requests.append(request)
    let (status, headers, body) = Self.handler!(request)
    let response = HTTPURLResponse(
      url: request.url!, statusCode: status, httpVersion: nil, headerFields: headers
    )!
    client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
    client?.urlProtocol(self, didLoad: body)
    client?.urlProtocolDidFinishLoading(self)
  }
  override func stopLoading() {}
}

final class CountingTokenProvider: TokenProvider, @unchecked Sendable {
  var calls: [Bool] = []
  func token(forceRefresh: Bool) async throws -> String? {
    calls.append(forceRefresh)
    return forceRefresh ? "fresh" : "stale"
  }
}

struct Item: Codable, Equatable { let id: String }

final class APIClientTests: XCTestCase {
  private var tokens: CountingTokenProvider!
  private var client: APIClient!

  override func setUp() {
    StubProtocol.requests = []
    tokens = CountingTokenProvider()
    let config = URLSessionConfiguration.ephemeral
    config.protocolClasses = [StubProtocol.self]
    client = APIClient(
      baseURL: URL(string: "http://api.test")!,
      tokenProvider: tokens,
      session: URLSession(configuration: config)
    )
  }

  func testSendsBearerTokenAndDecodes() async throws {
    StubProtocol.handler = { _ in (200, [:], Data(#"{"id":"a"}"#.utf8)) }
    let item: Item = try await client.get("api/things")
    XCTAssertEqual(item, Item(id: "a"))
    XCTAssertEqual(StubProtocol.requests.first?.value(forHTTPHeaderField: "Authorization"), "Bearer stale")
    XCTAssertEqual(StubProtocol.requests.first?.url?.absoluteString, "http://api.test/api/things")
    XCTAssertEqual(StubProtocol.requests.first?.cachePolicy, .reloadIgnoringLocalCacheData)
  }

  func testRefreshesTheTokenOnceOn401() async throws {
    StubProtocol.handler = { req in
      req.value(forHTTPHeaderField: "Authorization") == "Bearer fresh"
        ? (200, [:], Data(#"{"id":"b"}"#.utf8))
        : (401, [:], Data(#"{"error":"Unauthorized"}"#.utf8))
    }
    let item: Item = try await client.get("api/things")
    XCTAssertEqual(item.id, "b")
    XCTAssertEqual(tokens.calls, [false, true])
    XCTAssertEqual(StubProtocol.requests.count, 2)
  }

  func testGivesUpAfterOneRefresh() async {
    StubProtocol.handler = { _ in (401, [:], Data(#"{"error":"Unauthorized"}"#.utf8)) }
    do {
      let _: Item = try await client.get("api/things")
      XCTFail("expected unauthorized")
    } catch {
      XCTAssertEqual(error as? APIError, .unauthorized)
      XCTAssertEqual(StubProtocol.requests.count, 2)
    }
  }

  func testSurfacesLaunchGate() async {
    StubProtocol.handler = { _ in (403, [:], Data(#"{"error":"launch_gate"}"#.utf8)) }
    do {
      let _: Item = try await client.get("api/things")
      XCTFail("expected launch gate")
    } catch {
      XCTAssertEqual(error as? APIError, .launchGate)
    }
  }

  func testConditionalGetSendsETagAndHandles304() async throws {
    StubProtocol.handler = { req in
      req.value(forHTTPHeaderField: "If-None-Match") == "\"v1\""
        ? (304, ["ETag": "\"v1\""], Data())
        : (200, ["ETag": "\"v1\""], Data(#"{"id":"c"}"#.utf8))
    }
    let first: Conditional<Item> = try await client.getConditional("api/w", etag: nil)
    guard case let .fresh(item, etag) = first else { return XCTFail("expected fresh") }
    XCTAssertEqual(item.id, "c")
    XCTAssertEqual(etag, "\"v1\"")

    let second: Conditional<Item> = try await client.getConditional("api/w", etag: etag)
    guard case .notModified = second else { return XCTFail("expected notModified") }
  }

  func testSendRawForwardsBodyAndIdempotencyKey() async throws {
    StubProtocol.handler = { _ in (200, [:], Data(#"{"ok":true}"#.utf8)) }
    let data = try await client.sendRaw(
      method: "PUT", path: "api/tasks/t1", body: Data(#"{"completed":true}"#.utf8),
      idempotencyKey: "key-12345678"
    )
    let req = StubProtocol.requests.last!
    XCTAssertEqual(req.httpMethod, "PUT")
    XCTAssertEqual(req.value(forHTTPHeaderField: "Idempotency-Key"), "key-12345678")
    XCTAssertEqual(req.value(forHTTPHeaderField: "Content-Type"), "application/json")
    XCTAssertEqual(String(data: data, encoding: .utf8), #"{"ok":true}"#)
  }

  func testNoTokenMeansNoAuthorizationHeader() async throws {
    let config = URLSessionConfiguration.ephemeral
    config.protocolClasses = [StubProtocol.self]
    let anon = APIClient(
      baseURL: URL(string: "http://api.test")!,
      tokenProvider: NoTokenProvider(),
      session: URLSession(configuration: config)
    )
    StubProtocol.handler = { _ in (200, [:], Data(#"{"id":"d"}"#.utf8)) }
    let _: Item = try await anon.get("api/things")
    XCTAssertNil(StubProtocol.requests.last?.value(forHTTPHeaderField: "Authorization"))
  }
}

struct NoTokenProvider: TokenProvider {
  func token(forceRefresh: Bool) async throws -> String? { nil }
}

// MARK: - Widget payload

final class WidgetDecodingTests: XCTestCase {
  /// Copied from a live GET /api/widget/today response (2026-09-30).
  static let fixture = #"""
  {"date":"2026-09-30","nextClass":{"id":"cmunrucyb0019a7viwer0kjf6","startTime":"13:16","endTime":"14:16","subject":"Widget Subject","subjectId":"sub1","room":"B204"},"classes":[{"id":"cmunrucyb0019a7viwer0kjf6","startTime":"13:16","endTime":"14:16","subject":"Widget Subject","subjectId":"sub1","room":"B204"}],"margins":[{"subject":"Widget Subject","sentence":"No attendance requirement set","state":"none"}],"tasks":[{"id":"cmunrud0m001ca7vi9ni3351m","title":"Due soon","dueAt":"2026-09-30T10:16:08.347Z","overdue":false}]}
  """#

  func testDecodesTheLivePayload() throws {
    let today = try APIClient.decoder.decode(WidgetToday.self, from: Data(Self.fixture.utf8))
    XCTAssertEqual(today.date, "2026-09-30")
    XCTAssertEqual(today.nextClass?.room, "B204")
    XCTAssertEqual(today.classes.count, 1)
    XCTAssertEqual(today.margins.first?.state, .neutral)
    XCTAssertEqual(today.tasks.first?.overdue, false)
    XCTAssertEqual(
      today.tasks.first?.dueAt.timeIntervalSince1970 ?? 0,
      1_790_763_368.347,
      accuracy: 0.01
    )
  }

  func testDecodesAnEmptyDay() throws {
    let json = #"{"date":"2026-10-04","nextClass":null,"classes":[],"margins":[],"tasks":[]}"#
    let today = try APIClient.decoder.decode(WidgetToday.self, from: Data(json.utf8))
    XCTAssertNil(today.nextClass)
    XCTAssertTrue(today.isEmpty)
  }

  func testUnknownMarginStateDoesNotBreakDecoding() throws {
    let json = #"{"date":"d","nextClass":null,"classes":[],"margins":[{"subject":"s","sentence":"x","state":"brand-new"}],"tasks":[]}"#
    let today = try APIClient.decoder.decode(WidgetToday.self, from: Data(json.utf8))
    XCTAssertEqual(today.margins.first?.state, .neutral)
  }
}

// MARK: - Deep links

final class DeepLinkTests: XCTestCase {
  func testParsesKnownRoutes() {
    XCTAssertEqual(DeepLink(url: URL(string: "vespor://today")!), .today)
    XCTAssertEqual(DeepLink(url: URL(string: "vespor://plan")!), .plan)
    XCTAssertEqual(DeepLink(url: URL(string: "vespor://subject/abc123")!), .subject("abc123"))
    XCTAssertEqual(DeepLink(url: URL(string: "vespor://task/t1")!), .task("t1"))
  }

  func testRejectsUnknownOrForeignLinks() {
    XCTAssertNil(DeepLink(url: URL(string: "vespor://nope")!))
    XCTAssertNil(DeepLink(url: URL(string: "vespor://subject/")!))
    XCTAssertNil(DeepLink(url: URL(string: "https://vespor.app/today")!))
  }

  func testMapsToTabs() {
    XCTAssertEqual(DeepLink.today.tab, .today)
    XCTAssertEqual(DeepLink.plan.tab, .plan)
    XCTAssertEqual(DeepLink.subject("x").tab, .subjects)
    XCTAssertEqual(DeepLink.task("x").tab, .today)
  }
}

/// A notification tapped while the app was closed arrives before the app has
/// wired its handler; the link must wait, not vanish.
final class NotificationRouterTests: XCTestCase {
  @MainActor
  func testALinkTappedBeforeTheHandlerExistsIsDeliveredOnceItDoes() {
    let router = NotificationRouter()
    router.deliver(.subject("s1"))
    var opened: [DeepLink] = []
    router.open = { opened.append($0) }
    XCTAssertEqual(opened, [.subject("s1")])
    router.open = { opened.append($0) }
    XCTAssertEqual(opened, [.subject("s1")], "delivered once, not again on rewiring")
  }

  @MainActor
  func testALinkAfterTheHandlerExistsGoesStraightThrough() {
    let router = NotificationRouter()
    var opened: [DeepLink] = []
    router.open = { opened.append($0) }
    router.deliver(.plan)
    XCTAssertEqual(opened, [.plan])
  }

  func testPayloadLinksAreReadFromLinkOrAWebURL() {
    XCTAssertEqual(NotificationRouter.link(from: ["link": "vespor://task/t9"]), .task("t9"))
    XCTAssertEqual(NotificationRouter.link(from: ["url": "/subjects/s2"]), .subject("s2"))
    XCTAssertEqual(NotificationRouter.link(from: ["url": "/digest"]), .today)
    XCTAssertNil(NotificationRouter.link(from: [:]))
  }
}
