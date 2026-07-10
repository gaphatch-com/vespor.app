package com.scholr.android

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.background
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Checklist
import androidx.compose.material.icons.filled.PieChart
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.clerk.api.Clerk
import com.clerk.ui.auth.AuthView
import com.scholr.android.core.Config
import com.scholr.android.core.Dim
import com.scholr.android.core.LogoMark
import com.scholr.android.core.Scholr
import com.scholr.android.core.ScholrCard
import com.scholr.android.core.ScholrTheme
import com.scholr.android.core.ScholrType
import com.scholr.android.feature.MainScaffold
import kotlinx.coroutines.delay

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    setContent {
      ScholrTheme {
        RootContent()
      }
    }
  }
}

/**
 * Top-level auth gate. Shows a splash while Clerk boots, then routes to the
 * signed-in app or the signed-out screen. Mirrors the web middleware's
 * protected-route behaviour and mobile-native's RootView.
 */
@Composable
private fun RootContent() {
  if (!Config.clerkConfigured) {
    SetupGateScreen()
    return
  }

  val isInitialized by Clerk.isInitialized.collectAsStateWithLifecycle()
  val user by Clerk.userFlow.collectAsStateWithLifecycle()

  var splashTimedOut by remember { mutableStateOf(false) }
  LaunchedEffect(Unit) {
    // If Clerk hasn't loaded after 3s (slow network / unreachable instance),
    // show the sign-in screen anyway so the splash doesn't spin forever.
    delay(3000)
    splashTimedOut = true
  }

  var showAuth by remember { mutableStateOf(false) }
  BackHandler(enabled = showAuth) { showAuth = false }

  when {
    !isInitialized && !splashTimedOut -> SplashScreen()
    user != null -> MainScaffold()
    showAuth -> AuthView()
    else -> SignedOutScreen(onSignIn = { showAuth = true })
  }
}

@Composable
private fun SplashScreen() {
  Column(
    modifier = Modifier.fillMaxSize(),
    verticalArrangement = Arrangement.Center,
    horizontalAlignment = Alignment.CenterHorizontally,
  ) {
    LogoMark(size = 64)
    Spacer(Modifier.size(16.dp))
    CircularProgressIndicator(color = Scholr.colors.primary)
  }
}

@Composable
private fun SignedOutScreen(onSignIn: () -> Unit) {
  val colors = Scholr.colors
  Column(
    modifier = Modifier.fillMaxSize().padding(28.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(20.dp),
  ) {
    Spacer(Modifier.weight(1f))
    LogoMark(size = 76)
    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
      Text("Scholr", style = ScholrType.largeTitle, color = colors.foreground)
      Text("Your academic second brain.", style = ScholrType.body, color = colors.mutedForeground)
    }
    Column(
      modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      FeatureRow(Icons.Filled.Checklist, "Subjects, notes, files & tasks")
      FeatureRow(Icons.Filled.PieChart, "Attendance + bunk calculator")
      FeatureRow(Icons.Filled.AutoAwesome, "AI study tools")
    }
    Spacer(Modifier.weight(1f))
    Button(
      onClick = onSignIn,
      modifier = Modifier.fillMaxWidth(),
      colors = ButtonDefaults.buttonColors(containerColor = colors.primary),
    ) {
      Text("Sign in / Create account", style = ScholrType.headline, color = Color.White)
    }
    Text(
      "India-first · Built for college students",
      style = ScholrType.caption,
      color = colors.mutedForeground,
    )
  }
}

@Composable
private fun FeatureRow(icon: ImageVector, text: String) {
  val colors = Scholr.colors
  Row(
    modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp),
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(10.dp),
  ) {
    Icon(icon, contentDescription = null, tint = colors.primary, modifier = Modifier.width(22.dp))
    Text(text, style = ScholrType.body, color = colors.foreground)
  }
}

/**
 * Shown when no Clerk publishable key is configured. Keeps the app runnable
 * out-of-the-box (builds green, launches) and tells whoever runs it what to do.
 */
@Composable
private fun SetupGateScreen() {
  val colors = Scholr.colors
  Column(
    modifier = Modifier.fillMaxSize().statusBarsPadding().padding(28.dp).padding(top = 40.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(18.dp),
  ) {
    LogoMark(size = 72)
    Text("Almost there", style = ScholrType.title, color = colors.foreground)
    Text(
      "Add a Clerk publishable key to enable sign-in.",
      style = ScholrType.body,
      color = colors.mutedForeground,
      textAlign = TextAlign.Center,
    )
    ScholrCard {
      Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        SetupStep(1, "Copy your dev publishable key (pk_test_…) from the Clerk dashboard.")
        SetupStep(2, "Set SCHOLR_CLERK_PUBLISHABLE_KEY in android-native/gradle.properties.")
        SetupStep(3, "Rebuild the app.")
      }
    }
    Text("API: ${Config.apiBaseUrl}", style = ScholrType.caption, color = colors.mutedForeground)
  }
}

@Composable
private fun SetupStep(n: Int, text: String) {
  val colors = Scholr.colors
  Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
    Box(
      modifier = Modifier.size(22.dp).clip(CircleShape).background(colors.primary),
      contentAlignment = Alignment.Center,
    ) {
      Text("$n", color = Color.White, style = ScholrType.caption)
    }
    Text(text, style = ScholrType.caption, color = colors.foreground)
  }
}
