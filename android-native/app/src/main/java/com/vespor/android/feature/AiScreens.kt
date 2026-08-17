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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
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
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import com.vespor.android.core.AiGenerate
import com.vespor.android.core.AiUsage
import com.vespor.android.core.ApiClient
import com.vespor.android.core.ApiException
import com.vespor.android.core.DeckIdResponse
import com.vespor.android.core.Explanation
import com.vespor.android.core.ExplanationResponse
import com.vespor.android.core.ExplainRequest
import com.vespor.android.core.Flashcard
import com.vespor.android.core.FlashcardDeck
import com.vespor.android.core.FlashcardDeckDetail
import com.vespor.android.core.QuizGenerate
import com.vespor.android.core.QuizQuestion
import com.vespor.android.core.QuizSession
import com.vespor.android.core.QuizSubmit
import com.vespor.android.core.QuizAnswer
import com.vespor.android.core.QuizSubmitResult
import com.vespor.android.core.SessionIdResponse
import com.vespor.android.core.Vespor
import com.vespor.android.core.VesporCard
import com.vespor.android.core.VesporType
import kotlinx.coroutines.launch

/** AI hub — flashcards / quiz / explainer + the daily generation counter.
 *  FREE gets 3 AI generations/day across all features; the badge pre-empts
 *  the 403. Voice/PYQ/OCR live in AiExtrasScreens. */
