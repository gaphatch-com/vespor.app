package com.vespor.android.feature

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.Checklist
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.PieChart
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.vespor.android.core.Vespor

private enum class Tab(val route: String, val label: String, val icon: ImageVector) {
  HOME("dashboard", "Home", Icons.Filled.Home),
  SUBJECTS("subjects", "Subjects", Icons.AutoMirrored.Filled.MenuBook),
  ATTENDANCE("attendance", "Attendance", Icons.Filled.PieChart),
  TASKS("tasks", "Tasks", Icons.Filled.Checklist),
  SETTINGS("settings", "Settings", Icons.Filled.Settings),
}

@Composable
fun MainScaffold() {
  val navController = rememberNavController()
  val session = remember { SessionStore() }
  val colors = Vespor.colors

  CompositionLocalProvider(LocalSession provides session) {
    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route

    Scaffold(
      containerColor = colors.background,
      bottomBar = {
        // tonalElevation = 0: Material3 otherwise blends a surface-tint scrim
        // over containerColor, so the bar renders as a lifted, slightly tinted
        // card instead of the exact #1A1713 the iOS tab bar and the web's
        // `.glass` bottom nav use. v2 is a flat dark identity — no tonal lift.
        NavigationBar(containerColor = colors.card, tonalElevation = 0.dp) {
          Tab.entries.forEach { tab ->
            val selected = currentRoute == tab.route
            NavigationBarItem(
              selected = selected,
              onClick = {
                if (currentRoute != tab.route) {
                  navController.navigate(tab.route) {
                    popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                    launchSingleTop = true
                    restoreState = true
                  }
                }
              },
              icon = { Icon(tab.icon, contentDescription = tab.label) },
              label = { Text(tab.label) },
              colors = NavigationBarItemDefaults.colors(
                selectedIconColor = colors.primary,
                selectedTextColor = colors.primary,
                indicatorColor = colors.primary.copy(alpha = 0.14f),
                unselectedIconColor = colors.mutedForeground,
                unselectedTextColor = colors.mutedForeground,
              ),
            )
          }
        }
      },
    ) { innerPadding ->
      NavHost(
        navController = navController,
        startDestination = Tab.HOME.route,
        modifier = Modifier.padding(innerPadding),
      ) {
        composable(Tab.HOME.route) {
          DashboardScreen(onOpenSubject = { navController.navigate("subjectDetail/$it") })
        }
        composable(Tab.SUBJECTS.route) {
          SubjectsScreen(onOpenSubject = { navController.navigate("subjectDetail/$it") })
        }
        composable(Tab.ATTENDANCE.route) {
          AttendanceListScreen(onOpenSubject = { navController.navigate("attendanceDetail/$it") })
        }
        composable(Tab.TASKS.route) { TasksScreen() }
        composable(Tab.SETTINGS.route) { SettingsScreen() }

        composable("subjectDetail/{id}") { entry ->
          SubjectDetailScreen(
            subjectId = entry.arguments?.getString("id").orEmpty(),
            onOpenAttendance = { navController.navigate("attendanceDetail/$it") },
            onOpenNotes = { navController.navigate("subjectNotes/$it") },
            onBack = { navController.popBackStack() },
          )
        }
        composable("attendanceDetail/{id}") { entry ->
          AttendanceDetailScreen(
            subjectId = entry.arguments?.getString("id").orEmpty(),
            onBack = { navController.popBackStack() },
          )
        }
        composable("subjectNotes/{id}") { entry ->
          NotesScreen(
            subjectId = entry.arguments?.getString("id").orEmpty(),
            onBack = { navController.popBackStack() },
          )
        }
      }
    }
  }
}
