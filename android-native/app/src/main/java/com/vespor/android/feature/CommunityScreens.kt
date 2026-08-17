package com.vespor.android.feature

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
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
import com.clerk.api.Clerk
import com.vespor.android.core.ApiClient
import com.vespor.android.core.ApiException
import com.vespor.android.core.CommunityFile
import com.vespor.android.core.CommunityResponse
import com.vespor.android.core.Digest
import com.vespor.android.core.Dim
import com.vespor.android.core.DownloadResponse
import com.vespor.android.core.UserMe
import com.vespor.android.core.Vespor
import com.vespor.android.core.VesporCard
import com.vespor.android.core.VesporType
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// ── Community library ───────────────────────────────────────────────────────

@Composable
fun LibraryScreen() {
  val colors = Vespor.colors
  var files by remember { mutableStateOf<List<CommunityFile>>(emptyList()) }
  var canUpload by remember { mutableStateOf(false) }
  var search by remember { mutableStateOf("") }
  var stream by remember { mutableStateOf<String?>(null) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  val scope = rememberCoroutineScope()
  val context = LocalContext.current

  suspend fun load() {
    try {
      val query = buildMap {
        stream?.let { put("stream", it) }
        if (search.isNotBlank()) put("q", search)
      }
      val r: CommunityResponse = ApiClient.get("api/community", query)
      files = r.files; canUpload = r.canUpload
      errorMessage = null
    } catch (e: ApiException) { errorMessage = e.message }
  }
  LaunchedEffect(Unit) { load() }
  LaunchedEffect(search) { delay(400); load() }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      Text("Library", style = VesporType.title, color = colors.foreground, modifier = Modifier.weight(1f))
    }
    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp), contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 16.dp)) {
      item {
        Chip("All", stream == null) { stream = null; scope.launch { load() } }
      }
      items(listOf("ENGINEERING", "MEDICAL", "COMMERCE", "OTHER")) { s ->
        Chip(s.lowercase().replaceFirstChar { it.uppercase() }, stream == s) { stream = s; scope.launch { load() } }
      }
    }
    OutlinedTextField(search, { search = it }, placeholder = { Text("Search shared notes") },
      modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), singleLine = true)
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      items(files) { file ->
        VesporCard {
          Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(file.title, style = VesporType.headline, color = colors.foreground, modifier = Modifier.weight(1f))
              TextButton(onClick = {
                scope.launch {
                  try {
                    val r: DownloadResponse = ApiClient.get("api/community/${file.id}/download")
                    context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(r.url)))
                  } catch (e: ApiException) { errorMessage = e.message }
                }
              }) { Text("Open", color = colors.primary) }
            }
            if (file.verified) Text("✓ Verified", style = VesporType.labelMono(9), color = colors.tertiary)
            file.stream?.let { Text(it.replaceFirstChar { c -> c.uppercase() } + " · ${file.downloads} downloads",
              style = VesporType.labelMono(9), color = colors.mutedForeground) }
            file.description?.takeIf { it.isNotBlank() }?.let { Text(it, style = VesporType.caption, color = colors.mutedForeground, maxLines = 2) }
          }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
}

@Composable
private fun Chip(label: String, selected: Boolean, onClick: () -> Unit) {
  val colors = Vespor.colors
  Text(label, modifier = Modifier.clip(RoundedCornerShape(20.dp))
    .background(if (selected) colors.primary else colors.card)
    .clickable(onClick = onClick).padding(horizontal = 12.dp, vertical = 6.dp),
    style = VesporType.labelMono(11), color = if (selected) colors.primaryForeground else colors.foreground)
}

// ── Digest briefing ─────────────────────────────────────────────────────────

