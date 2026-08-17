package com.vespor.android.feature

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.MailOutline
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import com.vespor.android.core.ApiClient
import com.vespor.android.core.Dim
import com.vespor.android.core.ApiException
import com.vespor.android.core.AttendanceDay
import com.vespor.android.core.AttendanceMark
import com.vespor.android.core.AttendanceRecord
import com.vespor.android.core.AttendanceSummaryRow
import com.vespor.android.core.Subject
import com.vespor.android.core.TaskItem
import com.vespor.android.core.TaskPatch
import com.vespor.android.core.Vespor
import com.vespor.android.core.VesporBackground
import com.vespor.android.core.VesporCard
import com.vespor.android.core.VesporType
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope

/** The Today screen — verdict gauge, today's classes with inline marking,
 *  open-task checklist, attendance warnings. Digest is one tap away. */
@Composable
fun TodayScreen() {
  val colors = Vespor.colors
  val scope = androidx.compose.runtime.rememberCoroutineScope()
  var day by remember { mutableStateOf<AttendanceDay?>(null) }
  var tasks by remember { mutableStateOf<List<TaskItem>>(emptyList()) }
  var summary by remember { mutableStateOf<List<AttendanceSummaryRow>>(emptyList()) }
  var subjects by remember { mutableStateOf<List<Subject>>(emptyList()) }
  var loading by remember { mutableStateOf(true) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var showDigest by remember { mutableStateOf(false) }
  var showScreen by remember { mutableStateOf<String?>(null) }

  suspend fun load() = coroutineScope {
    loading = true
    try {
      val d = async { ApiClient.get<AttendanceDay>("api/attendance/day", mapOf("date" to localDate())) }
      val t = async { ApiClient.get<List<TaskItem>>("api/tasks") }
      val s = async { ApiClient.get<List<AttendanceSummaryRow>>("api/attendance/summary") }
      val u = async { ApiClient.get<List<Subject>>("api/subjects") }
      day = d.await(); tasks = t.await(); summary = s.await(); subjects = u.await()
      errorMessage = null
    } catch (e: ApiException) { errorMessage = e.message }
    loading = false
  }

  androidx.compose.runtime.LaunchedEffect(Unit) { load() }

  when (showScreen) {
    "notes" -> { NotesScreen(onBack = { showScreen = null }); return }
    "files" -> { FilesScreen(onBack = { showScreen = null }); return }
    "tasks" -> { TasksScreen(onBack = { showScreen = null }); return }
    "attendance" -> { AttendanceScreen(onBack = { showScreen = null }); return }
    "marks" -> { MarksScreen(onBack = { showScreen = null }); return }
  }
  if (showDigest) { DigestScreen(onBack = { showDigest = false }); return }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      Text("Today", style = VesporType.title, color = colors.foreground, modifier = Modifier.weight(1f))
      IconButton(onClick = { showDigest = true }) {
        Icon(Icons.Filled.MailOutline, contentDescription = "Briefing", tint = colors.primary)
      }
    }
    Column(
      Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
      verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
      // Quick links — Notes/Files/Tasks/Attendance/Marks live off-tab.
      Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        listOf(
          "notes" to "Notes",
          "files" to "Files",
          "tasks" to "Tasks",
          "attendance" to "Attendance",
          "marks" to "Marks",
        ).forEach { (key, label) ->
          Text(label, style = VesporType.labelMono(11),
            color = colors.foreground,
            modifier = Modifier.clip(androidx.compose.foundation.shape.RoundedCornerShape(Dim.radiusSmall))
              .background(colors.card)
              .clickable { showScreen = key }
              .padding(horizontal = 12.dp, vertical = 6.dp))
        }
      }

      summary.minByOrNull { it.percentage ?: 101.0 }?.let { VerdictGauge(it) }
      errorMessage?.let { ErrorBanner(it) { errorMessage = null } }

      VesporCard {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
          Text("Classes", style = VesporType.headline, color = colors.foreground)
          if (day == null && loading) {
            CircularProgressIndicator(Modifier.size(20.dp), color = colors.primary)
          } else if (day?.records.isNullOrEmpty()) {
            Text("No classes today.", style = VesporType.caption, color = colors.mutedForeground)
          }
          day?.records?.forEach { record ->
            val subjectName = subjects.firstOrNull { it.id == record.subjectId }?.name ?: "Class"
            ClassRow(record, subjectName) { status ->
              scope.launch {
                try {
                  ApiClient.post<AttendanceMark, Unit>("api/attendance", AttendanceMark(record.subjectId, status, null, record.date, record.slotId))
                  day = ApiClient.get("api/attendance/day", mapOf("date" to localDate()))
                  summary = ApiClient.get("api/attendance/summary")
                } catch (e: ApiException) { errorMessage = e.message }
              }
            }
          }
        }
      }

      VesporCard {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
          Row {
            Text("Tasks", style = VesporType.headline, color = colors.foreground, modifier = Modifier.weight(1f))
            Text("${tasks.count { !it.completed }} open", style = VesporType.labelMono(10), color = colors.mutedForeground)
          }
          if (tasks.isEmpty()) {
            Text("Nothing due. Nice.", style = VesporType.caption, color = colors.mutedForeground)
          }
          tasks.filter { !it.completed }.forEach { task ->
            Row(Modifier.fillMaxWidth().clickable {
              scope.launch {
                try {
                  ApiClient.put<TaskPatch, Unit>("api/tasks/${task.id}", TaskPatch(completed = !task.completed))
                  tasks = ApiClient.get("api/tasks")
                } catch (e: ApiException) { errorMessage = e.message }
              }
            }, verticalAlignment = Alignment.CenterVertically) {
              Text(if (task.completed) "✓" else "○", color = colors.border)
              Column(Modifier.padding(start = 8.dp)) {
                Text(task.title, style = VesporType.body, color = colors.foreground)
                if (task.overdue) Text("Overdue", style = VesporType.labelMono(10), color = colors.critical)
              }
            }
          }
        }
      }

      val warnings = summary.filter { it.state == "caution" || it.state == "critical" }
      if (warnings.isNotEmpty()) {
        VesporCard {
          Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Attendance", style = VesporType.headline, color = colors.foreground)
            warnings.forEach { row ->
              Text(row.margin, style = VesporType.caption,
                color = if (row.state == "critical") colors.critical else colors.caution)
            }
          }
        }
      }
      Spacer(Modifier.size(24.dp))
    }
  }
}

