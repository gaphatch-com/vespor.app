package com.scholr.android.feature

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Note
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.PushPin
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.unit.dp
import com.scholr.android.core.ApiClient
import com.scholr.android.core.Chip
import com.scholr.android.core.CreateNoteBody
import com.scholr.android.core.Dim
import com.scholr.android.core.EmptyState
import com.scholr.android.core.ErrorState
import com.scholr.android.core.Fmt
import com.scholr.android.core.LoadState
import com.scholr.android.core.LoadingCenter
import com.scholr.android.core.Note
import com.scholr.android.core.Scholr
import com.scholr.android.core.ScholrCard
import com.scholr.android.core.ScholrType
import com.scholr.android.core.displayMessage
import kotlinx.coroutines.launch

private class NotesState(val subjectId: String?) {
  var state by mutableStateOf<LoadState<List<Note>>>(LoadState.Loading)

  suspend fun load() {
    if (state !is LoadState.Loaded) state = LoadState.Loading
    try {
      val all = ApiClient.get<List<Note>>("/api/notes")
      val filtered = if (subjectId == null) all else all.filter { it.subjectId == subjectId }
      state = LoadState.Loaded(filtered)
    } catch (e: Exception) {
      if (state !is LoadState.Loaded) state = LoadState.Failed(e.displayMessage())
    }
  }

  suspend fun create(title: String) {
    ApiClient.post<CreateNoteBody, Note>("/api/notes", CreateNoteBody(title = title, subjectId = subjectId))
    load()
  }

  suspend fun delete(note: Note) {
    try {
      ApiClient.delete("/api/notes/${note.id}")
    } finally {
      load()
    }
  }
}

@Composable
fun NotesScreen(subjectId: String, onBack: () -> Unit) {
  val vm = remember(subjectId) { NotesState(subjectId) }
  val scope = rememberCoroutineScope()
  var showCreate by remember { mutableStateOf(false) }
  LaunchedEffect(subjectId) { vm.load() }

  Column(Modifier.fillMaxSize()) {
    ScreenHeader(
      title = "Notes",
      onBack = onBack,
      actionIcon = Icons.Filled.Add,
      actionDescription = "New note",
      onAction = { showCreate = true },
    )
    when (val s = vm.state) {
      is LoadState.Loading -> LoadingCenter()
      is LoadState.Failed -> ErrorState(s.message) { scope.launch { vm.load() } }
      is LoadState.Loaded -> {
        if (s.value.isEmpty()) {
          EmptyState(
            icon = Icons.AutoMirrored.Filled.Note,
            title = "No notes yet",
            message = "Create a note to jot down anything for this subject.",
            actionLabel = "New note",
            onAction = { showCreate = true },
          )
        } else {
          LazyColumn(
            modifier = Modifier.fillMaxSize().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(Dim.gap),
          ) {
            items(s.value, key = { it.id }) { note ->
              NoteRow(note = note, onDelete = { scope.launch { vm.delete(note) } })
            }
          }
        }
      }
    }
  }

  if (showCreate) {
    NoteCreateDialog(
      onDismiss = { showCreate = false },
      onSave = { title ->
        vm.create(title.ifBlank { "Untitled note" })
        showCreate = false
      },
    )
  }
}

@Composable
private fun NoteRow(note: Note, onDelete: () -> Unit) {
  val colors = Scholr.colors
  ScholrCard {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
      Icon(
        if (note.pinned) Icons.Filled.PushPin else Icons.AutoMirrored.Filled.Note,
        contentDescription = null,
        tint = if (note.pinned) colors.secondary else colors.mutedForeground,
      )
      Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Text(note.title, style = ScholrType.bodyMedium, color = colors.foreground)
        Text("Updated ${Fmt.mediumDate(note.updatedAt)}", style = ScholrType.caption, color = colors.mutedForeground)
      }
      note.tags.firstOrNull()?.let { Chip(it, tint = colors.tertiary) }
      IconButton(onClick = onDelete) {
        Icon(Icons.Filled.DeleteOutline, contentDescription = "Delete", tint = colors.mutedForeground)
      }
    }
  }
}

@Composable
private fun NoteCreateDialog(onDismiss: () -> Unit, onSave: suspend (String) -> Unit) {
  val colors = Scholr.colors
  val scope = rememberCoroutineScope()
  var title by remember { mutableStateOf("") }
  var saving by remember { mutableStateOf(false) }

  AlertDialog(
    onDismissRequest = onDismiss,
    containerColor = colors.card,
    title = { Text("New note", color = colors.foreground) },
    text = {
      OutlinedTextField(
        value = title, onValueChange = { title = it }, label = { Text("Title") },
        singleLine = true, modifier = Modifier.fillMaxWidth(),
      )
    },
    confirmButton = {
      TextButton(enabled = !saving, onClick = {
        saving = true
        scope.launch { onSave(title.trim()) }
      }) { Text("Create", color = colors.primary) }
    },
    dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel", color = colors.mutedForeground) } },
  )
}
