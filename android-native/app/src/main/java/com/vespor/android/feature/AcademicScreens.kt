@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.vespor.android.feature

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import com.vespor.android.core.ApiClient
import com.vespor.android.core.ApiException
import com.vespor.android.core.AssessmentCreate
import com.vespor.android.core.BunkCalculator
import com.vespor.android.core.Dim
import com.vespor.android.core.MarksResponse
import com.vespor.android.core.MarksRow
import com.vespor.android.core.AttendanceSummaryRow
import com.vespor.android.core.Vespor
import com.vespor.android.core.VesporCard
import com.vespor.android.core.VesporType
import com.vespor.android.core.subjectColor
import kotlinx.coroutines.launch

// ── Attendance + bunk calculator ────────────────────────────────────────────

@Composable
fun AttendanceScreen(onBack: (() -> Unit)? = null) {
  val colors = Vespor.colors
  var summary by remember { mutableStateOf<List<AttendanceSummaryRow>>(emptyList()) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var selected by remember { mutableStateOf<AttendanceSummaryRow?>(null) }

  suspend fun load() {
    try { summary = ApiClient.get("api/attendance/summary"); errorMessage = null }
    catch (e: ApiException) { errorMessage = e.message }
  }
  LaunchedEffect(Unit) { load() }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      onBack?.let { TextButton(onClick = it) { Text("‹ Back", color = colors.primary) } }
      Text("Attendance", style = VesporType.title, color = colors.foreground)
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      items(summary) { row ->
        VesporCard {
          Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row {
              Text(row.subjectName, style = VesporType.headline, color = colors.foreground, modifier = Modifier.weight(1f))
              Text(row.percentage?.let { "${it.toInt()}%" } ?: "—",
                style = VesporType.display(22),
                color = when (row.state) {
                  "critical" -> colors.critical
                  "caution" -> colors.caution
                  "safe" -> colors.safe
                  else -> colors.mutedForeground
                })
            }
            Text(row.margin, style = VesporType.caption, color = colors.mutedForeground)
            TextButton(onClick = { selected = row }) { Text("Bunk calculator", color = colors.primary) }
          }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
  selected?.let { BunkSheet(it, onDismiss = { selected = null }) }
}

@Composable
private fun BunkSheet(row: AttendanceSummaryRow, onDismiss: () -> Unit) {
  val colors = Vespor.colors
  var futureBunks by remember { mutableStateOf(0) }
  val threshold = row.threshold ?: 75.0
  val result = remember(row, futureBunks) {
    BunkCalculator.calculate(row.attended, row.total, threshold)
  }
  val projected = result.projectedPercentage(futureBunks)

  ModalBottomSheet(onDismissRequest = onDismiss, containerColor = colors.card) {
    Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
      Text(row.subjectName, style = VesporType.title, color = colors.foreground)
      Text("${row.attended} attended · ${row.total} held", style = VesporType.labelMono(10), color = colors.mutedForeground)

      // Tick strip — one cell per class held: filled = attended, empty =
      // absent. The threshold marker states the line in words below.
      Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        repeat(row.total) { i ->
          Box(Modifier.weight(1f).height(22.dp).clip(RoundedCornerShape(3.dp))
            .background(if (i < row.attended) colors.tickFilled else colors.tickEmpty))
        }
      }
      Text(row.margin, style = VesporType.caption, color = colors.mutedForeground)

      Text("WHAT IF I BUNK $futureBunks MORE?", style = VesporType.labelMono(), color = colors.mutedForeground)
      Slider(value = futureBunks.toFloat(), onValueChange = { futureBunks = it.toInt() },
        valueRange = 0f..20f, steps = 19)
      Text(
        if (projected < threshold) "You'd fall below ${threshold.toInt()}% — projected %.1f%%.".format(projected)
        else "Still safe — projected %.1f%%.".format(projected),
        style = VesporType.body,
        color = if (projected < threshold) colors.critical else colors.safe,
      )
    }
  }
}

// ── Marks / GPA ─────────────────────────────────────────────────────────────

@Composable
fun MarksScreen(onBack: (() -> Unit)? = null) {
  val colors = Vespor.colors
  var rows by remember { mutableStateOf<List<MarksRow>>(emptyList()) }
  var cgpa by remember { mutableStateOf<Double?>(null) }
  var gradedCredits by remember { mutableStateOf<Double?>(null) }
  var errorMessage by remember { mutableStateOf<String?>(null) }

  suspend fun load() {
    try {
      val r: MarksResponse = ApiClient.get("api/marks")
      rows = r.subjects; cgpa = r.cgpa; gradedCredits = r.gradedCredits
      errorMessage = null
    } catch (e: ApiException) { errorMessage = e.message }
  }
  LaunchedEffect(Unit) { load() }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      onBack?.let { TextButton(onClick = it) { Text("‹ Back", color = colors.primary) } }
      Text("Marks", style = VesporType.title, color = colors.foreground)
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      item {
        VesporCard {
          Row {
            Column {
              Text("CGPA", style = VesporType.labelMono(), color = colors.mutedForeground)
              Text(cgpa?.let { "%.2f".format(it) } ?: "—", style = VesporType.display(34), color = colors.primary)
            }
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.End) {
              Text("GRADED CREDITS", style = VesporType.labelMono(9), color = colors.mutedForeground)
              Text(gradedCredits?.let { "%.1f".format(it) } ?: "—", style = VesporType.display(20), color = colors.foreground)
            }
          }
        }
      }
      items(rows) { row ->
        VesporCard {
          Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row {
              Box(Modifier.size(8.dp, 20.dp).clip(RoundedCornerShape(3.dp)).background(subjectColor(row.subject.color, true)))
              Text(row.subject.name, style = VesporType.headline, color = colors.foreground, modifier = Modifier.weight(1f).padding(start = 8.dp))
              if (row.totalMarks != null && row.totalMax != null) {
                Text("${fmt(row.totalMarks)}/${fmt(row.totalMax)}", style = VesporType.display(16),
                  color = when {
                    (row.totalPercent ?: 0.0) < 40 -> colors.critical
                    (row.totalPercent ?: 0.0) < 60 -> colors.caution
                    else -> colors.tertiary
                  })
              } else {
                Text("In progress", style = VesporType.labelMono(10), color = colors.mutedForeground)
              }
            }
            if (row.splitEnabled) {
              Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("INTERNAL ${row.internalColumn.marks?.let { fmt(it) } ?: "—"}", style = VesporType.labelMono(9), color = colors.mutedForeground)
                Text("EXTERNAL ${row.externalColumn.marks?.let { fmt(it) } ?: "—"}", style = VesporType.labelMono(9), color = colors.mutedForeground)
              }
            }
            row.result?.gradeLetter?.let { Text("Published grade: $it", style = VesporType.labelMono(10), color = colors.tertiary) }
          }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
}

private fun fmt(v: Double): String =
  if (v % 1.0 == 0.0) v.toInt().toString() else "%.1f".format(v)
