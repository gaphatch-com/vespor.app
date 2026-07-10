package com.vespor.android.feature

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.filled.Note
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.vespor.android.core.ApiClient
import com.vespor.android.core.AttendanceResponse
import com.vespor.android.core.BunkCalculator
import com.vespor.android.core.BunkResult
import com.vespor.android.core.Chip
import com.vespor.android.core.Dim
import com.vespor.android.core.Fmt
import com.vespor.android.core.ProgressRing
import com.vespor.android.core.Vespor
import com.vespor.android.core.VesporCard
import com.vespor.android.core.VesporType
import com.vespor.android.core.accent

@Composable
fun SubjectDetailScreen(
  subjectId: String,
  onOpenAttendance: (String) -> Unit,
  onOpenNotes: (String) -> Unit,
  onBack: () -> Unit,
) {
  val colors = Vespor.colors
  val subject = remember(subjectId) { SubjectCache.get(subjectId) }
  var bunk by remember { mutableStateOf<BunkResult?>(null) }

  LaunchedEffect(subjectId) {
    try {
      val r = ApiClient.get<AttendanceResponse>("/api/attendance", mapOf("subjectId" to subjectId))
      bunk = BunkCalculator.from(r.records, r.threshold)
    } catch (_: Exception) { /* leave placeholder */ }
  }

  Column(Modifier.fillMaxSize()) {
    ScreenHeader(title = subject?.name ?: "Subject", onBack = onBack)
    Column(
      modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(Dim.gap),
    ) {
      // Header card
      VesporCard {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
          val accent = subject?.accent() ?: colors.primary
          Box(
            modifier = Modifier.size(60.dp).clip(RoundedCornerShape(Dim.radius)).background(accent.copy(alpha = 0.18f)),
            contentAlignment = Alignment.Center,
          ) {
            Text(subject?.initials ?: "S", color = accent, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp)
          }
          Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(subject?.name ?: "Subject", style = VesporType.title, color = colors.foreground)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              subject?.code?.takeUnless { it.isEmpty() }?.let { Chip(it, tint = accent) }
              subject?.creditHours?.let { Chip("$it credits", tint = colors.mutedForeground) }
            }
          }
        }
      }

      // Attendance & bunk summary
      VesporCard(modifier = Modifier.clickable { onOpenAttendance(subjectId) }) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
          val b = bunk
          if (b != null) {
            ProgressRing(
              progress = (b.percentage / 100).toFloat(),
              tint = if (b.isSafe) colors.tertiary else colors.destructive,
              size = 60,
              label = Fmt.percent(b.percentage),
            )
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
              Text("Attendance & bunk", style = VesporType.headline, color = colors.foreground)
              Text(
                when {
                  b.total == 0 -> "Log your first class"
                  b.isSafe -> "Safe · can skip ${b.canBunk} more"
                  else -> "Attend ${b.mustAttend} more"
                },
                style = VesporType.caption, color = colors.mutedForeground,
              )
            }
          } else {
            CircularProgressIndicator(color = colors.primary, modifier = Modifier.size(28.dp))
            Text("Attendance & bunk", style = VesporType.headline, color = colors.foreground, modifier = Modifier.weight(1f))
          }
          Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = colors.mutedForeground)
        }
      }

      // Notes link
      VesporCard(modifier = Modifier.clickable { onOpenNotes(subjectId) }) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
          Icon(Icons.AutoMirrored.Filled.Note, contentDescription = null, tint = colors.primary)
          Text("Notes for this subject", style = VesporType.bodyMedium, color = colors.foreground, modifier = Modifier.weight(1f))
          Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = colors.mutedForeground)
        }
      }
    }
  }
}
