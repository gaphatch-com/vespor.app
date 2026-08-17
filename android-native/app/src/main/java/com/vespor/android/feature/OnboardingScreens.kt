package com.vespor.android.feature

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.unit.dp
import com.clerk.api.Clerk
import com.vespor.android.core.ApiClient
import com.vespor.android.core.ApiException
import com.vespor.android.core.Dim
import com.vespor.android.core.GradeScale
import com.vespor.android.core.OnboardingOkResponse
import com.vespor.android.core.OnboardingPayload
import com.vespor.android.core.OnboardingSlot
import com.vespor.android.core.OnboardingSubject
import com.vespor.android.core.OnboardingTerm
import com.vespor.android.core.SerifAccent
import com.vespor.android.core.University
import com.vespor.android.core.Vespor
import com.vespor.android.core.VesporBackground
import com.vespor.android.core.VesporCard
import com.vespor.android.core.VesporType
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// ── Draft ───────────────────────────────────────────────────────────────────

data class DraftSubject(val name: String, val code: String, val creditHours: String)
data class DraftSlot(val subjectIndex: Int, val day: String, val startTime: String, val endTime: String, val room: String)

private data class Draft(
  var step: Int = 0,
  var mode: String = "student",
  var stream: String? = null,
  var search: String = "",
  var universityId: String? = null,
  var universityName: String = "",
  var branch: String = "",
  var batch: String = "",
  var year: Int? = null,
  var gradeScaleId: String? = null,
  var minAttendancePct: Int? = 75,
  var labelType: String = "semester",
  var termNumber: Int = 1,
  var termStart: String = "",
  var termEnd: String = "",
  var termSkipped: Boolean = false,
  var subjects: MutableList<DraftSubject> = mutableListOf(),
  var slots: MutableList<DraftSlot> = mutableListOf(),
)

private val steps = listOf(
  "Mode", "Stream", "College", "Branch", "Year", "Grading", "Term", "Subjects", "Timetable",
)

@Composable
fun OnboardingFlow(onFinished: () -> Unit) {
  val colors = Vespor.colors
  val clerkUser = remember { Clerk.user }
  var draft by remember { mutableStateOf(Draft(termStart = defaultDate(), termEnd = defaultDate(monthsAhead = 5))) }
  var submitting by remember { mutableStateOf(false) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  val scope = rememberCoroutineScope()

  Scaffold(
    containerColor = colors.background,
    topBar = {
      Column(Modifier.fillMaxWidth().padding(top = 12.dp)) {
        androidx.compose.foundation.lazy.LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          items(steps.indices.toList()) { i ->
            TextButton(onClick = { draft = draft.copy(step = i) }) {
              Text("${i + 1} ${steps[i]}", color = if (i == draft.step) colors.primary else colors.mutedForeground, style = VesporType.labelMono(10))
            }
          }
        }
        HorizontalDivider(color = colors.border)
      }
    },
    bottomBar = {
      Column(Modifier.padding(16.dp)) {
        errorMessage?.let {
          Text(it, color = colors.critical, style = VesporType.caption)
          Spacer(Modifier.height(8.dp))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
          if (draft.step > 0) {
            OutlinedButton(onClick = { draft = draft.copy(step = draft.step - 1) }) { Text("Back") }
          }
          Button(
            onClick = {
              if (draft.step == steps.size - 1) {
                submitting = true
                scope.launch {
                  submit(draft, clerkUser?.id, onFinished) { submitting = false; errorMessage = it }
                }
              } else draft = draft.copy(step = draft.step + 1)
            },
            modifier = Modifier.weight(1f),
            enabled = !submitting,
            colors = ButtonDefaults.buttonColors(containerColor = colors.primary, contentColor = colors.primaryForeground),
          ) {
            if (submitting) CircularProgressIndicator(Modifier.size(18.dp), color = colors.primaryForeground)
            else Text(if (draft.step == steps.size - 1) "Finish" else "Next")
          }
        }
      }
    },
  ) { padding ->
    Column(
      Modifier.fillMaxSize().padding(padding).padding(20.dp).verticalScroll(rememberScrollState()),
      verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
      when (draft.step) {
        0 -> ModeStep(draft, onMode = { draft = draft.copy(mode = it) })
        1 -> StreamStep(draft, onStream = { draft = draft.copy(stream = it) })
        2 -> CollegeStep(draft, onDraft = { draft = it })
        3 -> BranchStep(draft, onBranch = { draft = draft.copy(branch = it) })
        4 -> YearStep(draft, onYear = { draft = draft.copy(year = it) })
        5 -> GradingStep(draft, onDraft = { draft = it })
        6 -> TermStep(draft, onDraft = { draft = it })
        7 -> SubjectsStep(draft, onDraft = { draft = it })
        8 -> TimetableStep(draft, onDraft = { draft = it })
      }
    }
  }
}

