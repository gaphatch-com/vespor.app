@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.vespor.android.feature

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.foundation.text.KeyboardOptions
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.vespor.android.core.ApiClient
import com.vespor.android.core.ApiException
import com.vespor.android.core.Dim
import com.vespor.android.core.FileItem
import com.vespor.android.core.FilesResponse
import com.vespor.android.core.Note
import com.vespor.android.core.NoteCreate
import com.vespor.android.core.NotePatch
import com.vespor.android.core.Subject
import com.vespor.android.core.TaskCreate
import com.vespor.android.core.TaskItem
import com.vespor.android.core.TaskPatch
import com.vespor.android.core.Vespor
import com.vespor.android.core.VesporCard
import com.vespor.android.core.VesporType
import kotlinx.coroutines.launch
import java.io.File

// ── Notes ───────────────────────────────────────────────────────────────────

@Composable
fun NotesScreen(onBack: (() -> Unit)? = null) {
  val colors = Vespor.colors
  var notes by remember { mutableStateOf<List<Note>>(emptyList()) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var editing by remember { mutableStateOf<Note?>(null) }
  val scope = rememberCoroutineScope()

  suspend fun load() {
    try { notes = ApiClient.get("api/notes"); errorMessage = null }
    catch (e: ApiException) { errorMessage = e.message }
  }
  LaunchedEffect(Unit) { load() }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      onBack?.let { TextButton(onClick = it) { Text("‹ Back", color = colors.primary) } }
      Text("Notes", style = VesporType.title, color = colors.foreground, modifier = Modifier.weight(1f))
      TextButton(onClick = { editing = Note(id = "new") }) { Text("+ New", color = colors.primary) }
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
      items(notes) { note ->
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(Dim.radius)).background(colors.card).clickable { editing = note }.padding(12.dp)) {
          Column(Modifier.weight(1f)) {
            Text(note.title ?: "Untitled", style = VesporType.body, color = colors.foreground)
            note.updatedAt?.let { Text(it.take(10), style = VesporType.labelMono(10), color = colors.mutedForeground) }
          }
          if (note.pinned == true) Text("📌", style = VesporType.caption)
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
  editing?.let { NoteEditor(note = it, onClose = { editing = null; scope.launch { load() } }) }
}

@Composable
private fun NoteEditor(note: Note, onClose: () -> Unit) {
  val colors = Vespor.colors
  var title by remember { mutableStateOf(note.title ?: "") }
  var content by remember { mutableStateOf("") }
  var richDocWarning by remember { mutableStateOf(false) }
  var createdId by remember { mutableStateOf(note.id.takeIf { it != "new" }) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  val scope = rememberCoroutineScope()

  LaunchedEffect(note.id) {
    if (note.id != "new") {
      try {
        val full: Note = ApiClient.get("api/notes/${note.id}")
        title = full.title ?: ""
        content = full.displayText
        richDocWarning = full.isRichDoc
      } catch (e: ApiException) { errorMessage = e.message }
    }
  }

  Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
    Row(verticalAlignment = Alignment.CenterVertically) {
      Text("Note", style = VesporType.title, color = colors.foreground, modifier = Modifier.weight(1f))
      TextButton(onClick = onClose) { Text("Done", color = colors.primary) }
    }
    OutlinedTextField(title, { title = it }, placeholder = { Text("Title") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
    OutlinedTextField(content, { content = it }, placeholder = { Text("Write…") }, modifier = Modifier.fillMaxWidth().weight(1f))
    if (richDocWarning) Text("This note was written in the web editor. Saving here converts it to plain text.",
      style = VesporType.caption, color = colors.caution)
    errorMessage?.let { Text(it, color = colors.critical, style = VesporType.caption) }
    Button(onClick = {
      scope.launch {
        try {
          if (createdId != null) {
            ApiClient.put<NotePatch, Unit>("api/notes/$createdId", NotePatch(title = title, content = content, pinned = note.pinned))
          } else {
            val created: Note = ApiClient.post("api/notes", NoteCreate(title = title.ifEmpty { null }))
            createdId = created.id
            ApiClient.put<NotePatch, Unit>("api/notes/${created.id}", NotePatch(title = title.ifEmpty { null }, content = content))
          }
          onClose()
        } catch (e: ApiException) { errorMessage = e.message }
      }
    }, enabled = title.isNotBlank() || content.isNotBlank(), modifier = Modifier.fillMaxWidth(),
      colors = ButtonDefaults.buttonColors(containerColor = colors.primary, contentColor = colors.primaryForeground)) {
      Text("Save")
    }
  }
}

// ── Files ───────────────────────────────────────────────────────────────────

@Composable
fun FilesScreen(onBack: (() -> Unit)? = null) {
  val colors = Vespor.colors
  var files by remember { mutableStateOf<List<FileItem>>(emptyList()) }
  var used by remember { mutableStateOf(0.0) }
  var limit by remember { mutableStateOf(0.0) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var uploading by remember { mutableStateOf(false) }
  val scope = rememberCoroutineScope()
  val context = LocalContext.current

  suspend fun load() {
    try {
      val r: FilesResponse = ApiClient.get("api/files")
      files = r.files; used = r.used ?: 0.0; limit = r.limit ?: 0.0
      errorMessage = null
    } catch (e: ApiException) { errorMessage = e.message }
  }
  LaunchedEffect(Unit) { load() }

  val picker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
    uri?.let {
      scope.launch {
        uploading = true
        try {
          val tmp = File(context.cacheDir, "upload-${System.currentTimeMillis()}")
          context.contentResolver.openInputStream(uri)?.use { input -> tmp.outputStream().use { input.copyTo(it) } }
          ApiClient.upload<FilesResponse>("api/files", "file", tmp, "application/octet-stream")
          load()
        } catch (e: ApiException) { errorMessage = e.message }
        uploading = false
      }
    }
  }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      onBack?.let { TextButton(onClick = it) { Text("‹ Back", color = colors.primary) } }
      Text("Files", style = VesporType.title, color = colors.foreground, modifier = Modifier.weight(1f))
      if (uploading) CircularProgressIndicator(Modifier.size(20.dp), color = colors.primary)
      else TextButton(onClick = { picker.launch("*/*") }) { Text("+ Upload", color = colors.primary) }
    }
    Column(Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
      VesporCard {
        Row {
          Text("Storage", style = VesporType.headline, color = colors.foreground, modifier = Modifier.weight(1f))
          Text(if (limit > 0) "${(used / 1_048_576).toInt()}MB of ${(limit / 1_048_576).toInt()}MB" else "—",
            style = VesporType.labelMono(10), color = colors.mutedForeground)
        }
        Box(Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)).background(colors.muted)) {
          if (limit > 0) {
            Box(Modifier.fillMaxWidth((used / limit).toFloat().coerceIn(0f, 1f)).height(8.dp).clip(RoundedCornerShape(4.dp))
              .background(if (used / limit > 0.9) colors.critical else colors.primary))
          }
        }
      }
      LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp), contentPadding = androidx.compose.foundation.layout.PaddingValues(vertical = 12.dp)) {
        items(files) { file ->
          Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(Dim.radius)).background(colors.card).padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
              Text(file.name, style = VesporType.body, color = colors.foreground)
              Text("${file.size / 1024} KB", style = VesporType.labelMono(10), color = colors.mutedForeground)
            }
            TextButton(onClick = {
              scope.launch {
                try {
                  val r: com.vespor.android.core.DownloadResponse = ApiClient.get("api/files/${file.id}/download")
                  val intent = Intent(Intent.ACTION_VIEW, Uri.parse(r.url))
                  context.startActivity(intent)
                } catch (e: ApiException) { errorMessage = e.message }
              }
            }) { Text("Open", color = colors.primary) }
            TextButton(onClick = {
              scope.launch { try { ApiClient.delete("api/files/${file.id}"); load() } catch (e: ApiException) { errorMessage = e.message } }
            }) { Text("✕", color = colors.mutedForeground) }
          }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
}

