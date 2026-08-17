package com.vespor.android.feature

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.School
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.clerk.api.Clerk
import com.vespor.android.core.ApiClient
import com.vespor.android.core.Subject
import com.vespor.android.core.Vespor
import com.vespor.android.core.VesporBackground

private fun onboardingDoneKey(userId: String) = "vespor:onboarding:done:$userId"

/** Root shell: onboarding gate, then the five-tab scaffold. */
@Composable
fun MainScaffold() {
  val user by Clerk.userFlow.collectAsStateWithLifecycle()
  val userId = user?.id
  val context = androidx.compose.ui.platform.LocalContext.current

  var onboardingIncomplete by remember { mutableStateOf<Boolean?>(null) }

  LaunchedEffect(userId) {
    // Account switch wipes client caches — accounts never share responses.
    ApiClient.resetCaches()
    if (userId == null) {
      onboardingIncomplete = null
      return@LaunchedEffect
    }
    val prefs = context.getSharedPreferences("vespor", 0)
    if (prefs.getBoolean(onboardingDoneKey(userId), false)) {
      onboardingIncomplete = false
      return@LaunchedEffect
    }
    // The API has no "onboarding completed" field — subjects count is the
    // proxy for accounts onboarded on the web before this app was installed.
    onboardingIncomplete = try {
      val subjects: List<Subject> = ApiClient.get("api/subjects")
      val empty = subjects.isEmpty()
      if (!empty) prefs.edit().putBoolean(onboardingDoneKey(userId), true).apply()
      empty
    } catch (e: Exception) {
      false // server unreachable — show the app; screens carry their own errors
    }
  }

  VesporBackground {
    when (onboardingIncomplete) {
      true -> OnboardingFlow(onFinished = {
        userId?.let {
          context.getSharedPreferences("vespor", 0)
            .edit().putBoolean(onboardingDoneKey(it), true).apply()
        }
        onboardingIncomplete = false
      })
      false -> TabScaffold()
      null -> Box(Modifier.fillMaxSize())
    }
  }
}

private data class Tab(val label: String, val icon: ImageVector)

private val tabs = listOf(
  Tab("Today", Icons.Filled.LightMode),
  Tab("Subjects", Icons.Filled.MenuBook),
  Tab("AI", Icons.Filled.AutoAwesome),
  Tab("Library", Icons.Filled.School),
  Tab("Profile", Icons.Filled.Person),
)

@Composable
private fun TabScaffold() {
  val colors = Vespor.colors
  var selected by remember { mutableIntStateOf(0) }

  Scaffold(
    containerColor = colors.background,
    bottomBar = {
      NavigationBar(containerColor = colors.card) {
        tabs.forEachIndexed { index, tab ->
          NavigationBarItem(
            selected = selected == index,
            onClick = { selected = index },
            icon = { Icon(tab.icon, contentDescription = tab.label) },
            label = { Text(tab.label) },
            colors = NavigationBarItemDefaults.colors(
              selectedIconColor = colors.primary,
              selectedTextColor = colors.primary,
              indicatorColor = colors.secondary,
              unselectedIconColor = colors.mutedForeground,
              unselectedTextColor = colors.mutedForeground,
            ),
          )
        }
      }
    },
  ) { padding ->
    Box(Modifier.fillMaxSize().padding(padding)) {
      when (selected) {
        0 -> TodayScreen()
        1 -> SubjectsScreen()
        2 -> AiHomeScreen()
        3 -> LibraryScreen()
        4 -> ProfileScreen()
      }
    }
  }
}