@Composable
fun AiHomeScreen() {
  val colors = Vespor.colors
  var usage by remember { mutableStateOf<AiUsage?>(null) }
  var decks by remember { mutableStateOf<List<FlashcardDeck>>(emptyList()) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var show by remember { mutableStateOf<String?>(null) } // "decks" | "quiz" | "explain" | "voice" | "pyq" | "ocr"

  suspend fun load() {
    try {
      usage = ApiClient.get("api/ai/usage")
      decks = ApiClient.get("api/flashcards")
      errorMessage = null
    } catch (e: ApiException) { errorMessage = e.message }
  }
  LaunchedEffect(Unit) { load() }

  when (show) {
    "decks" -> { FlashcardsScreen(onBack = { show = null }); return }
    "quiz" -> { QuizScreen(onBack = { show = null }); return }
    "explain" -> { ExplainScreen(onBack = { show = null }); return }
    "voice" -> { VoiceScreen(onBack = { show = null }); return }
    "pyq" -> { PyqScreen(onBack = { show = null }); return }
    "ocr" -> { OcrScreen(onBack = { show = null }); return }
  }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp)) {
      Text("AI Study Tools", style = VesporType.title, color = colors.foreground)
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      usage?.let { u ->
        item {
          VesporCard {
            Text(
              if (u.pro) "Pro — unlimited generations"
              else if (u.limit != null) "${(u.limit - u.used).coerceAtLeast(0)} of ${u.limit} generations left today"
              else "AI usage",
              style = VesporType.caption,
              color = if (!u.pro && u.limit != null && u.used >= u.limit) colors.critical else colors.foreground,
            )
          }
        }
      }
      listOf(
        Triple("decks", "Flashcards", "Turn notes into a deck, review card by card"),
        Triple("quiz", "Quiz", "Test yourself — answers revealed at the end"),
        Triple("explain", "Explainer", "Any concept, at the level you pick"),
        Triple("voice", "Voice lecture", "Record a class — transcript lands here"),
        Triple("pyq", "Past-year questions", "Upload papers or generate practice sets"),
        Triple("ocr", "Screenshot OCR", "Photo → text, note, or flashcards"),
      ).forEach { (key, title, blurb) ->
        item {
          Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(Dim.radius)).background(colors.card)
            .clickable { show = key }.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
              Text(title, style = VesporType.headline, color = colors.foreground)
              Text(blurb, style = VesporType.caption, color = colors.mutedForeground)
            }
            Text("›", color = colors.mutedForeground)
          }
        }
      }
      if (decks.isNotEmpty()) {
        item {
          VesporCard {
            Text("Your decks", style = VesporType.headline, color = colors.foreground)
            decks.forEach { deck ->
              Row(Modifier.fillMaxWidth().clickable { show = "decks" }.padding(vertical = 4.dp)) {
                Text(deck.title, style = VesporType.body, color = colors.foreground, modifier = Modifier.weight(1f))
                Text("${deck.cardCount ?: 0} cards", style = VesporType.labelMono(10), color = colors.mutedForeground)
              }
            }
          }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
}

// ── Flashcards ──────────────────────────────────────────────────────────────

@Composable
private fun FlashcardsScreen(onBack: () -> Unit) {
  val colors = Vespor.colors
  var decks by remember { mutableStateOf<List<FlashcardDeck>>(emptyList()) }
  var reviewing by remember { mutableStateOf<String?>(null) }
  var showGenerate by remember { mutableStateOf(false) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  val scope = rememberCoroutineScope()

  suspend fun load() {
    try { decks = ApiClient.get("api/flashcards"); errorMessage = null }
    catch (e: ApiException) { errorMessage = e.message }
  }
  LaunchedEffect(Unit) { load() }

  reviewing?.let { id -> CardReviewer(id, onBack = { reviewing = null }); return }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      TextButton(onClick = onBack) { Text("‹ Back", color = colors.primary) }
      Text("Flashcards", style = VesporType.title, color = colors.foreground, modifier = Modifier.weight(1f))
      TextButton(onClick = { showGenerate = true }) { Text("+ Generate", color = colors.primary) }
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
      items(decks) { deck ->
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(Dim.radius)).background(colors.card)
          .clickable { reviewing = deck.id }.padding(14.dp)) {
          Text(deck.title, style = VesporType.headline, color = colors.foreground, modifier = Modifier.weight(1f))
          Text("${deck.cardCount ?: 0} cards", style = VesporType.labelMono(10), color = colors.primary)
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }

  if (showGenerate) {
    GenerateHost(onClose = { showGenerate = false; scope.launch { load() } }) {
      SourceSheet(title = "Generate flashcards", showCount = true, buttonLabel = "Generate") { text, count, subjectId ->
        ApiClient.post<AiGenerate, DeckIdResponse>("api/ai/flashcards/generate", AiGenerate(text, null, count, subjectId))
      }
    }
  }
}

@Composable
private fun CardReviewer(deckId: String, onBack: () -> Unit) {
  val colors = Vespor.colors
  var deck by remember { mutableStateOf<FlashcardDeckDetail?>(null) }
  var index by remember { mutableIntStateOf(0) }
  var flipped by remember { mutableStateOf(false) }
  var errorMessage by remember { mutableStateOf<String?>(null) }

  LaunchedEffect(deckId) {
    try { deck = ApiClient.get("api/flashcards/$deckId") }
    catch (e: ApiException) { errorMessage = e.message }
  }

  Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
    Row(verticalAlignment = Alignment.CenterVertically) {
      TextButton(onClick = onBack) { Text("‹ Back", color = colors.primary) }
      Text("${index + 1} of ${deck?.flashcards?.size ?: 0}", style = VesporType.labelMono(), color = colors.mutedForeground, modifier = Modifier.weight(1f))
    }
    val card = deck?.flashcards?.getOrNull(index)
    card?.let { c ->
      VesporCard {
        Text(if (flipped) c.back else c.front, style = if (flipped) VesporType.body else VesporType.title,
          color = colors.foreground, modifier = Modifier.fillMaxWidth().padding(vertical = 60.dp))
      }
      Text("Tap card to flip", style = VesporType.labelMono(9), color = colors.mutedForeground)
      Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        if (index > 0) Button(onClick = { flipped = false; index-- }) { Text("Back") }
        Button(onClick = { flipped = false; if (index < (deck?.flashcards?.size ?: 1) - 1) index++ }, modifier = Modifier.weight(1f),
          colors = ButtonDefaults.buttonColors(containerColor = colors.primary, contentColor = colors.primaryForeground)) {
          Text(if (index < (deck?.flashcards?.size ?: 1) - 1) "Next" else "Done")
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
}

// ── Quiz ────────────────────────────────────────────────────────────────────

@Composable
private fun QuizScreen(onBack: () -> Unit) {
  val colors = Vespor.colors
  var session by remember { mutableStateOf<QuizSession?>(null) }
  var showGenerate by remember { mutableStateOf(false) }
  var current by remember { mutableIntStateOf(0) }
  var answers by remember { mutableStateOf(mapOf<String, Int>()) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  val scope = rememberCoroutineScope()

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      TextButton(onClick = onBack) { Text("‹ Back", color = colors.primary) }
      Text("Quiz", style = VesporType.title, color = colors.foreground, modifier = Modifier.weight(1f))
      TextButton(onClick = { showGenerate = true }) { Text("Generate", color = colors.primary) }
    }
    val s = session
    if (s == null) {
      Column(Modifier.padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("No active quiz. Generate one from your notes.", style = VesporType.caption, color = colors.mutedForeground)
      }
    } else if (s.completed) {
      LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
          Text("${s.score}/${s.total}", style = VesporType.display(44),
            color = if (s.score == s.total) colors.tertiary else if (s.score * 2 >= s.total) colors.primary else colors.critical)
          Text("Quiz complete", style = VesporType.headline, color = colors.foreground)
        }
        items(s.questions) { q ->
          VesporCard {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
              Text(q.question, style = VesporType.headline, color = colors.foreground)
              q.options.forEachIndexed { i, option ->
                Text(option, style = VesporType.caption,
                  color = when {
                    i == q.correctIndex -> colors.safe
                    i == q.selectedIndex -> colors.critical
                    else -> colors.foreground
                  })
              }
              q.explanation?.let { Text(it, style = VesporType.caption, color = colors.mutedForeground) }
            }
          }
        }
        item {
          Button(onClick = { session = null; showGenerate = true }, modifier = Modifier.fillMaxWidth(),
            colors = ButtonDefaults.buttonColors(containerColor = colors.primary, contentColor = colors.primaryForeground)) { Text("New quiz") }
        }
      }
    } else {
      val q = s.questions[current]
      Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Text(q.question, style = VesporType.title, color = colors.foreground)
        q.options.forEachIndexed { i, option ->
          Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(Dim.radius)).background(colors.card)
            .clickable { answers = answers + (q.id to i) }.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(if (answers[q.id] == i) "●" else "○", color = if (answers[q.id] == i) colors.primary else colors.border)
            Text(option, style = VesporType.body, color = colors.foreground, modifier = Modifier.padding(start = 8.dp))
          }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
          if (current > 0) Button(onClick = { current-- }) { Text("Back") }
          androidx.compose.foundation.layout.Spacer(Modifier.weight(1f))
          if (current < s.questions.size - 1) {
            Button(onClick = { current++ }, colors = ButtonDefaults.buttonColors(containerColor = colors.primary, contentColor = colors.primaryForeground)) { Text("Next") }
          } else {
            Button(onClick = {
              scope.launch {
                try {
                  ApiClient.post<QuizSubmit, QuizSubmitResult>("api/quiz/${s.id}/submit",
                    QuizSubmit(s.questions.map { QuizAnswer(it.id, answers[it.id] ?: 0) }))
                  session = ApiClient.get("api/quiz/${s.id}")
                } catch (e: ApiException) { errorMessage = e.message }
              }
            }, colors = ButtonDefaults.buttonColors(containerColor = colors.primary, contentColor = colors.primaryForeground)) { Text("Submit") }
          }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }

  if (showGenerate) {
    GenerateHost(onClose = { showGenerate = false }) {
      SourceSheet(title = "Generate quiz", showCount = true, buttonLabel = "Generate") { text, count, subjectId ->
        val r = ApiClient.post<QuizGenerate, SessionIdResponse>("api/ai/quiz/generate", QuizGenerate(text, count, subjectId))
        session = ApiClient.get("api/quiz/${r.sessionId}")
        current = 0; answers = emptyMap()
      }
    }
  }
}