private suspend fun submit(draft: Draft, userId: String?, onFinished: () -> Unit, onError: (String) -> Unit) {
  val payload = OnboardingPayload(
    mode = draft.mode,
    stream = draft.stream,
    universityId = draft.universityId?.takeIf { it.isNotEmpty() },
    universityName = draft.universityName.ifEmpty { draft.search }.ifEmpty { null },
    branch = draft.branch.ifEmpty { null },
    year = draft.year,
    batch = draft.batch.ifEmpty { null },
    gradeScaleId = draft.gradeScaleId,
    minAttendancePct = draft.minAttendancePct?.toDouble(),
    term = if (draft.termSkipped) null else OnboardingTerm(
      name = draft.labelType.replaceFirstChar { it.uppercase() } + " " + draft.termNumber,
      number = draft.termNumber,
      labelType = draft.labelType,
      startDate = draft.termStart,
      endDate = draft.termEnd,
    ),
    subjects = draft.subjects.filter { it.name.isNotBlank() }.map {
      OnboardingSubject(it.name, it.code.ifEmpty { null }, it.creditHours.toDoubleOrNull()?.let { c -> c.toInt().toDouble() })
    },
    slots = draft.slots.filter { it.subjectIndex < draft.subjects.size }.map {
      OnboardingSlot(it.subjectIndex, it.day, it.startTime, it.endTime, it.room.ifEmpty { null })
    },
  )
  try {
    val ok: OnboardingOkResponse = ApiClient.post("api/onboarding/complete", payload)
    onFinished()
  } catch (e: ApiException) {
    onError(e.message ?: "Something went wrong")
  }
}

private fun defaultDate(monthsAhead: Int = 0): String {
  val cal = java.util.Calendar.getInstance()
  if (monthsAhead > 0) cal.add(java.util.Calendar.MONTH, monthsAhead)
  return "%04d-%02d-%02d".format(cal.get(java.util.Calendar.YEAR), cal.get(java.util.Calendar.MONTH) + 1, cal.get(java.util.Calendar.DAY_OF_MONTH))
}

// ── Steps ───────────────────────────────────────────────────────────────────

@Composable
private fun StepHeader(intro: String, accent: String) {
  Row {
    Text(intro, style = VesporType.title, color = Vespor.colors.foreground)
    SerifAccent(" $accent", size = 24)
  }
}

@Composable
private fun PickRow(title: String, blurb: String, selected: Boolean, onClick: () -> Unit) {
  val colors = Vespor.colors
  Row(
    Modifier.fillMaxWidth().clip(RoundedCornerShape(Dim.radius))
      .background(if (selected) colors.secondary else colors.card)
      .clickable(onClick = onClick)
      .padding(14.dp),
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(10.dp),
  ) {
    Column(Modifier.weight(1f)) {
      Text(title, style = VesporType.headline, color = colors.foreground)
      Text(blurb, style = VesporType.caption, color = colors.mutedForeground)
    }
    if (selected) Text("✓", color = colors.primary, style = VesporType.headline)
  }
}

@Composable
private fun ModeStep(draft: Draft, onMode: (String) -> Unit) {
  Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    StepHeader("How will you use", "Vespor?")
    PickRow("Student", "Track classes, marks & attendance", draft.mode == "student") { onMode("student") }
    PickRow("Teacher", "Coming later — reserved", false) {}
    PickRow("Institution", "Coming later — reserved", false) {}
  }
}

@Composable
private fun StreamStep(draft: Draft, onStream: (String) -> Unit) {
  Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    StepHeader("What's your", "stream?")
    listOf("ENGINEERING" to "Engineering", "MEDICAL" to "Medical", "COMMERCE" to "Commerce", "OTHER" to "Other")
      .forEach { (id, label) ->
        PickRow(label, "Tunes your AI tools and library", draft.stream == id) { onStream(id) }
      }
  }
}

@Composable
private fun CollegeStep(draft: Draft, onDraft: (Draft) -> Unit) {
  var results by remember { mutableStateOf<List<University>>(emptyList()) }
  var searching by remember { mutableStateOf(false) }
  LaunchedEffect(draft.search) {
    val q = draft.search.trim()
    if (q.isEmpty()) { results = emptyList(); return@LaunchedEffect }
    searching = true
    delay(250)
    try {
      results = ApiClient.get("api/universities", mapOf("search" to q))
    } catch (e: Exception) { results = emptyList() }
    searching = false
  }
  Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    StepHeader("Where do you", "study?")
    OutlinedTextField(
      value = draft.search,
      onValueChange = { onDraft(draft.copy(search = it)) },
      placeholder = { Text("Type your college name…") },
      modifier = Modifier.fillMaxWidth(),
      singleLine = true,
    )
    if (searching) CircularProgressIndicator(Modifier.size(20.dp), color = Vespor.colors.primary)
    results.forEach { u ->
      PickRow(u.name, "Tap to pick", draft.universityId == u.id) {
        onDraft(draft.copy(universityId = u.id, universityName = u.name, search = u.name))
      }
    }
  }
}

