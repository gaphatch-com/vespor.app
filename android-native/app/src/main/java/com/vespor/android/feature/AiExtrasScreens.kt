@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.vespor.android.feature

import android.Manifest
import android.content.pm.PackageManager
import android.media.MediaRecorder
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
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
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.vespor.android.core.ApiClient
import com.vespor.android.core.ApiException
import com.vespor.android.core.Dim
import com.vespor.android.core.Note
import com.vespor.android.core.NoteCreate
import com.vespor.android.core.NotePatch
import com.vespor.android.core.OcrResponse
import com.vespor.android.core.PyqGenerateRequest
import com.vespor.android.core.PyqPaperDetail
import com.vespor.android.core.PyqPaperSummary
import com.vespor.android.core.TranscribeResponse
import com.vespor.android.core.Vespor
import com.vespor.android.core.VesporCard
import com.vespor.android.core.VesporType
import kotlinx.coroutines.launch
import java.io.File

// ── Voice lecture transcription ─────────────────────────────────────────────

@Composable
fun VoiceScreen(onBack: () -> Unit) {
  val colors = Vespor.colors
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  var recording by remember { mutableStateOf(false) }
  var recorder by remember { mutableStateOf<MediaRecorder?>(null) }
  var recordingFile by remember { mutableStateOf<File?>(null) }
  var uploading by remember { mutableStateOf(false) }
  var transcript by remember { mutableStateOf<String?>(null) }
  var errorMessage by remember { mutableStateOf<String?>(null) }

  val micPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
    if (granted) scope.launch { startRecording(context) { r, f -> recorder = r; recordingFile = f; recording = true } }
    else errorMessage = "Microphone permission needed."
  }

  fun toggle() {
    if (recording) {
      recorder?.stop(); recorder?.release(); recorder = null; recording = false
      recordingFile?.let { file ->
        scope.launch {
          uploading = true
          try {
            val r: TranscribeResponse = ApiClient.upload("api/ai/transcribe", "file", file, "audio/mp4")
            transcript = r.transcript
          } catch (e: ApiException) { errorMessage = e.message }
          uploading = false
        }
      }
    } else {
      if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
        micPermission.launch(Manifest.permission.RECORD_AUDIO)
      } else {
        scope.launch { startRecording(context) { r, f -> recorder = r; recordingFile = f; recording = true } }
      }
    }
  }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      TextButton(onClick = onBack) { Text("‹ Back", color = colors.primary) }
      Text("Voice lecture", style = VesporType.title, color = colors.foreground)
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
      item {
        Box(Modifier.fillMaxWidth().padding(vertical = 20.dp), contentAlignment = Alignment.Center) {
          Box(Modifier.size(84.dp).clip(CircleShape)
            .background(if (recording) colors.critical else colors.primary)
            .clickable { toggle() }, contentAlignment = Alignment.Center) {
            Text(if (recording) "■" else "🎙", style = VesporType.display(32),
              color = if (recording) androidx.compose.ui.graphics.Color.White else colors.primaryForeground)
          }
        }
        Text(if (recording) "Recording… keep the phone close to the speaker" else "Tap to record a lecture",
          style = VesporType.caption, color = if (recording) colors.critical else colors.mutedForeground)
      }
      if (uploading) item { CircularProgressIndicator(color = colors.primary) }
      transcript?.let { t ->
        item {
          VesporCard {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
              Row {
                Text("Transcript", style = VesporType.headline, color = colors.foreground, modifier = Modifier.weight(1f))
                TextButton(onClick = {
                  scope.launch {
                    try {
                      val created: Note = ApiClient.post("api/notes", NoteCreate(title = "Lecture transcript"))
                      ApiClient.put<NotePatch, Unit>("api/notes/${created.id}", NotePatch(title = "Lecture transcript", content = t))
                      errorMessage = null
                    } catch (e: ApiException) { errorMessage = e.message }
                  }
                }) { Text("Save as note", color = colors.primary) }
              }
              Text(t, style = VesporType.body, color = colors.foreground)
            }
          }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
}

private suspend fun startRecording(context: android.content.Context, onReady: (MediaRecorder, File) -> Unit) {
  val file = File(context.cacheDir, "lecture-${System.currentTimeMillis()}.m4a")
  val rec = MediaRecorder(context)
  rec.setAudioSource(MediaRecorder.AudioSource.MIC)
  rec.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
  rec.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
  rec.setAudioSamplingRate(22050)
  rec.setOutputFile(file.absolutePath)
  rec.prepare()
  rec.start()
  onReady(rec, file)
}