@Composable
private fun VerdictGauge(row: AttendanceSummaryRow) {
  val colors = Vespor.colors
  VesporCard {
    Row(horizontalArrangement = Arrangement.spacedBy(16.dp), verticalAlignment = Alignment.CenterVertically) {
      val pct = row.percentage ?: 0.0
      val color = when (row.state) {
        "critical" -> colors.critical
        "caution" -> colors.caution
        "safe" -> colors.safe
        else -> colors.mutedForeground
      }
      Box(Modifier.size(84.dp), contentAlignment = Alignment.Center) {
        androidx.compose.material3.CircularProgressIndicator(
          progress = { (pct / 100).toFloat() },
          modifier = Modifier.size(84.dp),
          color = color,
          trackColor = colors.border,
          strokeWidth = 8.dp,
        )
        Text(if (row.percentage != null) "${pct.toInt()}%" else "—",
          style = VesporType.display(20), color = colors.foreground)
      }
      Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(row.subjectName, style = VesporType.headline, color = colors.foreground)
        Text(row.margin, style = VesporType.caption, color = colors.mutedForeground)
        row.threshold?.let { Text("Requirement: ${it.toInt()}%", style = VesporType.labelMono(10), color = colors.mutedForeground) }
      }
    }
  }
}

@Composable
private fun ClassRow(record: AttendanceRecord, subjectName: String, onMark: (String?) -> Unit) {
  val colors = Vespor.colors
  Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
    Text(record.startTime, style = VesporType.labelMono(13), color = colors.mutedForeground)
    Text(subjectName, style = VesporType.body, color = colors.foreground, modifier = Modifier.weight(1f).padding(start = 8.dp))
    // Tap cycles PRESENT → ABSENT → unmarked (null = unknown, never an
    // absence — matches the counting rules exactly).
    val (label, color) = when (record.status) {
      "PRESENT", "LATE", "EXCUSED" -> "Present" to colors.safe
      "ABSENT" -> "Absent" to colors.critical
      else -> "Unmarked" to colors.mutedForeground
    }
    TextButton(onClick = {
      onMark(when (record.status) {
        "PRESENT", "LATE", "EXCUSED" -> "ABSENT"
        "ABSENT" -> null
        else -> "PRESENT"
      })
    }) { Text(label, color = color, style = VesporType.labelMono(10)) }
  }
}

@Composable
fun ErrorBanner(message: String, onRetry: (() -> Unit)? = null) {
  val colors = Vespor.colors
  Row(Modifier.fillMaxWidth().clip(androidx.compose.foundation.shape.RoundedCornerShape(8.dp))
    .background(colors.critical.copy(alpha = 0.08f)).padding(12.dp),
    verticalAlignment = Alignment.CenterVertically) {
    Text(message, style = VesporType.caption, color = colors.critical, modifier = Modifier.weight(1f))
    onRetry?.let { TextButton(onClick = it) { Text("Retry", color = colors.primary) } }
  }
}

private fun localDate(): String {
  val cal = java.util.Calendar.getInstance()
  return "%04d-%02d-%02d".format(cal.get(java.util.Calendar.YEAR), cal.get(java.util.Calendar.MONTH) + 1, cal.get(java.util.Calendar.DAY_OF_MONTH))
}
