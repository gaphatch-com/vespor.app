package com.vespor.android.feature

import android.app.DatePickerDialog
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Checklist
import androidx.compose.material.icons.outlined.Circle
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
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
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.vespor.android.core.ApiClient
import com.vespor.android.core.Chip
import com.vespor.android.core.CreateTaskBody
import com.vespor.android.core.Dim
import com.vespor.android.core.EmptyState
import com.vespor.android.core.ErrorState
import com.vespor.android.core.Fmt
import com.vespor.android.core.LoadState
import com.vespor.android.core.LoadingCenter
import com.vespor.android.core.Vespor
import com.vespor.android.core.VesporCard
import com.vespor.android.core.VesporType
import com.vespor.android.core.SectionHeader
import com.vespor.android.core.TaskItem
import com.vespor.android.core.TaskPriority
import com.vespor.android.core.ToggleTaskBody
import com.vespor.android.core.displayMessage
import com.vespor.android.core.tint
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

class TasksState {
  var state by mutableStateOf<LoadState<List<TaskItem>>>(LoadState.Loading)

  suspend fun load() {
    if (state !is LoadState.Loaded) state = LoadState.Loading
    try {
      state = LoadState.Loaded(ApiClient.get<List<TaskItem>>("/api/tasks"))
    } catch (e: Exception) {
      if (state !is LoadState.Loaded) state = LoadState.Failed(e.displayMessage())
    }
  }

  suspend fun toggle(task: TaskItem) {
    try {
      ApiClient.put<ToggleTaskBody, TaskItem>("/api/tasks/${task.id}", ToggleTaskBody(!task.completed))
    } finally {
      load()
    }
  }

  suspend fun create(title: String, details: String?, dueAt: Instant?, priority: TaskPriority) {
    ApiClient.post<CreateTaskBody, TaskItem>(
      "/api/tasks",
      CreateTaskBody(
        title = title,
        details = details?.takeUnless { it.isEmpty() },
        dueAt = dueAt?.toString(),
        priority = priority.raw,
        subjectId = null,
      ),
    )
    load()
  }

  suspend fun delete(task: TaskItem) {
    try {
      ApiClient.delete("/api/tasks/${task.id}")
    } finally {
      load()
    }
  }
}

@Composable
fun TasksScreen() {
  val vm = remember { TasksState() }
  var showCreate by remember { mutableStateOf(false) }
  val scope = rememberCoroutineScope()
  LaunchedEffect(Unit) { vm.load() }

  Column(Modifier.fillMaxSize()) {
    ScreenHeader(
      title = "Tasks",
      actionIcon = Icons.Filled.Add,
      actionDescription = "Add task",
      onAction = { showCreate = true },
    )
    when (val s = vm.state) {
      is LoadState.Loading -> LoadingCenter()
      is LoadState.Failed -> ErrorState(s.message) { scope.launch { vm.load() } }
      is LoadState.Loaded -> {
        if (s.value.isEmpty()) {
          EmptyState(
            icon = Icons.Filled.Checklist,
            title = "No tasks",
            message = "Track assignments and deadlines here.",
            actionLabel = "Add task",
            onAction = { showCreate = true },
          )
        } else {
          val open = s.value.filter { !it.completed }
          val done = s.value.filter { it.completed }
          LazyColumn(
            modifier = Modifier.fillMaxSize().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(Dim.gap),
          ) {
            if (open.isNotEmpty()) {
              item { SectionHeader("Open (${open.size})") }
              items(open, key = { it.id }) { TaskRow(it, onToggle = { scope.launch { vm.toggle(it) } }) }
            }
            if (done.isNotEmpty()) {
              item { SectionHeader("Completed (${done.size})") }
              items(done, key = { it.id }) { TaskRow(it, onToggle = { scope.launch { vm.toggle(it) } }) }
            }
          }
        }
      }
    }
  }

  if (showCreate) {
    TaskEditorDialog(
      onDismiss = { showCreate = false },
      onSave = { title, details, dueAt, priority ->
        vm.create(title, details, dueAt, priority)
        showCreate = false
      },
    )
  }
}

