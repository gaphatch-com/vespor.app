package com.vespor.android.core

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

// DTOs mirroring the API payloads (and ios-native Models.swift). Keep field
// names EXACT — write routes validate with Zod .strict() and an extra field
// is a 400. Unknown keys are ignored on decode; nulls omitted on encode.

// ── User ────────────────────────────────────────────────────────────────────

@Serializable
data class UserMe(
  val id: String,
  val name: String? = null,
  val email: String? = null,
  val plan: String = "FREE",
  val studentProfile: StudentProfile? = null,
  val subscription: Subscription? = null,
  val storageUsed: Double? = null,
)

@Serializable
data class StudentProfile(
  val stream: String? = null,
  val universityId: String? = null,
  val branch: String? = null,
  val year: Int? = null,
  val minAttendancePct: Double? = null,
  val gradeScaleId: String? = null,
)

@Serializable
data class Subscription(val plan: String? = null, val status: String? = null)

// ── Onboarding ──────────────────────────────────────────────────────────────

@Serializable
data class OnboardingPayload(
  val mode: String? = null,
  val stream: String? = null,
  val universityId: String? = null,
  val universityName: String? = null,
  val branch: String? = null,
  val year: Int? = null,
  val batch: String? = null,
  val gradeScaleId: String? = null,
  val minAttendancePct: Double? = null,
  val term: OnboardingTerm? = null,
  val subjects: List<OnboardingSubject> = emptyList(),
  val slots: List<OnboardingSlot> = emptyList(),
)

@Serializable
data class OnboardingTerm(
  val name: String,
  val number: Int,
  val labelType: String,
  val startDate: String,
  val endDate: String,
)

@Serializable
data class OnboardingSubject(val name: String, val code: String? = null, val creditHours: Double? = null)

@Serializable
data class OnboardingSlot(
  val subjectIndex: Int,
  val day: String,
  val startTime: String,
  val endTime: String,
  val room: String? = null,
)

@Serializable
data class University(val id: String, val name: String)

// ── Digest ──────────────────────────────────────────────────────────────────

@Serializable
data class Digest(
  val date: String? = null,
  val name: String? = null,
  val classes: List<DigestClass> = emptyList(),
  val tasks: List<DigestTask> = emptyList(),
  val warnings: List<DigestWarning> = emptyList(),
  val exams: List<DigestExam> = emptyList(),
  val undoneHabits: List<DigestHabit> = emptyList(),
  val unmarkedCount: Int = 0,
  val isEmpty: Boolean = false,
  val headline: String = "",
)

@Serializable
data class DigestHabit(val title: String, val icon: String? = null, val cadence: String? = null)

@Serializable
data class DigestClass(val time: String, val subject: String, val room: String? = null)

@Serializable
data class DigestTask(val title: String, val subject: String? = null, val dueAt: String? = null, val overdue: Boolean = false)

@Serializable
data class DigestWarning(
  val subject: String,
  val percentage: Double,
  val required: Double,
  val sentence: String,
  val state: String,
)

@Serializable
data class DigestExam(val title: String, val subject: String, val inDays: Int)

// ── Subjects ────────────────────────────────────────────────────────────────

@Serializable
data class Subject(
  val id: String,
  val name: String,
  val code: String? = null,
  val color: String? = null,
  val creditHours: Double? = null,
  val internalMaxMarks: Double? = null,
  val externalMaxMarks: Double? = null,
  val minAttendancePct: Double? = null,
  val manualAttendedAdjust: Int? = null,
  val manualTotalAdjust: Int? = null,
  val masteryScore: Double? = null,
  val semesterId: String? = null,
)

@Serializable
data class SubjectCreate(val name: String, val code: String? = null, val color: String? = null, val creditHours: Double? = null)

// ── Attendance ──────────────────────────────────────────────────────────────

@Serializable
data class AttendanceSummaryRow(
  val subjectId: String,
  val subjectName: String,
  val subjectCode: String? = null,
  val color: String? = null,
  val percentage: Double? = null,
  val threshold: Double? = null,
  val total: Int = 0,
  val attended: Int = 0,
  val state: String? = null,
  val isSafe: Boolean = false,
  val canBunk: Int? = null,
  val mustAttend: Int? = null,
  val margin: String = "",
  val carriedAttended: Int = 0,
  val carriedTotal: Int = 0,
)

@Serializable
data class AttendanceMark(
  val subjectId: String,
  val status: String? = null,
  val sessionStatus: String? = null,
  val date: String? = null,
  val slotId: String? = null,
)

@Serializable
data class AttendanceDay(val records: List<AttendanceRecord> = emptyList())

@Serializable
data class AttendanceRecord(
  val id: String,
  val subjectId: String,
  val slotId: String? = null,
  val status: String? = null,
  val sessionStatus: String? = null,
  val date: String = "",
  val startTime: String = "",
  val endTime: String = "",
  val note: String? = null,
)