// ── Past-year questions ─────────────────────────────────────────────────────

@Composable
fun PyqScreen(onBack: () -> Unit) {
  val colors = Vespor.colors
  val scope = rememberCoroutineScope()
  val context = LocalContext.current
  var papers by remember { mutableStateOf<List<PyqPaperSummary>>(emptyList()) }
  var subjects by remember { mutableStateOf<List<com.vespor.android.core.Subject>>(emptyList()) }
  var viewing by remember { mutableStateOf<String?>(null) }
  var showGenerate by remember { mutableStateOf(false) }
  var errorMessage by remember { mutableStateOf<String?>(null) }

  suspend fun load() {
    try {
      papers = ApiClient.get("api/pyq/papers")
      subjects = ApiClient.get("api/subjects")
      errorMessage = null
    } catch (e: ApiException) { errorMessage = e.message }
  }
  LaunchedEffect(Unit) { load() }

  viewing?.let { id -> PyqDetail(id, onBack = { viewing = null }); return }

  val picker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
    uri?.let {
      scope.launch {
        try {
          val tmp = File(context.cacheDir, "paper-${System.currentTimeMillis()}.pdf")
          context.contentResolver.openInputStream(uri)?.use { input -> tmp.outputStream().use { input.copyTo(it) } }
          ApiClient.upload<com.vespor.android.core.PyqPaperIdResponse>("api/pyq/papers", "file", tmp, "application/pdf")
          load()
        } catch (e: ApiException) { errorMessage = e.message }
      }
    }
  }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      TextButton(onClick = onBack) { Text("‹ Back", color = colors.primary) }
      Text("Past-year questions", style = VesporType.title, color = colors.foreground, modifier = Modifier.weight(1f))
      TextButton(onClick = { showGenerate = true }) { Text("Practice", color = colors.primary) }
      TextButton(onClick = { picker.launch("application/pdf") }) { Text("Upload", color = colors.primary) }
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
      if (papers.isEmpty()) {
        item { Text("Upload past exam papers — we'll pull the questions out so you can practice them.",
          style = VesporType.caption, color = colors.mutedForeground) }
      }
      items(papers) { paper ->
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(Dim.radius)).background(colors.card)
          .clickable { viewing = paper.id }.padding(14.dp)) {
          Column(Modifier.weight(1f)) {
            Text(paper.title, style = VesporType.headline, color = colors.foreground)
            Text("${paper.year ?: ""} ${paper.examType}".trim(), style = VesporType.labelMono(10), color = colors.mutedForeground)
          }
          Text("${paper.questionCount} Qs", style = VesporType.labelMono(10), color = colors.primary)
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }

  if (showGenerate) {
    GeneratePyqSheet(
      subjects = subjects,
      onDismiss = { showGenerate = false },
      onGenerated = { showGenerate = false; scope.launch { load() } },
    )
  }
}

@Composable
private fun GeneratePyqSheet(
  subjects: List<com.vespor.android.core.Subject>,
  onDismiss: () -> Unit,
  onGenerated: () -> Unit,
) {
  val colors = Vespor.colors
  val scope = rememberCoroutineScope()
  var subjectId by remember { mutableStateOf("") }
  var syllabus by remember { mutableStateOf("") }
  var count by remember { androidx.compose.runtime.mutableIntStateOf(10) }
  var busy by remember { mutableStateOf(false) }
  var errorMessage by remember { mutableStateOf<String?>(null) }

  androidx.compose.material3.ModalBottomSheet(onDismissRequest = onDismiss, containerColor = colors.card) {
    Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      Text("AI predicted set", style = VesporType.title, color = colors.foreground)
      Text("Questions in the style of the subject's past papers.", style = VesporType.caption, color = colors.mutedForeground)
      LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        items(subjects) { s ->
          Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(Dim.radiusSmall))
            .background(if (subjectId == s.id) colors.primary else colors.muted)
            .clickable { subjectId = s.id }.padding(12.dp)) {
            Text(s.name, style = VesporType.body,
              color = if (subjectId == s.id) colors.primaryForeground else colors.foreground)
          }
        }
      }
      Row(verticalAlignment = Alignment.CenterVertically) {
        Text("Questions: $count", style = VesporType.body, color = colors.foreground, modifier = Modifier.weight(1f))
        TextButton(onClick = { count = (count - 1).coerceAtLeast(3) }) { Text("−") }
        TextButton(onClick = { count = (count + 1).coerceAtMost(30) }) { Text("+") }
      }
      OutlinedTextField(syllabus, { syllabus = it }, placeholder = { Text("Syllabus context (optional)") },
        modifier = Modifier.fillMaxWidth(), minLines = 2)
      errorMessage?.let { Text(it, color = colors.critical, style = VesporType.caption) }
      Button(onClick = {
        scope.launch {
          busy = true
          try {
            ApiClient.post<PyqGenerateRequest, com.vespor.android.core.PyqPaperIdResponse>(
              "api/pyq/generate",
              PyqGenerateRequest(subjectId = subjectId, syllabus = syllabus.ifEmpty { null }, count = count),
            )
            onGenerated()
          } catch (e: ApiException) { errorMessage = e.message }
          busy = false
        }
      }, enabled = subjectId.isNotBlank() && !busy, modifier = Modifier.fillMaxWidth(),
        colors = ButtonDefaults.buttonColors(containerColor = colors.primary, contentColor = colors.primaryForeground)) {
        Text(if (busy) "Generating…" else "Generate")
      }
    }
  }
}

