package com.vespor.android.core

import kotlinx.serialization.KSerializer
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.descriptors.PrimitiveKind
import kotlinx.serialization.descriptors.PrimitiveSerialDescriptor
import kotlinx.serialization.descriptors.SerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder
import java.time.Instant
import java.time.LocalDate
import java.time.OffsetDateTime
import java.time.ZoneOffset

// Serializable models mirroring the JSON returned by the Next.js API routes under
// frontend/src/app/api/*. Unknown keys are ignored by the decoder (see VesporJson),
// so we only declare what the UI needs — matching mobile-native's Codable models.

/** Parses ISO-8601 timestamps (with or without fractional seconds / offset). */
object InstantSerializer : KSerializer<Instant> {
  override val descriptor: SerialDescriptor =
    PrimitiveSerialDescriptor("Instant", PrimitiveKind.STRING)

  override fun serialize(encoder: Encoder, value: Instant) {
    encoder.encodeString(value.toString())
  }

  override fun deserialize(decoder: Decoder): Instant {
    val raw = decoder.decodeString()
    return runCatching { Instant.parse(raw) }
      .recoverCatching { OffsetDateTime.parse(raw).toInstant() }
      .recoverCatching { LocalDate.parse(raw).atStartOfDay().toInstant(ZoneOffset.UTC) }
      .getOrElse { Instant.EPOCH }
  }
}

// MARK: - User / profile / subscription

@Serializable
data class CurrentUser(
  val id: String,
  val email: String = "",
  val name: String? = null,
  val avatarUrl: String? = null,
  val storageUsed: Double? = null,
  val studentProfile: StudentProfile? = null,
  val subscription: Subscription? = null,
) {
  val displayName: String
    get() = name?.takeUnless { it.isEmpty() }
      ?: email.substringBefore('@').takeUnless { it.isEmpty() }
      ?: email

  val isPro: Boolean get() = subscription?.plan?.uppercase() == "PRO"
}

@Serializable
data class StudentProfile(
  val stream: String? = null,
  val branch: String? = null,
  val year: Int? = null,
)

@Serializable
data class Subscription(
  val plan: String = "FREE",
  val status: String = "",
)

enum class StudentStream(val raw: String, val label: String) {
  ENGINEERING("ENGINEERING", "Engineering"),
  MEDICAL("MEDICAL", "Medical"),
  COMMERCE("COMMERCE", "Commerce"),
  OTHER("OTHER", "Other");

  companion object {
    fun fromRaw(raw: String?): StudentStream? = entries.firstOrNull { it.raw == raw }
  }
}

// MARK: - Subject

@Serializable
data class Subject(
  val id: String,
  val name: String,
  val code: String? = null,
  val color: String? = null,
  val creditHours: Int? = null,
  val masteryScore: Double = 0.0,
  @Serializable(with = InstantSerializer::class) val createdAt: Instant = Instant.EPOCH,
  @Serializable(with = InstantSerializer::class) val updatedAt: Instant = Instant.EPOCH,
) {
  val initials: String
    get() {
      val letters = name.split(" ").take(2).mapNotNull { it.firstOrNull()?.toString() }.joinToString("")
      return letters.ifEmpty { "S" }.uppercase()
    }
}

// MARK: - Note

@Serializable
data class Note(
  val id: String,
  val title: String,
  val subjectId: String? = null,
  val pinned: Boolean = false,
  val tags: List<String> = emptyList(),
  @Serializable(with = InstantSerializer::class) val updatedAt: Instant = Instant.EPOCH,
)

// MARK: - Task

enum class TaskPriority(val raw: String) {
  LOW("LOW"), MEDIUM("MEDIUM"), HIGH("HIGH");

  val label: String get() = raw.lowercase().replaceFirstChar { it.uppercase() }
}

@Serializable
data class TaskItem(
  val id: String,
  val title: String,
  val details: String? = null,
  @Serializable(with = InstantSerializer::class) val dueAt: Instant? = null,
  val priority: TaskPriority = TaskPriority.MEDIUM,
  val completed: Boolean = false,
  val subjectId: String? = null,
  @Serializable(with = InstantSerializer::class) val createdAt: Instant = Instant.EPOCH,
)

// MARK: - Attendance

enum class AttendanceStatus(val raw: String) {
  PRESENT("PRESENT"), ABSENT("ABSENT"), LATE("LATE");

  val label: String get() = raw.lowercase().replaceFirstChar { it.uppercase() }

  /** PRESENT and LATE both count as attended (matches bunk-calculator.ts). */
  val countsAsAttended: Boolean get() = this != ABSENT
}

@Serializable
data class AttendanceRecord(
  val id: String,
  val subjectId: String = "",
  val status: AttendanceStatus,
  @Serializable(with = InstantSerializer::class) val date: Instant = Instant.EPOCH,
  val note: String? = null,
)

@Serializable
data class AttendanceResponse(
  val records: List<AttendanceRecord> = emptyList(),
  val threshold: Double = 75.0,
)

// MARK: - Request bodies (POST/PUT). Nulls are omitted by VesporJson.

@Serializable
data class CreateSubjectBody(
  val name: String,
  val code: String? = null,
  val creditHours: Int? = null,
  val color: String? = null,
)

@Serializable
data class CreateTaskBody(
  val title: String,
  val details: String? = null,
  val dueAt: String? = null,
  val priority: String,
  val subjectId: String? = null,
)

@Serializable
data class ToggleTaskBody(val completed: Boolean)

@Serializable
data class CreateNoteBody(
  val title: String,
  val subjectId: String? = null,
)

@Serializable
data class MarkAttendanceBody(
  val subjectId: String,
  val status: String,
  val date: String,
)