// ── Explainer ───────────────────────────────────────────────────────────────

@Composable
private fun ExplainScreen(onBack: () -> Unit) {
  val colors = Vespor.colors
  var topic by remember { mutableStateOf("") }
  var level by remember { mutableStateOf("beginner") }
  var explanation by remember { mutableStateOf<Explanation?>(null) }
  var busy by remember { mutableStateOf(false) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  val scope = rememberCoroutineScope()

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      TextButton(onClick = onBack) { Text("‹ Back", color = colors.primary) }
      Text("Explainer", style = VesporType.title, color = colors.foreground)
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      item {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
          OutlinedTextField(topic, { topic = it }, placeholder = { Text("What do you want to understand?") }, modifier = Modifier.fillMaxWidth(), minLines = 2)
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("beginner" to "Beginner", "advanced" to "Advanced").forEach { (id, label) ->
              Text(label, modifier = Modifier.clip(RoundedCornerShape(Dim.radiusSmall))
                .background(if (level == id) colors.primary else colors.muted)
                .clickable { level = id }.padding(horizontal = 12.dp, vertical = 6.dp),
                style = VesporType.labelMono(11), color = if (level == id) colors.primaryForeground else colors.foreground)
            }
          }
          Button(onClick = {
            scope.launch {
              busy = true
              try {
                val r: ExplanationResponse = ApiClient.post("api/ai/explain", ExplainRequest(topic, level))
                explanation = r.explanation
                errorMessage = null
              } catch (e: ApiException) { errorMessage = e.message }
              busy = false
            }
          }, enabled = topic.isNotBlank() && !busy, modifier = Modifier.fillMaxWidth(),
            colors = ButtonDefaults.buttonColors(containerColor = colors.primary, contentColor = colors.primaryForeground)) {
            Text(if (busy) "Explaining…" else "Explain it")
          }
        }
      }
      explanation?.let { e ->
        item {
          VesporCard {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
              Text(e.title, style = VesporType.title, color = colors.foreground)
              Text(e.summary, style = VesporType.body, color = colors.mutedForeground)
              e.sections.forEach { section ->
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                  Text(section.heading, style = VesporType.headline, color = colors.primary)
                  Text(section.body, style = VesporType.body, color = colors.foreground)
                }
              }
            }
          }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
}

