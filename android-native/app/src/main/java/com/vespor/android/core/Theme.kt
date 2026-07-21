package com.vespor.android.core

import android.app.Activity
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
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
  /** Ink for content sitting *on* [primary]. See [V2Colors] for why it isn't white. */
  val primaryForeground: Color,
  val secondary: Color,
  val tertiary: Color,
  val destructive: Color,
)

private object VesporPalette {
  val primaryLight = colorFromHex("#E87A45")
}

// "Vespor v2" — mirrors the web's `.v2-landing` palette: warm-black canvas,
// burnt-orange primary, gold secondary. Deliberately dark-locked (Light and
// Dark are identical) because v2 is a dark identity, matching the web.
private val V2Colors = VesporColors(
  background = colorFromHex("#12100D"),
  surface = colorFromHex("#16130F"),
  card = colorFromHex("#1A1713"),
  foreground = colorFromHex("#F0E9DD"),
  mutedForeground = colorFromHex("#8A8172"),
  border = colorFromHex("#332E26"),
  primary = colorFromHex("#E87A45"),
  // Near-black, not white: white on #E87A45 is 2.88:1 and fails WCAG AA, this
  // is ~6.6:1. Mirrors the web's `--primary-foreground` and Theme.swift's
  // `vesporPrimaryForeground` so all three clients agree. See DEC-027.
  primaryForeground = colorFromHex("#14100A"),
  secondary = colorFromHex("#E8C945"),
  tertiary = colorFromHex("#3B9C7D"),
  destructive = colorFromHex("#E05252"),
)

private val LightColors = V2Colors
private val DarkColors = V2Colors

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
  // v2 is a dark-locked identity, so always use the dark scheme — using
  // lightColorScheme under a light system setting gave Material components
  // light-mode defaults on top of the warm-black palette.
  val colors = V2Colors

  val material = darkColorScheme(
    primary = colors.primary,
    onPrimary = colors.primaryForeground,
    background = colors.background,
    onBackground = colors.foreground,
    surface = colors.card,
    onSurface = colors.foreground,
    surfaceVariant = colors.surface,
    outline = colors.border,
    error = colors.destructive,
  )

  // Match the system bars to the dark canvas, or the clock/wifi/battery icons
  // stay dark-on-dark and become unreadable.
  val view = LocalView.current
  if (!view.isInEditMode) {
    SideEffect {
      (view.context as? Activity)?.window?.let { window ->
        WindowCompat.getInsetsController(window, view).apply {
          isAppearanceLightStatusBars = false
          isAppearanceLightNavigationBars = false
        }
      }
    }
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
