package com.scholr.android.feature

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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.PieChart
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.scholr.android.core.ApiClient
import com.scholr.android.core.AttendanceResponse
import com.scholr.android.core.AttendanceStatus
import com.scholr.android.core.BunkCalculator
import com.scholr.android.core.BunkResult
import com.scholr.android.core.Dim
import com.scholr.android.core.EmptyState
import com.scholr.android.core.ErrorState
import com.scholr.android.core.Fmt
import com.scholr.android.core.LoadState
import com.scholr.android.core.LoadingCenter
import com.scholr.android.core.MarkAttendanceBody
import com.scholr.android.core.ProgressRing
import com.scholr.android.core.Scholr
import com.scholr.android.core.ScholrCard
import com.scholr.android.core.ScholrType
import com.scholr.android.core.Subject
import com.scholr.android.core.displayMessage
import com.scholr.android.core.tint
import kotlinx.coroutines.launch
import java.time.Instant

// --- Attendance tab: list of subjects, each with its own attendance ring ------

@Composable
fun AttendanceListScreen(onOpenSubject: (String) -> Unit) {
  val vm = remember { SubjectsState() }
  val scope = rememberCoroutineScope()
  LaunchedEffect(Unit) { vm.load() }

  Column(Modifier.fillMaxSize()) {
    ScreenHeader(title = "Attendance")
    when (val s = vm.state) {
      is LoadState.Loading -> LoadingCenter()
      is LoadState.Failed -> ErrorState(s.message) { scope.launch { vm.load() } }
      is LoadState.Loaded -> {
        if (s.value.isEmpty()) {
          EmptyState(
            icon = Icons.Filled.PieChart,
            title = "No subjects to track",
            message = "Add subjects first, then log attendance to unlock the bunk calculator.",
          )
        } else {
          LazyColumn(
            modifier = Modifier.fillMaxSize().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(Dim.gap),
          ) {
            items(s.value, key = { it.id }) { subject ->
              AttendanceSubjectRow(subject = subject, onClick = { onOpenSubject(subject.id) })
            }
          }
        }
      }
    }
  }
}

@Composable
private fun AttendanceSubjectRow(subject: Subject, onClick: () -> Unit) {
  val colors = Scholr.colors
  var bunk by remember(subject.id) { mutableStateOf<BunkResult?>(null) }
  LaunchedEffect(subject.id) {
    try {
      val r = ApiClient.get<AttendanceResponse>("/api/attendance", mapOf("subjectId" to subject.id))
      bunk = BunkCalculator.from(r.records, r.threshold)
    } catch (_: Exception) { /* leave placeholder ring */ }
  }

  ScholrCard(modifier = Modifier.clickable(onClick = onClick)) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
      val b = bunk
      ProgressRing(
        progress = (b?.percentage?.div(100) ?: 0.0).toFloat(),
        tint = when {
          b == null -> colors.border
          b.isSafe -> colors.tertiary
          else -> colors.destructive
        },
        size = 48,
        lineWidth = 6f,
        label = b?.let { Fmt.percent(it.percentage) } ?: "–",
      )
      Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Text(subject.name, style = ScholrType.headline, color = colors.foreground)
        b?.let {
          Text(
            when {
              it.total == 0 -> "No classes logged yet"
              it.isSafe -> "Can skip ${it.canBunk} more"
              else -> "Attend ${it.mustAttend} more"
            },
            style = ScholrType.caption, color = colors.mutedForeground,
          )
        }
      }
      Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = colors.mutedForeground)
    }
  }
}

// --- Attendance detail: the bunk calculator -----------------------------------

private class AttendanceState(val subjectId: String) {
  var state by mutableStateOf<LoadState<AttendanceResponse>>(LoadState.Loading)
  var marking by mutableStateOf(false)
  var actionError by mutableStateOf<String?>(null)

  val response: AttendanceResponse? get() = (state as? LoadState.Loaded)?.value
  val bunk: BunkResult?
    get() = response?.let { BunkCalculator.from(it.records, it.threshold) }

  suspend fun load() {
    if (state !is LoadState.Loaded) state = LoadState.Loading
    try {
      state = LoadState.Loaded(
        ApiClient.get<AttendanceResponse>("/api/attendance", mapOf("subjectId" to subjectId)),
      )
    } catch (e: Exception) {
      if (state !is LoadState.Loaded) state = LoadState.Failed(e.displayMessage())
    }
  }

  suspend fun mark(status: AttendanceStatus) {
    marking = true
    actionError = null
    try {
      ApiClient.post<MarkAttendanceBody, com.scholr.android.core.AttendanceRecord>(
        "/api/attendance",
        MarkAttendanceBody(subjectId = subjectId, status = status.raw, date = Fmt.ymdString(Instant.now())),
      )
      load()
    } catch (e: Exception) {
      actionError = e.displayMessage()
    }
    marking = false
  }
}