// ── Shared generate sheet plumbing ──────────────────────────────────────────

@Composable
fun SourceSheet(
  title: String,
  showCount: Boolean,
  buttonLabel: String,
  action: suspend (String, Int, String?) -> Unit,
) {
  val colors = Vespor.colors
  var text by remember { mutableStateOf("") }
  var count by remember { mutableIntStateOf(10) }
  var busy by remember { mutableStateOf(false) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  val scope = rememberCoroutineScope()

  Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
    Text(title, style = VesporType.title, color = colors.foreground)
    OutlinedTextField(text, { text = it }, placeholder = { Text("Paste or type your material…") }, modifier = Modifier.fillMaxWidth(), minLines = 4)
    if (showCount) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        Text("Count: $count", style = VesporType.body, color = colors.foreground, modifier = Modifier.weight(1f))
        TextButton(onClick = { count = (count - 1).coerceAtLeast(3) }) { Text("−") }
        TextButton(onClick = { count = (count + 1).coerceAtMost(30) }) { Text("+") }
      }
    }
    errorMessage?.let { Text(it, color = colors.critical, style = VesporType.caption) }
    Button(onClick = {
      scope.launch {
        busy = true
        try { action(text, count, null); errorMessage = null }
        catch (e: ApiException) { errorMessage = e.message }
        busy = false
      }
    }, enabled = text.isNotBlank() && !busy, modifier = Modifier.fillMaxWidth(),
      colors = ButtonDefaults.buttonColors(containerColor = colors.primary, contentColor = colors.primaryForeground)) {
      Text(if (busy) "Generating…" else buttonLabel)
    }
  }
}

@Composable
fun GenerateHost(onClose: () -> Unit, content: @Composable () -> Unit) {
  ModalBottomSheet(onDismissRequest = onClose, containerColor = Vespor.colors.card) {
    content()
  }
}

private val Dim = com.vespor.android.core.Dim