@Composable
fun DigestScreen(onBack: (() -> Unit)? = null) {
  val colors = Vespor.colors
  var digest by remember { mutableStateOf<Digest?>(null) }
  var errorMessage by remember { mutableStateOf<String?>(null) }

  suspend fun load() {
    try { digest = ApiClient.get("api/digest"); errorMessage = null }
    catch (e: ApiException) { errorMessage = e.message }
  }
  LaunchedEffect(Unit) { load() }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
      onBack?.let { TextButton(onClick = it) { Text("‹ Back", color = colors.primary) } }
      Text("Briefing", style = VesporType.title, color = colors.foreground)
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      val d = digest
      if (d == null) {
        item { if (errorMessage == null) CircularProgressIndicator(color = colors.primary) }
      } else {
        item {
          Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
            d.name?.let { Text("Good morning, $it", style = VesporType.title, color = colors.foreground) }
            Text(d.headline, style = VesporType.caption, color = colors.mutedForeground)
          }
        }
        if (d.isEmpty) {
          item { Text("Nothing on the board today. Enjoy the quiet.", style = VesporType.body, color = colors.mutedForeground) }
        }
        if (d.classes.isNotEmpty()) {
          item {
            VesporCard {
              Text("CLASSES TODAY", style = VesporType.labelMono(), color = colors.mutedForeground)
              d.classes.forEach { c ->
                Row { Text(c.time, style = VesporType.labelMono(13), color = colors.primary)
                  Text(c.subject, style = VesporType.body, color = colors.foreground, modifier = Modifier.padding(start = 8.dp)) }
              }
            }
          }
        }
        if (d.tasks.isNotEmpty()) {
          item {
            VesporCard {
              Text("TASKS", style = VesporType.labelMono(), color = colors.mutedForeground)
              d.tasks.forEach { t ->
                Row { Text(t.title, style = VesporType.body, color = colors.foreground, modifier = Modifier.weight(1f))
                  if (t.overdue) Text("OVERDUE", style = VesporType.labelMono(9), color = colors.critical) }
              }
            }
          }
        }
        if (d.warnings.isNotEmpty()) {
          item {
            VesporCard {
              Text("ATTENDANCE", style = VesporType.labelMono(), color = colors.mutedForeground)
              d.warnings.forEach { w ->
                Text(w.sentence, style = VesporType.caption,
                  color = if (w.state == "critical") colors.critical else colors.caution)
              }
            }
          }
        }
        if (d.exams.isNotEmpty()) {
          item {
            VesporCard {
              Text("EXAMS COMING UP", style = VesporType.labelMono(), color = colors.mutedForeground)
              d.exams.forEach { e ->
                Row { Text(e.title, style = VesporType.body, color = colors.foreground, modifier = Modifier.weight(1f))
                  Text(if (e.inDays <= 0) "today" else "in ${e.inDays}d", style = VesporType.labelMono(10),
                    color = if (e.inDays <= 3) colors.critical else colors.mutedForeground) }
              }
            }
          }
        }
        if (d.unmarkedCount > 0) {
          item { Text("${d.unmarkedCount} classes unmarked", style = VesporType.labelMono(10), color = colors.mutedForeground) }
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
}

// ── Profile ─────────────────────────────────────────────────────────────────

@Composable
fun ProfileScreen() {
  val colors = Vespor.colors
  var me by remember { mutableStateOf<UserMe?>(null) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  val scope = rememberCoroutineScope()

  LaunchedEffect(Unit) {
    try { me = ApiClient.get("api/user/me") }
    catch (e: ApiException) { errorMessage = e.message }
  }

  Column(Modifier.fillMaxSize()) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp)) {
      Text("Profile", style = VesporType.title, color = colors.foreground)
    }
    LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      me?.let { u ->
        item {
          VesporCard {
            Text(u.name ?: "Student", style = VesporType.title, color = colors.foreground)
            u.email?.let { Text(it, style = VesporType.caption, color = colors.mutedForeground) }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              Text(if (u.plan == "PRO") "PRO" else "FREE", style = VesporType.labelMono(10),
                color = if (u.plan == "PRO") colors.primaryForeground else colors.mutedForeground,
                modifier = Modifier.clip(RoundedCornerShape(20.dp))
                  .background(if (u.plan == "PRO") colors.gold else colors.muted).padding(horizontal = 8.dp, vertical = 3.dp))
              u.studentProfile?.stream?.let { Text(it.replaceFirstChar { c -> c.uppercase() }, style = VesporType.labelMono(10), color = colors.mutedForeground) }
            }
          }
        }
        u.studentProfile?.let { p ->
          item {
            VesporCard {
              Text("STUDENT PROFILE", style = VesporType.labelMono(), color = colors.mutedForeground)
              p.branch?.let { Text("Branch: $it", style = VesporType.body, color = colors.foreground) }
              p.year?.let { Text("Year: $it", style = VesporType.body, color = colors.foreground) }
            }
          }
        }
        u.storageUsed?.let { storage ->
          item {
            VesporCard {
              Row {
                Text("Storage used", style = VesporType.body, color = colors.foreground, modifier = Modifier.weight(1f))
                Text("${(storage / 1_048_576).toInt()} MB", style = VesporType.labelMono(10), color = colors.mutedForeground)
              }
            }
          }
        }
      }
      item {
        Button(onClick = {
          scope.launch {
            ApiClient.resetCaches()
            Clerk.auth.signOut()
          }
        }, modifier = Modifier.fillMaxWidth(),
          colors = ButtonDefaults.buttonColors(containerColor = colors.card, contentColor = colors.critical)) {
          Text("Sign out")
        }
      }
    }
  }
  errorMessage?.let { ErrorBanner(it) { errorMessage = null } }
}