@Composable
fun TaskRow(task: TaskItem, onToggle: (() -> Unit)?, modifier: Modifier = Modifier) {
  val colors = Vespor.colors
  VesporCard(modifier = modifier) {
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.Top) {
      Icon(
        imageVector = if (task.completed) Icons.Filled.CheckCircle else Icons.Outlined.Circle,
        contentDescription = if (task.completed) "Completed" else "Mark done",
        tint = if (task.completed) colors.tertiary else colors.mutedForeground,
        modifier = if (onToggle != null) Modifier.clickable(onClick = onToggle) else Modifier,
      )
      Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(
          task.title,
          style = VesporType.bodyMedium,
          color = colors.foreground,
          textDecoration = if (task.completed) TextDecoration.LineThrough else null,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
          Chip(task.priority.label, tint = task.priority.tint())
          task.dueAt?.let { due ->
            val overdue = due.isBefore(Instant.now()) && !task.completed
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
              Icon(Icons.Filled.CalendarMonth, contentDescription = null, tint = if (overdue) colors.destructive else colors.mutedForeground, modifier = Modifier.padding(0.dp))
              Text(Fmt.dueLabel(due), style = VesporType.caption, color = if (overdue) colors.destructive else colors.mutedForeground)
            }
          }
        }
      }
    }
  }
}

@Composable
private fun TaskEditorDialog(
  onDismiss: () -> Unit,
  onSave: suspend (title: String, details: String?, dueAt: Instant?, priority: TaskPriority) -> Unit,
) {
  val colors = Vespor.colors
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  var title by remember { mutableStateOf("") }
  var details by remember { mutableStateOf("") }
  var priority by remember { mutableStateOf(TaskPriority.MEDIUM) }
  var hasDue by remember { mutableStateOf(false) }
  var dueDate by remember { mutableStateOf(LocalDate.now().plusDays(1)) }
  var saving by remember { mutableStateOf(false) }
  var error by remember { mutableStateOf<String?>(null) }

  AlertDialog(
    onDismissRequest = onDismiss,
    containerColor = colors.card,
    title = { Text("New task", color = colors.foreground) },
    text = {
      Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        OutlinedTextField(
          value = title, onValueChange = { title = it }, label = { Text("Title") },
          singleLine = true, modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
          value = details, onValueChange = { details = it }, label = { Text("Details (optional)") },
          modifier = Modifier.fillMaxWidth(),
        )
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          TaskPriority.entries.forEach { p ->
            val selected = p == priority
            Text(
              text = p.label,
              style = VesporType.caption,
              color = if (selected) p.tint() else colors.mutedForeground,
              modifier = Modifier
                .clip(RoundedCornerShape(Dim.radiusSmall))
                .then(if (selected) Modifier.background(p.tint().copy(alpha = 0.15f)) else Modifier.border(1.dp, colors.border, RoundedCornerShape(Dim.radiusSmall)))
                .clickable { priority = p }
                .padding(horizontal = 14.dp, vertical = 8.dp),
            )
          }
        }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          Switch(checked = hasDue, onCheckedChange = { hasDue = it })
          Text("Set a due date", style = VesporType.body, color = colors.foreground, modifier = Modifier.weight(1f))
          if (hasDue) {
            TextButton(onClick = {
              DatePickerDialog(
                context,
                { _, y, m, d -> dueDate = LocalDate.of(y, m + 1, d) },
                dueDate.year, dueDate.monthValue - 1, dueDate.dayOfMonth,
              ).show()
            }) {
              Text(Fmt.mediumDate(dueDate.atTime(23, 59).atZone(ZoneId.systemDefault()).toInstant()), color = colors.primary)
            }
          }
        }
        error?.let { Text(it, style = VesporType.caption, color = colors.destructive) }
      }
    },
    confirmButton = {
      TextButton(
        enabled = title.isNotBlank() && !saving,
        onClick = {
          saving = true
          error = null
          scope.launch {
            try {
              val due = if (hasDue) dueDate.atTime(23, 59).atZone(ZoneId.systemDefault()).toInstant() else null
              onSave(title.trim(), details.trim(), due, priority)
            } catch (e: Exception) {
              error = e.displayMessage()
              saving = false
            }
          }
        },
      ) { Text("Save", color = colors.primary) }
    },
    dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel", color = colors.mutedForeground) } },
  )
}