@Composable
private fun BranchStep(draft: Draft, onBranch: (String) -> Unit) {
  Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    StepHeader("What's your", "branch?")
    OutlinedTextField(
      value = draft.branch,
      onValueChange = onBranch,
      placeholder = { Text("e.g. Computer Science, MBBS, B.Com") },
      modifier = Modifier.fillMaxWidth(),
      singleLine = true,
    )
  }
}

@Composable
private fun YearStep(draft: Draft, onYear: (Int) -> Unit) {
  Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    StepHeader("Which", "year?")
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
      (1..5).forEach { y ->
        val colors = Vespor.colors
        Text(
          "Year $y",
          modifier = Modifier.weight(1f).clip(RoundedCornerShape(Dim.radiusSmall))
            .background(if (draft.year == y) colors.primary else colors.card)
            .clickable { onYear(y) }
            .padding(vertical = 14.dp),
          style = VesporType.headline,
          color = if (draft.year == y) colors.primaryForeground else colors.foreground,
          textAlign = androidx.compose.ui.text.style.TextAlign.Center,
        )
      }
    }
  }
}

@Composable
private fun GradingStep(draft: Draft, onDraft: (Draft) -> Unit) {
  var scales by remember { mutableStateOf<List<GradeScale>>(emptyList()) }
  var loaded by remember { mutableStateOf(false) }
  LaunchedEffect(Unit) {
    try { scales = ApiClient.get("api/grade-scales") } catch (e: Exception) { scales = emptyList() }
    loaded = true
  }
  Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    StepHeader("Grading &", "attendance")
    Text("Optional — you can set this up later.", style = VesporType.caption, color = Vespor.colors.mutedForeground)
    if (loaded && scales.isEmpty()) {
      Text("No grade scales yet — ask your college, or skip.", style = VesporType.caption, color = Vespor.colors.mutedForeground)
    }
    scales.forEach { scale ->
      PickRow(scale.name, "Tap to pick", draft.gradeScaleId == scale.id) { onDraft(draft.copy(gradeScaleId = scale.id)) }
    }
    Row(verticalAlignment = Alignment.CenterVertically) {
      Text("${draft.minAttendancePct ?: 75}% minimum attendance", style = VesporType.display(20), color = Vespor.colors.primary, modifier = Modifier.weight(1f))
      TextButton(onClick = { onDraft(draft.copy(minAttendancePct = ((draft.minAttendancePct ?: 75) - 5).coerceAtLeast(0))) }) { Text("−5") }
      TextButton(onClick = { onDraft(draft.copy(minAttendancePct = ((draft.minAttendancePct ?: 75) + 5).coerceAtMost(100))) }) { Text("+5") }
    }
  }
}

@Composable
private fun TermStep(draft: Draft, onDraft: (Draft) -> Unit) {
  Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    StepHeader("Which", "term?")
    Row(verticalAlignment = Alignment.CenterVertically) {
      Text("Skip — I'll add it later", style = VesporType.body, color = Vespor.colors.foreground, modifier = Modifier.weight(1f))
      androidx.compose.material3.Switch(checked = draft.termSkipped, onCheckedChange = { onDraft(draft.copy(termSkipped = it)) })
    }
    if (!draft.termSkipped) {
      OutlinedTextField(
        value = draft.termStart, onValueChange = { onDraft(draft.copy(termStart = it)) },
        label = { Text("Starts (yyyy-MM-dd)") }, modifier = Modifier.fillMaxWidth(), singleLine = true,
      )
      OutlinedTextField(
        value = draft.termEnd, onValueChange = { onDraft(draft.copy(termEnd = it)) },
        label = { Text("Ends (yyyy-MM-dd)") }, modifier = Modifier.fillMaxWidth(), singleLine = true,
      )
    }
  }
}

