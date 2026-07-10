package com.scholr.android.feature

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.text.KeyboardOptions
import com.scholr.android.core.ApiClient
import com.scholr.android.core.CreateSubjectBody
import com.scholr.android.core.Dim
import com.scholr.android.core.EmptyState
import com.scholr.android.core.ErrorState
import com.scholr.android.core.LoadState
import com.scholr.android.core.LoadingCenter
import com.scholr.android.core.Scholr
import com.scholr.android.core.ScholrCard
import com.scholr.android.core.ScholrType
import com.scholr.android.core.Subject
import com.scholr.android.core.accent
import com.scholr.android.core.colorFromHex
import com.scholr.android.core.displayMessage
import kotlinx.coroutines.launch

class SubjectsState {
  var state by mutableStateOf<LoadState<List<Subject>>>(LoadState.Loading)

  suspend fun load() {
    if (state !is LoadState.Loaded) state = LoadState.Loading
    try {
      val list = ApiClient.get<List<Subject>>("/api/subjects")
      SubjectCache.put(list)
      state = LoadState.Loaded(list)
    } catch (e: Exception) {
      if (state !is LoadState.Loaded) state = LoadState.Failed(e.displayMessage())
    }
  }

  suspend fun create(name: String, code: String?, creditHours: Int?, color: String?) {
    ApiClient.post<CreateSubjectBody, Subject>(
      "/api/subjects",
      CreateSubjectBody(
        name = name,
        code = code?.takeUnless { it.isEmpty() },
        creditHours = creditHours,
        color = color,
      ),
    )
    load()
  }
}

@Composable
fun SubjectsScreen(onOpenSubject: (String) -> Unit) {
  val vm = remember { SubjectsState() }
  var showCreate by remember { mutableStateOf(false) }
  val scope = rememberCoroutineScope()
  LaunchedEffect(Unit) { vm.load() }

  Column(Modifier.fillMaxSize()) {
    ScreenHeader(
      title = "Subjects",
      actionIcon = Icons.Filled.Add,
      actionDescription = "Add subject",
      onAction = { showCreate = true },
    )
    when (val s = vm.state) {
      is LoadState.Loading -> LoadingCenter()
      is LoadState.Failed -> ErrorState(s.message) { scope.launch { vm.load() } }
      is LoadState.Loaded -> {
        if (s.value.isEmpty()) {
          EmptyState(
            icon = Icons.AutoMirrored.Filled.MenuBook,
            title = "No subjects yet",
            message = "Add your first subject to start tracking notes, tasks and attendance.",
            actionLabel = "Add subject",
            onAction = { showCreate = true },
          )
        } else {
          LazyColumn(
            modifier = Modifier.fillMaxSize().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(Dim.gap),
          ) {
            items(s.value, key = { it.id }) { subject ->
              SubjectRow(subject = subject, onClick = { onOpenSubject(subject.id) })
            }
          }
        }
      }
    }
  }

  if (showCreate) {
    SubjectEditorDialog(
      onDismiss = { showCreate = false },
      onSave = { name, code, credits, color ->
        vm.create(name, code, credits, color)
        showCreate = false
      },
    )
  }
}

@Composable
fun SubjectRow(subject: Subject, onClick: () -> Unit, modifier: Modifier = Modifier) {
  val colors = Scholr.colors
  val accent = subject.accent()
  ScholrCard(modifier = modifier.clickable(onClick = onClick)) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
      Box(
        modifier = Modifier.size(46.dp).clip(RoundedCornerShape(Dim.radiusSmall)).background(accent.copy(alpha = 0.18f)),
        contentAlignment = Alignment.Center,
      ) {
        Text(subject.initials, color = accent, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
      }
      Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Text(subject.name, style = ScholrType.headline, color = colors.foreground)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          subject.code?.takeUnless { it.isEmpty() }?.let {
            Text(it, style = ScholrType.caption, color = colors.mutedForeground)
          }
          subject.creditHours?.let {
            Text("$it cr", style = ScholrType.caption, color = colors.mutedForeground)
          }
        }
      }
      Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = colors.mutedForeground)
    }
  }
}

private val palette = listOf("#3525CD", "#9D4300", "#005338", "#B5179E", "#2563EB", "#DC2626")

@Composable
private fun SubjectEditorDialog(
  onDismiss: () -> Unit,
  onSave: suspend (name: String, code: String?, credits: Int?, color: String) -> Unit,
) {
  val colors = Scholr.colors
  val scope = rememberCoroutineScope()
  var name by remember { mutableStateOf("") }
  var code by remember { mutableStateOf("") }
  var credits by remember { mutableStateOf("") }
  var color by remember { mutableStateOf(palette[0]) }
  var saving by remember { mutableStateOf(false) }
  var error by remember { mutableStateOf<String?>(null) }

  AlertDialog(
    onDismissRequest = onDismiss,
    containerColor = colors.card,
    title = { Text("New subject", color = colors.foreground) },
    text = {
      Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        OutlinedTextField(
          value = name, onValueChange = { name = it },
          label = { Text("Name (e.g. Data Structures)") }, singleLine = true,
          modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
          value = code, onValueChange = { code = it },
          label = { Text("Code (optional)") }, singleLine = true,
          modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
          value = credits, onValueChange = { v -> credits = v.filter { it.isDigit() } },
          label = { Text("Credit hours (optional)") }, singleLine = true,
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
          modifier = Modifier.fillMaxWidth(),
        )
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
          palette.forEach { hex ->
            Box(
              modifier = Modifier
                .size(30.dp)
                .clip(CircleShape)
                .background(colorFromHex(hex))
                .clickable { color = hex },
              contentAlignment = Alignment.Center,
            ) {
              if (color == hex) Text("✓", color = Color.White, fontSize = 14.sp)
            }
          }
        }
        error?.let { Text(it, style = ScholrType.caption, color = colors.destructive) }
      }
    },
    confirmButton = {
      TextButton(
        enabled = name.isNotBlank() && !saving,
        onClick = {
          saving = true
          error = null
          scope.launch {
            try {
              onSave(name.trim(), code.trim(), credits.toIntOrNull(), color)
            } catch (e: Exception) {
              error = e.displayMessage()
              saving = false
            }
          }
        },
      ) { Text("Save", color = colors.primary) }
    },
    dismissButton = {
      TextButton(onClick = onDismiss) { Text("Cancel", color = colors.mutedForeground) }
    },
  )
}
