import XCTest
@testable import Vespor

final class StudyDecodingTests: XCTestCase {
  private func decode<T: Decodable>(_ type: T.Type, _ json: String) throws -> T {
    try APIClient.decoder.decode(T.self, from: Data(json.utf8))
  }

  func testDecodesAnExplanation() throws {
    let json = #"{"explanation":{"title":"Stacks","summary":"Last in, first out.","sections":[{"heading":"Push and pop","body":"Add on top, take from top."}],"analogy":"A pile of plates.","keyTerms":[{"term":"LIFO","definition":"Last in, first out"}]}}"#
    let e = try decode(ExplainResponse.self, json).explanation
    XCTAssertEqual(e.title, "Stacks")
    XCTAssertEqual(e.sections.first?.heading, "Push and pop")
    XCTAssertEqual(e.keyTerms.first?.term, "LIFO")
  }

  func testDecodesDecksADeckAndDueCards() throws {
    let decks = try decode([Deck].self, #"[{"id":"d1","title":"DS basics","cardCount":12,"createdAt":"2026-09-30T10:00:00.000Z"}]"#)
    XCTAssertEqual(decks.first?.cardCount, 12)
    let deck = try decode(DeckDetail.self, #"{"id":"d1","title":"DS basics","cardCount":2,"userId":"u","createdAt":"2026-09-30T10:00:00.000Z","flashcards":[{"id":"c1","front":"Q","back":"A"}]}"#)
    XCTAssertEqual(deck.flashcards.first?.back, "A")
    // Real shape, copied from the local server (2026-10-02).
    let due = try decode([DueCard].self, #"[{"id":"c1","front":"Q","back":"A","deckId":"d1","ease":2.5,"intervalDays":0,"reps":0,"dueDate":"2026-10-01T14:27:06.475Z","deckTitle":"DS basics"}]"#)
    XCTAssertEqual(due.first?.deckTitle, "DS basics")
  }

  func testDecodesAQuizBeforeAndAfterSubmitting() throws {
    let open = try decode(QuizSession.self, #"{"id":"q1","total":2,"score":null,"completed":false,"questions":[{"id":"a","question":"2+2?","options":["3","4"]}]}"#)
    XCTAssertFalse(open.completed)
    XCTAssertNil(open.questions[0].correctIndex)
    let done = try decode(QuizSession.self, #"{"id":"q1","total":2,"score":1,"completed":true,"questions":[{"id":"a","question":"2+2?","options":["3","4"],"correctIndex":1,"selectedIndex":0,"explanation":"Two and two make four."}]}"#)
    XCTAssertEqual(done.questions[0].correctIndex, 1)
    XCTAssertEqual(done.questions[0].isCorrect, false)
  }

  func testDecodesUsageForFreeAndPro() throws {
    let free = try decode(AIUsage.self, #"{"used":1,"limit":3,"pro":false,"aiReady":true}"#)
    XCTAssertEqual(free.remaining, 2)
    XCTAssertEqual(free.summary, "2 of 3 AI generations left today")
    let pro = try decode(AIUsage.self, #"{"used":9,"limit":null,"pro":true,"aiReady":true}"#)
    XCTAssertNil(pro.remaining)
    XCTAssertEqual(pro.summary, "Unlimited AI with Student Pro")
  }

  func testDecodesPapersAndCommunity() throws {
    let papers = try decode([PyqPaper].self, #"[{"id":"p1","title":"DS predicted","year":2026,"examType":"PREDICTED","questionCount":8,"createdAt":"2026-09-30T10:00:00.000Z"}]"#)
    XCTAssertEqual(papers.first?.questionCount, 8)
    let paper = try decode(PyqPaperDetail.self, #"{"id":"p1","title":"DS","year":null,"examType":null,"createdAt":"2026-09-30T10:00:00.000Z","questions":[{"id":"x","question":"Explain AVL rotation","topic":"Trees","frequency":3,"predicted":true}]}"#)
    XCTAssertEqual(paper.questions.first?.topic, "Trees")
    let lib = try decode(CommunityList.self, #"{"files":[{"id":"f1","title":"OS notes","description":null,"size":204800,"mimeType":"application/pdf","verified":true,"downloads":12,"stream":"ENGINEERING","createdAt":"2026-09-30T10:00:00.000Z","uploader":"Asha","university":"VTU","mine":false}],"canUpload":false}"#)
    XCTAssertEqual(lib.files.first?.sizeText, "200 KB")
    XCTAssertFalse(lib.canUpload)
  }
}

final class ReviewQueueTests: XCTestCase {
  private let cards = [
    ReviewCard(id: "1", front: "a", back: "A", deckTitle: nil),
    ReviewCard(id: "2", front: "b", back: "B", deckTitle: nil),
  ]

  func testGoodRemovesTheCardAndAgainSendsItToTheBack() {
    var q = ReviewQueue(cards)
    XCTAssertEqual(q.current?.id, "1")
    XCTAssertEqual(q.grade(.again), 1)
    XCTAssertEqual(q.current?.id, "2")
    XCTAssertEqual(q.grade(.good), 4)
    XCTAssertEqual(q.current?.id, "1", "the card marked again comes back")
    XCTAssertEqual(q.grade(.easy), 5)
    XCTAssertTrue(q.isDone)
    XCTAssertEqual(q.reviewed, 3)
    XCTAssertEqual(q.remembered, 2)
  }

  func testProgressCountsDistinctCardsCleared() {
    var q = ReviewQueue(cards)
    XCTAssertEqual(q.progress, 0)
    _ = q.grade(.hard)
    XCTAssertEqual(q.progress, 0.5)
  }

  func testAnEmptyQueueIsDone() {
    XCTAssertTrue(ReviewQueue([]).isDone)
  }
}