// ── Tasks ───────────────────────────────────────────────────────────────────

@Serializable
data class TaskItem(
  val id: String,
  val title: String,
  val details: String? = null,
  val dueAt: String? = null,
  val completed: Boolean = false,
  val priority: String? = null,
  val subjectId: String? = null,
  val createdAt: String? = null,
) {
  val overdue: Boolean
    get() = !completed && !dueAt.isNullOrEmpty()
}

@Serializable
data class TaskCreate(
  val title: String,
  val details: String? = null,
  val dueAt: String? = null,
  val priority: String? = null,
  val subjectId: String? = null,
)

@Serializable
data class TaskPatch(
  val completed: Boolean? = null,
  val title: String? = null,
  val details: String? = null,
  val dueAt: String? = null,
  val priority: String? = null,
)

// ── Notes ───────────────────────────────────────────────────────────────────

@Serializable
data class Note(
  val id: String,
  val title: String? = null,
  val content: JsonElement? = null,
  val subjectId: String? = null,
  val pinned: Boolean? = null,
  val tags: List<String>? = null,
  val updatedAt: String? = null,
) {
  /** content is TipTap JSON on web notes, a plain string on native ones. */
  val displayText: String
    get() {
      val c = content ?: return ""
      return if (c.isString) c.contentAsString
      else TipTapText.extract(c)
    }

  val isRichDoc: Boolean
    get() = content != null && !content!!.isString
}

/** Minimal TipTap doc text extraction (paragraph/text nodes only). */
object TipTapText {
  fun extract(node: JsonElement): String {
    val parts = mutableListOf<String>()
    fun walk(n: JsonElement) {
      val obj = n.asJsonObjectOrNull ?: return
      obj["text"]?.contentAsStringOrNull?.let { parts.add(it) }
      obj["content"]?.arrayOrNull?.forEach { walk(it) }
    }
    walk(node)
    return parts.joinToString("\n")
  }
}

private val JsonElement.asJsonObjectOrNull: kotlinx.serialization.json.JsonObject?
  get() = this as? kotlinx.serialization.json.JsonObject

private val JsonElement.contentAsStringOrNull: String?
  get() = (this as? kotlinx.serialization.json.JsonPrimitive)?.let {
    if (it.isString) it.content else null
  }

private val JsonElement.isString: Boolean
  get() = (this as? kotlinx.serialization.json.JsonPrimitive)?.isString == true

private val JsonElement.contentAsString: String
  get() = (this as? kotlinx.serialization.json.JsonPrimitive)?.content ?: ""

private val JsonElement.arrayOrNull: List<JsonElement>?
  get() = (this as? kotlinx.serialization.json.JsonArray)?.toList()

@Serializable
data class NoteCreate(val title: String? = null, val subjectId: String? = null)

@Serializable
data class NotePatch(
  val title: String? = null,
  val content: String? = null,
  val subjectId: String? = null,
  val pinned: Boolean? = null,
  val tags: List<String>? = null,
)

// ── Files ───────────────────────────────────────────────────────────────────

@Serializable
data class FileItem(
  val id: String,
  val name: String,
  val mimeType: String? = null,
  val size: Long = 0,
  val createdAt: String? = null,
  val subjectId: String? = null,
)

@Serializable
data class FilesResponse(val files: List<FileItem> = emptyList(), val used: Double? = null, val limit: Double? = null)

// ── Marks ───────────────────────────────────────────────────────────────────

@Serializable
data class MarksResponse(
  val subjects: List<MarksRow> = emptyList(),
  val cgpa: Double? = null,
  val gradedCredits: Double? = null,
)

@Serializable
data class MarksRow(
  val subject: MarksSubject,
  val assessments: List<Assessment> = emptyList(),
  @SerialName("internal") val internalColumn: MarksColumn,
  @SerialName("external") val externalColumn: MarksColumn,
  val splitEnabled: Boolean = false,
  val totalMarks: Double? = null,
  val totalMax: Double? = null,
  val totalPercent: Double? = null,
  val basisPercent: Double? = null,
  val basis: String? = null,
  val result: SubjectResult? = null,
)

@Serializable
data class MarksSubject(
  val id: String,
  val name: String,
  val code: String? = null,
  val color: String? = null,
  val creditHours: Double? = null,
  val internalMaxMarks: Double? = null,
  val externalMaxMarks: Double? = null,
)

@Serializable
data class Assessment(
  val id: String,
  val title: String,
  val type: String,
  val category: String,
  val maxMarks: Double,
  val marksObtained: Double? = null,
  val scheduledAt: String? = null,
  val dueAt: String? = null,
)

