package com.vespor.android.core

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Parses "#RRGGBB" / "RRGGBBAA" into a Compose [Color]. */
fun colorFromHex(hex: String): Color {
  val s = hex.trim().removePrefix("#")
  return try {
    when (s.length) {
      8 -> {
        val v = s.toLong(16)
        Color(
          red = ((v shr 24) and 0xFF) / 255f,
          green = ((v shr 16) and 0xFF) / 255f,
          blue = ((v shr 8) and 0xFF) / 255f,
          alpha = (v and 0xFF) / 255f,
        )
      }
      else -> Color(("FF" + s.padStart(6, '0')).toLong(16))
    }
  } catch (_: Exception) {
    VesporPalette.primaryLight
  }
}

/** Design tokens (mirrors frontend/src/app/globals.css MD3 vars + Theme.swift). */
data class VesporColors(
  val background: Color,
  val surface: Color,
  val card: Color,
  val foreground: Color,
  val mutedForeground: Color,
  val border: Color,
  val primary: Color,
  val secondary: Color,
  val tertiary: Color,
  val destructive: Color,
)

private object VesporPalette {
  val primaryLight = colorFromHex("#3525CD")
}

private val LightColors = VesporColors(
  background = colorFromHex("#FFFFFF"),
  surface = colorFromHex("#F7F7FB"),
  card = colorFromHex("#FFFFFF"),
  foreground = colorFromHex("#0F0E1A"),
  mutedForeground = colorFromHex("#5B5A6E"),
  border = colorFromHex("#E4E3EF"),
  primary = colorFromHex("#3525CD"),
  secondary = colorFromHex("#9D4300"),
  tertiary = colorFromHex("#005338"),
  destructive = colorFromHex("#DC2626"),
)

private val DarkColors = VesporColors(
  background = colorFromHex("#0A0A0A"),
  surface = colorFromHex("#101010"),
  card = colorFromHex("#141414"),
  foreground = colorFromHex("#F2F0EC"),
  mutedForeground = colorFromHex("#A8A49B"),
  border = colorFromHex("#292929"),
  primary = colorFromHex("#CF6D4C"),
  secondary = colorFromHex("#C57025"),
  tertiary = colorFromHex("#3B9C7D"),
  destructive = colorFromHex("#E05252"),
)

val LocalVesporColors = staticCompositionLocalOf { LightColors }

/** Convenience accessor: `Vespor.colors.primary`. */
object Vespor {
  val colors: VesporColors
    @Composable get() = LocalVesporColors.current
}

// Typography — Manrope/Inter aren't bundled; approximate with the system default
// (like mobile-native does). Numbers/headings lean heavier.
object VesporType {
  val largeTitle = TextStyle(fontSize = 28.sp, fontWeight = FontWeight.ExtraBold)
  val title = TextStyle(fontSize = 22.sp, fontWeight = FontWeight.Bold)
  val headline = TextStyle(fontSize = 17.sp, fontWeight = FontWeight.SemiBold)
  val body = TextStyle(fontSize = 16.sp, fontWeight = FontWeight.Normal)
  val bodyMedium = TextStyle(fontSize = 16.sp, fontWeight = FontWeight.Medium)
  val caption = TextStyle(fontSize = 13.sp, fontWeight = FontWeight.Normal)
  val chip = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
  fun stat(size: Int = 28) = TextStyle(fontSize = size.sp, fontWeight = FontWeight.ExtraBold)
}

object Dim {
  val radius = 12.dp
  val radiusSmall = 8.dp
  val cardPadding = 16.dp
  val gap = 12.dp
}

// Enum tints (kept out of Models.kt so those stay Compose-free).
@Composable fun TaskPriority.tint(): Color = when (this) {
  TaskPriority.LOW -> Vespor.colors.tertiary
  TaskPriority.MEDIUM -> Vespor.colors.secondary
  TaskPriority.HIGH -> Vespor.colors.destructive
}

@Composable fun AttendanceStatus.tint(): Color = when (this) {
  AttendanceStatus.PRESENT -> Vespor.colors.tertiary
  AttendanceStatus.LATE -> Vespor.colors.secondary
  AttendanceStatus.ABSENT -> Vespor.colors.destructive
}

@Composable fun Subject.accent(): Color =
  color?.takeIf { it.startsWith("#") }?.let { colorFromHex(it) } ?: Vespor.colors.primary

@Composable
fun VesporTheme(content: @Composable () -> Unit) {
  val dark = isSystemInDarkTheme()
  val colors = if (dark) DarkColors else LightColors

  val material = if (dark) {
    darkColorScheme(
      primary = colors.primary,
      onPrimary = Color.White,
      background = colors.background,
      onBackground = colors.foreground,
      surface = colors.card,
      onSurface = colors.foreground,
      surfaceVariant = colors.surface,
      outline = colors.border,
      error = colors.destructive,
    )
  } else {
    lightColorScheme(
      primary = colors.primary,
      onPrimary = Color.White,
      background = colors.background,
      onBackground = colors.foreground,
      surface = colors.card,
      onSurface = colors.foreground,
      surfaceVariant = colors.surface,
      outline = colors.border,
      error = colors.destructive,
    )
  }

  CompositionLocalProvider(LocalVesporColors provides colors) {
    MaterialTheme(colorScheme = material, typography = Typography()) {
      Surface(color = colors.background, content = content)
    }
  }
}

/** Reusable card surface — mirrors mobile-native's VesporCard. */
@Composable
fun VesporCard(
  modifier: Modifier = Modifier,
  padding: androidx.compose.ui.unit.Dp = Dim.cardPadding,
  content: @Composable androidx.compose.foundation.layout.BoxScope.() -> Unit,
) {
  val colors = Vespor.colors
  val shape = RoundedCornerShape(Dim.radius)
  Box(
    modifier = modifier
      .fillMaxWidth()
      .clip(shape)
      .background(colors.card)
      .border(1.dp, colors.border, shape)
      .padding(padding),
    content = content,
  )
}