@Composable
private fun PyqDetail(id: String, onBack: () -> Unit) {
  val colors = Vespor.colors
  var paper by remember { mutableStateOf<PyqPaperDetail?>(null) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  LaunchedEffect(id) {
    try { paper = ApiClient.get("api/pyq/papers/$id") }
    catch (e: ApiException) { errorMessage = e.message }
  }
  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      TextButton(onClick = onBack) { Text("‹ Back", color = colors.primary) }
      Text(paper?.title ?: "Paper", style = VesporType.title, color = colors.foreground)
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      paper?.questions?.forEach { q ->
        item {
          VesporCard {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
              if (q.predicted) Text("PREDICTED", style = VesporType.labelMono(9), color = colors.gold)
              Text(q.question, style = VesporType.body, color = colors.foreground)
              if (q.frequency > 1) Text("asked ${q.frequency}×", style = VesporType.labelMono(9), color = colors.mutedForeground)
              q.topic?.let { Text(it, style = VesporType.labelMono(10), color = colors.primary) }
            }
          }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
}

// ── Screenshot OCR ──────────────────────────────────────────────────────────

@Composable
fun OcrScreen(onBack: () -> Unit) {
  val colors = Vespor.colors
  val scope = rememberCoroutineScope()
  val context = LocalContext.current
  var action by remember { mutableStateOf("text") }
  var busy by remember { mutableStateOf(false) }
  var result by remember { mutableStateOf<String?>(null) }
  var resultNote by remember { mutableStateOf<String?>(null) }
  var errorMessage by remember { mutableStateOf<String?>(null) }

  val picker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
    uri?.let {
      scope.launch {
        busy = true
        try {
          val tmp = File(context.cacheDir, "ocr-${System.currentTimeMillis()}.jpg")
          context.contentResolver.openInputStream(uri)?.use { input -> tmp.outputStream().use { input.copyTo(it) } }
          val r: OcrResponse = ApiClient.upload("api/ai/ocr", "image", tmp, "image/jpeg", mapOf("action" to action))
          result = r.extractedText
          resultNote = when {
            r.noteId != null -> "Saved as note"
            r.deckId != null -> "Flashcards created"
            else -> null
          }
        } catch (e: ApiException) { errorMessage = e.message }
        busy = false
      }
    }
  }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      TextButton(onClick = onBack) { Text("‹ Back", color = colors.primary) }
      Text("Screenshot OCR", style = VesporType.title, color = colors.foreground)
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
      item {
        Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(Dim.radius)).background(colors.card)
          .clickable { picker.launch("image/*") }.padding(vertical = 24.dp), contentAlignment = Alignment.Center) {
          Text("Pick a screenshot or photo", style = VesporType.headline, color = colors.primary)
        }
      }
      item {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          listOf("text" to "Text", "note" to "Note", "flashcards" to "Cards").forEach { (id, label) ->
            Text(label, modifier = Modifier.clip(RoundedCornerShape(Dim.radiusSmall))
              .background(if (action == id) colors.primary else colors.muted)
              .clickable { action = id }.padding(horizontal = 12.dp, vertical = 6.dp),
              style = VesporType.labelMono(11), color = if (action == id) colors.primaryForeground else colors.foreground)
          }
        }
      }
      if (busy) item { CircularProgressIndicator(color = colors.primary) }
      result?.let { r ->
        item {
          VesporCard {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
              Text("Extracted text", style = VesporType.headline, color = colors.foreground)
              resultNote?.let { Text(it, style = VesporType.labelMono(10), color = colors.tertiary) }
              Text(r, style = VesporType.body, color = colors.foreground)
            }
          }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
}