@Serializable
data class MarksColumn(
  val scoredRaw: Double = 0.0,
  val availableRaw: Double = 0.0,
  val marks: Double? = null,
  val max: Double? = null,
  val percent: Double? = null,
  val gradedCount: Int = 0,
)

@Serializable
data class SubjectResult(
  val id: String,
  val gradeLetter: String? = null,
  val gradeValue: Double? = null,
  val creditsSnapshot: Double = 0.0,
  val countsTowardGpa: Boolean = false,
  val scaleId: String? = null,
)

@Serializable
data class AssessmentCreate(
  val subjectId: String,
  val title: String,
  val type: String,
  val category: String,
  val maxMarks: Double,
  val marksObtained: Double? = null,
  val syllabus: String? = null,
  @SerialName("when") val scheduledWhen: String? = null,
)

// ── AI ──────────────────────────────────────────────────────────────────────

@Serializable
data class AiUsage(val used: Int = 0, val limit: Int? = null, val pro: Boolean = false, val aiReady: Boolean = false)

@Serializable
data class FlashcardDeck(val id: String, val title: String, val cardCount: Int? = null, val createdAt: String? = null)

@Serializable
data class FlashcardDeckDetail(
  val id: String,
  val title: String,
  val cardCount: Int? = null,
  val createdAt: String? = null,
  val flashcards: List<Flashcard> = emptyList(),
)

@Serializable
data class Flashcard(val id: String, val front: String, val back: String)

@Serializable
data class QuizSession(
  val id: String,
  val total: Int = 0,
  val score: Int = 0,
  val completed: Boolean = false,
  val questions: List<QuizQuestion> = emptyList(),
)

@Serializable
data class QuizQuestion(
  val id: String,
  val question: String,
  val options: List<String> = emptyList(),
  val correctIndex: Int? = null,
  val selectedIndex: Int? = null,
  val explanation: String? = null,
)

@Serializable
data class QuizSubmitResult(val score: Int = 0, val total: Int = 0)

@Serializable
data class QuizAnswer(val questionId: String, val selectedIndex: Int)

@Serializable
data class QuizSubmit(val answers: List<QuizAnswer> = emptyList())

@Serializable
data class ExplanationResponse(val explanation: Explanation)

@Serializable
data class Explanation(val title: String = "", val summary: String = "", val sections: List<ExplanationSection> = emptyList())

@Serializable
data class ExplanationSection(val heading: String, val body: String)

@Serializable
data class AiGenerate(val sourceText: String, val deckTitle: String? = null, val cardCount: Int? = null, val subjectId: String? = null)

@Serializable
data class QuizGenerate(val sourceText: String, val questionCount: Int? = null, val subjectId: String? = null)

@Serializable
data class ExplainRequest(val topic: String, val level: String? = null)

@Serializable
data class DeckIdResponse(val deckId: String)

@Serializable
data class SessionIdResponse(val sessionId: String)

// ── Community ───────────────────────────────────────────────────────────────

@Serializable
data class CommunityResponse(val files: List<CommunityFile> = emptyList(), val canUpload: Boolean = false)

@Serializable
data class CommunityFile(
  val id: String,
  val title: String,
  val description: String? = null,
  val size: Long = 0,
  val mimeType: String? = null,
  val verified: Boolean = false,
  val downloads: Int = 0,
  val stream: String? = null,
  val createdAt: String? = null,
  val uploader: String? = null,
  val university: String? = null,
  val mine: Boolean = false,
)

@Serializable
data class DownloadResponse(val url: String)

// ── Grade scales ────────────────────────────────────────────────────────────

@Serializable
data class GradeScale(val id: String, val name: String)

// ── AI extras ───────────────────────────────────────────────────────────────

@Serializable
data class TranscribeResponse(val lectureId: String, val title: String, val transcript: String, val segmentCount: Int = 0)

@Serializable
data class PyqPaperSummary(
  val id: String,
  val title: String,
  val year: Int? = null,
  val examType: String = "OTHER",
  val questionCount: Int = 0,
  val createdAt: String? = null,
)

@Serializable
data class PyqPaperDetail(
  val id: String,
  val title: String,
  val year: Int? = null,
  val examType: String = "OTHER",
  val createdAt: String? = null,
  val questions: List<PyqQuestionItem> = emptyList(),
)

@Serializable
data class PyqQuestionItem(
  val id: String,
  val question: String,
  val topic: String? = null,
  val frequency: Int = 1,
  val predicted: Boolean = false,
)

@Serializable
data class PyqGenerateRequest(val subjectId: String, val syllabus: String? = null, val count: Int = 10)

@Serializable
data class PyqPaperIdResponse(val paperId: String)

@Serializable
data class OcrResponse(
  val captureId: String,
  val extractedText: String,
  val noteId: String? = null,
  val deckId: String? = null,
)

@Serializable
data class OnboardingOkResponse(val ok: Boolean = true)