// ── Tasks ───────────────────────────────────────────────────────────────────

@Composable
fun TasksScreen(onBack: (() -> Unit)? = null) {
  val colors = Vespor.colors
  var tasks by remember { mutableStateOf<List<TaskItem>>(emptyList()) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var showCreate by remember { mutableStateOf(false) }
  val scope = rememberCoroutineScope()

  suspend fun load() {
    try { tasks = ApiClient.get("api/tasks"); errorMessage = null }
    catch (e: ApiException) { errorMessage = e.message }
  }
  LaunchedEffect(Unit) { load() }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      onBack?.let { TextButton(onClick = it) { Text("‹ Back", color = colors.primary) } }
      Text("Tasks", style = VesporType.title, color = colors.foreground, modifier = Modifier.weight(1f))
      TextButton(onClick = { showCreate = true }) { Text("+ New", color = colors.primary) }
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
      items(tasks.sortedBy { it.completed }) { task ->
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(Dim.radius)).background(colors.card).padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
          Text(if (task.completed) "✓" else "○", color = if (task.completed) colors.tertiary else colors.border,
            modifier = Modifier.clickable {
              scope.launch {
                try { ApiClient.put<TaskPatch, Unit>("api/tasks/${task.id}", TaskPatch(completed = !task.completed)); load() }
                catch (e: ApiException) { errorMessage = e.message }
              }
            })
          Column(Modifier.weight(1f).padding(start = 8.dp)) {
            Text(task.title, style = VesporType.body, color = colors.foreground)
            if (task.overdue) Text("OVERDUE", style = VesporType.labelMono(10), color = colors.critical)
            task.priority?.let { Text(it, style = VesporType.labelMono(10), color = colors.mutedForeground) }
          }
          TextButton(onClick = {
            scope.launch { try { ApiClient.delete("api/tasks/${task.id}"); load() } catch (e: ApiException) { errorMessage = e.message } }
          }) { Text("✕", color = colors.mutedForeground) }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }

  if (showCreate) {
    var title by remember { mutableStateOf("") }
    var priority by remember { mutableStateOf("MEDIUM") }
    var error by remember { mutableStateOf<String?>(null) }
    ModalBottomSheet(onDismissRequest = { showCreate = false }, containerColor = colors.card) {
      Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("New task", style = VesporType.title, color = colors.foreground)
        OutlinedTextField(title, { title = it }, placeholder = { Text("Title") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          listOf("LOW", "MEDIUM", "HIGH").forEach { p ->
            Text(p, modifier = Modifier.clip(RoundedCornerShape(Dim.radiusSmall))
              .background(if (priority == p) colors.primary else colors.muted)
              .clickable { priority = p }.padding(horizontal = 12.dp, vertical = 6.dp),
              style = VesporType.labelMono(11),
              color = if (priority == p) colors.primaryForeground else colors.foreground)
          }
        }
        error?.let { Text(it, color = colors.critical, style = VesporType.caption) }
        Button(onClick = {
          scope.launch {
            try { ApiClient.post<TaskCreate, TaskItem>("api/tasks", TaskCreate(title = title.trim(), priority = priority)); showCreate = false; load() }
            catch (e: ApiException) { error = e.message }
          }
        }, enabled = title.isNotBlank(), modifier = Modifier.fillMaxWidth(),
          colors = ButtonDefaults.buttonColors(containerColor = colors.primary, contentColor = colors.primaryForeground)) {
          Text("Add")
        }
      }
    }
  }
}
