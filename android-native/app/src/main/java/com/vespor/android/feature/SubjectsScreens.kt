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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.unit.dp
import com.vespor.android.core.ApiClient
import com.vespor.android.core.ApiException
import com.vespor.android.core.AttendanceDay
import com.vespor.android.core.AttendanceSummaryRow
import com.vespor.android.core.Dim
import com.vespor.android.core.Note
import com.vespor.android.core.Subject
import com.vespor.android.core.SubjectCreate
import com.vespor.android.core.UserMe
import com.vespor.android.core.Vespor
import com.vespor.android.core.VesporBackground
import com.vespor.android.core.VesporCard
import com.vespor.android.core.VesporType
import com.vespor.android.core.subjectColor
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import kotlinx.coroutines.coroutineScope

@Composable
fun SubjectsScreen() {
  val colors = Vespor.colors
  var subjects by remember { mutableStateOf<List<Subject>>(emptyList()) }
  var plan by remember { mutableStateOf("FREE") }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var showCreate by remember { mutableStateOf(false) }
  val scope = rememberCoroutineScope()

  suspend fun load() = coroutineScope {
    try {
      val s = async { ApiClient.get<List<Subject>>("api/subjects") }
      val u = async { ApiClient.get<UserMe>("api/user/me") }
      subjects = s.await(); plan = u.await().plan
      errorMessage = null
    } catch (e: ApiException) { errorMessage = e.message }
  }
  LaunchedEffect(Unit) { load() }

  val maxSubjects = if (plan == "PRO") 30 else 5

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      Text("Subjects", style = VesporType.title, color = colors.foreground, modifier = Modifier.weight(1f))
      TextButton(onClick = { showCreate = true }, enabled = subjects.size < maxSubjects) {
        Text("+ Add", color = if (subjects.size < maxSubjects) colors.primary else colors.mutedForeground)
      }
    }
    LazyVerticalGrid(columns = GridCells.Fixed(2), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
      horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      items(subjects) { subject ->
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(Dim.radius)).background(colors.card)
          .clickable { /* detail navigates below */ }
          .padding(14.dp)) {
          Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.width(10.dp).height(28.dp).clip(RoundedCornerShape(4.dp)).background(subjectColor(subject.color, true)))
            androidx.compose.foundation.layout.Spacer(Modifier.weight(1f))
            subject.code?.let { Text(it, style = VesporType.labelMono(10), color = colors.mutedForeground) }
          }
          Text(subject.name, style = VesporType.headline, color = colors.foreground, maxLines = 2)
          subject.creditHours?.let { Text("${it.toInt()} credits", style = VesporType.labelMono(10), color = colors.mutedForeground) }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }

  if (showCreate) {
    CreateSubjectSheet(onDismiss = { showCreate = false }) {
      showCreate = false
      scope.launch { load() }
    }
  }
}

@Composable
private fun CreateSubjectSheet(onDismiss: () -> Unit, onCreated: () -> Unit) {
  val colors = Vespor.colors
  val scope = rememberCoroutineScope()
  var name by remember { mutableStateOf("") }
  var code by remember { mutableStateOf("") }
  var credits by remember { mutableStateOf("") }
  var colorKey by remember { mutableStateOf("subject-1") }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  val colorKeys = listOf("subject-1", "subject-2", "subject-3", "subject-4", "subject-5", "subject-6")

  ModalBottomSheet(onDismissRequest = onDismiss, containerColor = colors.card) {
    Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      Text("New subject", style = VesporType.title, color = colors.foreground)
      OutlinedTextField(name, { name = it }, placeholder = { Text("Name") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
      OutlinedTextField(code, { code = it }, placeholder = { Text("Code (optional)") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
      OutlinedTextField(credits, { credits = it }, placeholder = { Text("Credit hours (optional)") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
      Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        colorKeys.forEach { key ->
          Box(Modifier.size(28.dp).clip(androidx.compose.foundation.shape.CircleShape)
            .background(subjectColor(key, true)).clickable { colorKey = key })
        }
      }
      errorMessage?.let { Text(it, color = colors.critical, style = VesporType.caption) }
      Button(
        onClick = {
          scope.launch {
            try {
              ApiClient.post<SubjectCreate, Subject>("api/subjects", SubjectCreate(name.trim(), code.ifEmpty { null }, colorKey, credits.toDoubleOrNull()))
              onCreated()
            } catch (e: ApiException) { errorMessage = e.message }
          }
        },
        enabled = name.isNotBlank(),
        modifier = Modifier.fillMaxWidth(),
        colors = ButtonDefaults.buttonColors(containerColor = colors.primary, contentColor = colors.primaryForeground),
      ) { Text("Add") }
    }
  }
}