@Composable
fun AttendanceDetailScreen(subjectId: String, onBack: () -> Unit) {
  val colors = Scholr.colors
  val vm = remember(subjectId) { AttendanceState(subjectId) }
  val scope = rememberCoroutineScope()
  var projectionBunks by remember { mutableStateOf(1) }
  val subject = remember(subjectId) { SubjectCache.get(subjectId) }
  LaunchedEffect(subjectId) { vm.load() }

  Column(Modifier.fillMaxSize()) {
    ScreenHeader(title = subject?.name ?: "Attendance", onBack = onBack)
    Column(
      modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(Dim.gap),
    ) {
      when (val s = vm.state) {
        is LoadState.Loading -> LoadingCenter()
        is LoadState.Failed -> ErrorState(s.message) { scope.launch { vm.load() } }
        is LoadState.Loaded -> {
          vm.bunk?.let { SummaryCard(it) }
          MarkCard(vm, scope)
          vm.bunk?.takeIf { it.total > 0 }?.let { b ->
            ProjectionCard(b, projectionBunks, onChange = { projectionBunks = it })
          }
          HistoryCard(s.value)
        }
      }
    }
  }
}

@Composable
private fun SummaryCard(bunk: BunkResult) {
  val colors = Scholr.colors
  val verdictTint = if (bunk.isSafe) colors.tertiary else colors.destructive
  ScholrCard {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
      Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(18.dp)) {
        ProgressRing(
          progress = (bunk.percentage / 100).toFloat(),
          tint = verdictTint,
          size = 92,
          lineWidth = 10f,
          label = Fmt.percent(bunk.percentage),
        )
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
          Text(
            if (bunk.isSafe) "You're safe to bunk" else "Attend more classes",
            style = ScholrType.headline, color = verdictTint,
          )
          Text(
            "${bunk.attended}/${bunk.total} attended · ${Fmt.percent(bunk.threshold)} required",
            style = ScholrType.caption, color = colors.mutedForeground,
          )
        }
      }
      HorizontalDivider(color = colors.border)
      Row(verticalAlignment = Alignment.CenterVertically) {
        VerdictStat(
          value = if (bunk.isSafe) "${bunk.canBunk}" else "${bunk.mustAttend}",
          label = if (bunk.isSafe) "more you can skip" else "you must attend",
          tint = verdictTint,
          modifier = Modifier.weight(1f),
        )
        Box(Modifier.height(34.dp).width(1.dp).background(colors.border))
        VerdictStat(value = "${bunk.total}", label = "classes logged", tint = colors.primary, modifier = Modifier.weight(1f))
      }
    }
  }
}

@Composable
private fun VerdictStat(value: String, label: String, tint: androidx.compose.ui.graphics.Color, modifier: Modifier = Modifier) {
  Column(modifier = modifier, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(2.dp)) {
    Text(value, style = ScholrType.stat(26), color = tint)
    Text(label, style = ScholrType.caption, color = Scholr.colors.mutedForeground)
  }
}

@Composable
private fun MarkCard(vm: AttendanceState, scope: kotlinx.coroutines.CoroutineScope) {
  val colors = Scholr.colors
  ScholrCard {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
      Text("Mark today", style = ScholrType.headline, color = colors.foreground)
      Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        AttendanceStatus.entries.forEach { status ->
          val t = status.tint()
          Text(
            text = status.label,
            style = ScholrType.chip,
            color = t,
            modifier = Modifier
              .weight(1f)
              .clip(RoundedCornerShape(Dim.radiusSmall))
              .background(t.copy(alpha = 0.15f))
              .clickable(enabled = !vm.marking) { scope.launch { vm.mark(status) } }
              .padding(vertical = 12.dp),
            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
          )
        }
      }
      vm.actionError?.let { Text(it, style = ScholrType.caption, color = colors.destructive) }
    }
  }
}

@Composable
private fun ProjectionCard(bunk: BunkResult, projectionBunks: Int, onChange: (Int) -> Unit) {
  val colors = Scholr.colors
  val projected = bunk.projectedPercentage(projectionBunks)
  ScholrCard {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
      Text("What if I skip more?", style = ScholrType.headline, color = colors.foreground)
      Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        IconButton(onClick = { onChange((projectionBunks - 1).coerceAtLeast(1)) }) {
          Icon(Icons.Filled.Remove, contentDescription = "Fewer", tint = colors.foreground)
        }
        Text("Skip $projectionBunks more", style = ScholrType.body, color = colors.foreground)
        IconButton(onClick = { onChange((projectionBunks + 1).coerceAtMost(30)) }) {
          Icon(Icons.Filled.Add, contentDescription = "More", tint = colors.foreground)
        }
      }
      Row(verticalAlignment = Alignment.CenterVertically) {
        Text("Projected attendance", style = ScholrType.caption, color = colors.mutedForeground, modifier = Modifier.weight(1f))
        Text(
          Fmt.percent(projected, decimals = 1),
          style = ScholrType.headline,
          color = if (projected >= bunk.threshold) colors.tertiary else colors.destructive,
        )
      }
    }
  }
}

@Composable
private fun HistoryCard(response: AttendanceResponse) {
  if (response.records.isEmpty()) return
  val colors = Scholr.colors
  ScholrCard {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
      Text("Recent", style = ScholrType.headline, color = colors.foreground)
      response.records.take(12).forEach { record ->
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
          Box(Modifier.size(8.dp).clip(CircleShape).background(record.status.tint()))
          Text(Fmt.mediumDate(record.date), style = ScholrType.body, color = colors.foreground, modifier = Modifier.weight(1f))
          Text(record.status.label, style = ScholrType.chip, color = record.status.tint())
        }
      }
    }
  }
}