@Composable
private fun SubjectsStep(draft: Draft, onDraft: (Draft) -> Unit) {
  var name by remember { mutableStateOf("") }
  var code by remember { mutableStateOf("") }
  var credits by remember { mutableStateOf("") }
  Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    StepHeader("Add your", "subjects")
    Text("${draft.subjects.size}/30 added", style = VesporType.caption, color = Vespor.colors.mutedForeground)
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
      OutlinedTextField(name, { name = it }, placeholder = { Text("Subject name") }, modifier = Modifier.weight(1f), singleLine = true)
      OutlinedTextField(code, { code = it }, placeholder = { Text("Code") }, modifier = Modifier.weight(0.5f), singleLine = true)
      OutlinedTextField(credits, { credits = it }, placeholder = { Text("Cr") }, modifier = Modifier.weight(0.5f), singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal))
      TextButton(onClick = {
        val trimmed = name.trim()
        if (trimmed.isNotEmpty() && draft.subjects.size < 30) {
          onDraft(draft.copy(subjects = (draft.subjects + DraftSubject(trimmed, code.trim(), credits)).toMutableList()))
          name = ""; code = ""; credits = ""
        }
      }) { Text("+") }
    }
    LazyColumn {
      items(draft.subjects.withIndex().toList()) { (i, s) ->
        Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
          Text("${i + 1}. ${s.name}", style = VesporType.body, color = Vespor.colors.foreground, modifier = Modifier.weight(1f))
          TextButton(onClick = {
            val new = draft.subjects.toMutableList().also { it.removeAt(i) }
            onDraft(draft.copy(subjects = new, slots = draft.slots.filter { it.subjectIndex != i }
              .map { it.copy(subjectIndex = if (it.subjectIndex > i) it.subjectIndex - 1 else it.subjectIndex) }.toMutableList()))
          }) { Text("✕") }
        }
      }
    }
  }
}

@Composable
private fun TimetableStep(draft: Draft, onDraft: (Draft) -> Unit) {
  var subjectIndex by remember { mutableIntStateOf(0) }
  var day by remember { mutableStateOf("MON") }
  var startTime by remember { mutableStateOf("09:00") }
  var endTime by remember { mutableStateOf("10:00") }
  var room by remember { mutableStateOf("") }
  var timeError by remember { mutableStateOf<String?>(null) }
  val days = listOf("MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN")

  Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    StepHeader("Your weekly", "timetable")
    if (draft.subjects.isEmpty()) {
      Text("Add subjects in the previous step first.", style = VesporType.caption, color = Vespor.colors.mutedForeground)
    } else {
      Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        (0 until draft.subjects.size).forEach { i ->
          val colors = Vespor.colors
          Text(
            draft.subjects[i].name,
            modifier = Modifier.weight(1f).clip(RoundedCornerShape(Dim.radiusSmall))
              .background(if (subjectIndex == i) colors.primary else colors.card)
              .clickable { subjectIndex = i }
              .padding(8.dp),
            style = VesporType.caption,
            color = if (subjectIndex == i) colors.primaryForeground else colors.foreground,
            maxLines = 1,
          )
        }
      }
      Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedTextField(startTime, { startTime = it }, placeholder = { Text("09:00") }, modifier = Modifier.weight(1f), singleLine = true)
        OutlinedTextField(endTime, { endTime = it }, placeholder = { Text("10:00") }, modifier = Modifier.weight(1f), singleLine = true)
        OutlinedTextField(room, { room = it }, placeholder = { Text("Room") }, modifier = Modifier.weight(1f), singleLine = true)
        TextButton(onClick = {
          val re = Regex("^([01]\\d|2[0-3]):([0-5]\\d)$")
          when {
            !re.matches(startTime) || !re.matches(endTime) -> timeError = "Times must be HH:MM, e.g. 09:00"
            endTime <= startTime -> timeError = "End time must be after start time"
            draft.slots.size >= 80 -> timeError = "80 slots max"
            else -> {
              timeError = null
              onDraft(draft.copy(slots = (draft.slots + DraftSlot(subjectIndex, day, startTime, endTime, room)).toMutableList()))
              room = ""
            }
          }
        }) { Text("+") }
      }
      timeError?.let { Text(it, color = Vespor.colors.critical, style = VesporType.caption) }
      Text("Day: ${days.joinToString(" · ")} — tap a day to add classes for it", style = VesporType.caption, color = Vespor.colors.mutedForeground)
      days.forEach { d ->
        val daySlots = draft.slots.filter { it.day == d }
        if (daySlots.isNotEmpty()) {
          TextButton(onClick = { day = d }) { Text("$d (${daySlots.size} classes)", color = if (day == d) Vespor.colors.primary else Vespor.colors.mutedForeground) }
        }
      }
      LazyColumn {
        items(draft.slots.withIndex().toList()) { (i, s) ->
          Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            val subjectName = draft.subjects.getOrNull(s.subjectIndex)?.name ?: "?"
            Text("${s.day} ${s.startTime}–${s.endTime} $subjectName${if (s.room.isNotEmpty()) " (${s.room})" else ""}",
              style = VesporType.caption, color = Vespor.colors.foreground, modifier = Modifier.weight(1f))
            TextButton(onClick = { onDraft(draft.copy(slots = draft.slots.toMutableList().also { it.removeAt(i) })) }) { Text("✕") }
          }
        }
      }
    }
  }
}
