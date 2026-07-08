package com.scholr.android.feature

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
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
import com.clerk.api.Clerk
import com.clerk.ui.userbutton.UserButton
import com.scholr.android.BuildConfig
import com.scholr.android.core.Chip
import com.scholr.android.core.Config
import com.scholr.android.core.Dim
import com.scholr.android.core.Fmt
import com.scholr.android.core.Scholr
import com.scholr.android.core.ScholrCard
import com.scholr.android.core.ScholrType
import com.scholr.android.core.StudentStream
import kotlinx.coroutines.launch

@Composable
fun SettingsScreen() {
  val colors = Scholr.colors
  val session = LocalSession.current
  val scope = rememberCoroutineScope()
  var signingOut by remember { mutableStateOf(false) }
  LaunchedEffect(Unit) { session.loadIfNeeded() }

  val user = session.user

  Column(Modifier.fillMaxSize()) {
    ScreenHeader(title = "Settings")
    Column(
      modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(Dim.gap),
    ) {
      // Profile card — Clerk's native account UI (profile, sessions, sign-out).
      ScholrCard {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
          UserButton()
          Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(user?.displayName ?: "Your account", style = ScholrType.headline, color = colors.foreground)
            user?.email?.takeUnless { it.isEmpty() }?.let {
              Text(it, style = ScholrType.caption, color = colors.mutedForeground)
            }
          }
        }
      }

      // Plan card
      ScholrCard {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
          Text("Plan", style = ScholrType.headline, color = colors.foreground)
          Row(verticalAlignment = Alignment.CenterVertically) {
            val pro = user?.isPro == true
            Chip(if (pro) "Student Pro" else "Free", tint = if (pro) colors.secondary else colors.mutedForeground)
            Column(Modifier.weight(1f)) {}
            if (user?.isPro != true) {
              Text("₹99/mo to upgrade", style = ScholrType.caption, color = colors.mutedForeground)
            }
          }
          StudentStream.fromRaw(user?.studentProfile?.stream)?.let { stream ->
            HorizontalDivider(color = colors.border)
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text("Stream", style = ScholrType.body, color = colors.mutedForeground, modifier = Modifier.weight(1f))
              Text(stream.label, style = ScholrType.bodyMedium, color = colors.foreground)
            }
          }
        }
      }

      // Storage card
      user?.storageUsed?.let { used ->
        val cap = (if (user.isPro) 10.0 else 1.0) * 1024 * 1024 * 1024
        ScholrCard {
          Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Storage", style = ScholrType.headline, color = colors.foreground)
            LinearProgressIndicator(
              progress = { (used / cap).coerceIn(0.0, 1.0).toFloat() },
              color = colors.primary,
              trackColor = colors.border,
              modifier = Modifier.fillMaxWidth(),
            )
            Text("${Fmt.bytes(used)} of ${Fmt.bytes(cap)} used", style = ScholrType.caption, color = colors.mutedForeground)
          }
        }
      }

      // About card
      ScholrCard {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
          Text("About", style = ScholrType.headline, color = colors.foreground)
          AboutRow("Version", BuildConfig.VERSION_NAME)
          AboutRow("Backend", Config.apiHost)
          Text("Native Android · shares the Scholr web backend", style = ScholrType.caption, color = colors.mutedForeground)
        }
      }

      // Sign out
      OutlinedButton(
        onClick = {
          signingOut = true
          scope.launch {
            Clerk.auth.signOut()
            signingOut = false
          }
        },
        enabled = !signingOut,
        modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = colors.destructive),
      ) {
        Text("Sign out", style = ScholrType.headline)
      }
    }
  }
}

@Composable
private fun AboutRow(label: String, value: String) {
  val colors = Scholr.colors
  Row(verticalAlignment = Alignment.CenterVertically) {
    Text(label, style = ScholrType.body, color = colors.mutedForeground, modifier = Modifier.weight(1f))
    Text(value, style = ScholrType.bodyMedium, color = colors.foreground)
  }
}
