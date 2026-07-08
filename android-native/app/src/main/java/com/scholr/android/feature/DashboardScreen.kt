package com.scholr.android.feature

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Checklist
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.scholr.android.core.ApiClient
import com.scholr.android.core.Chip
import com.scholr.android.core.Dim
import com.scholr.android.core.EmptyState
import com.scholr.android.core.ErrorState
import com.scholr.android.core.LoadState
import com.scholr.android.core.LoadingCenter
import com.scholr.android.core.Scholr
import com.scholr.android.core.ScholrType
import com.scholr.android.core.SectionHeader
import com.scholr.android.core.StatCard
import com.scholr.android.core.StudentStream
import com.scholr.android.core.Subject
import com.scholr.android.core.TaskItem
import com.scholr.android.core.displayMessage
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import java.time.Instant

private class DashboardState {
  var subjects by mutableStateOf<List<Subject>>(emptyList())
  var tasks by mutableStateOf<List<TaskItem>>(emptyList())
  var state by mutableStateOf<LoadState<Unit>>(LoadState.Loading)

  val openTasks: List<TaskItem>
    get() = tasks.filter { !it.completed }
      .sortedBy { it.dueAt ?: Instant.MAX }

  val dueSoon: List<TaskItem> get() = openTasks.take(4)

  suspend fun load() {
    val hadData = subjects.isNotEmpty() || tasks.isNotEmpty()
    if (!hadData) state = LoadState.Loading
    try {
      coroutineScope {
        val s = async { ApiClient.get<List<Subject>>("/api/subjects") }
        val t = async { ApiClient.get<List<TaskItem>>("/api/tasks") }
        subjects = s.await()
        tasks = t.await()
      }
      SubjectCache.put(subjects)
      state = LoadState.Loaded(Unit)
    } catch (e: Exception) {
      if (!hadData) state = LoadState.Failed(e.displayMessage())
    }
  }
}

@Composable
fun DashboardScreen(onOpenSubject: (String) -> Unit) {
  val vm = remember { DashboardState() }
  val session = LocalSession.current
  LaunchedEffect(Unit) {
    vm.load()
    session.loadIfNeeded()
  }

  Column(Modifier.fillMaxSize()) {
    ScreenHeader(title = "Home")
    when (val s = vm.state) {
      is LoadState.Loading -> LoadingCenter()
      is LoadState.Failed -> ErrorState(s.message) { /* retry */ }
      is LoadState.Loaded -> DashboardContent(vm, onOpenSubject)
    }
  }
}

@Composable
private fun DashboardContent(vm: DashboardState, onOpenSubject: (String) -> Unit) {
  val colors = Scholr.colors
  val user = LocalSession.current.user

  LazyColumn(
    modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp),
    verticalArrangement = Arrangement.spacedBy(18.dp),
    contentPadding = androidx.compose.foundation.layout.PaddingValues(bottom = 24.dp),
  ) {
    item {
      Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        androidx.compose.material3.Text(
          "Hi, ${user?.displayName ?: "there"} 👋",
          style = ScholrType.title,
          color = colors.foreground,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
          StudentStream.fromRaw(user?.studentProfile?.stream)?.let { Chip(it.label) }
          val pro = user?.isPro == true
          Chip(if (pro) "Student Pro" else "Free", tint = if (pro) colors.secondary else colors.mutedForeground)
        }
      }
    }

    item {
      Row(horizontalArrangement = Arrangement.spacedBy(Dim.gap)) {
        StatCard("${vm.subjects.size}", "Subjects", Icons.AutoMirrored.Filled.MenuBook, Modifier.weight(1f))
        StatCard("${vm.openTasks.size}", "Open tasks", Icons.Filled.Checklist, Modifier.weight(1f), tint = colors.secondary)
      }
    }

    if (vm.dueSoon.isNotEmpty()) {
      item { SectionHeader("Due soon") }
      items(vm.dueSoon, key = { it.id }) { task ->
        TaskRow(task = task, onToggle = null)
      }
    }

    if (vm.subjects.isNotEmpty()) {
      item { SectionHeader("Your subjects") }
      items(vm.subjects.take(5), key = { it.id }) { subject ->
        SubjectRow(subject = subject, onClick = { onOpenSubject(subject.id) })
      }
    } else {
      item {
        EmptyState(
          icon = Icons.Filled.AutoAwesome,
          title = "Let's set up your space",
          message = "Add your first subject from the Subjects tab to get started.",
        )
      }
    }
  }
}
