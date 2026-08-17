package com.vespor.android.core

import android.app.Activity
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.Brush
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import com.vespor.android.R

// ── Ember v2 design tokens — mirrors frontend/src/app/globals.css EXACTLY ──
// hsl → RGB computed from the web token values (see ios-native Theme.swift).
// Light primary is held at 45% L (v2's 59% fails AA on cream); dark uses the
// exact v2 #E87A45 with near-black ink (white on it is 2.88:1 — DEC-027).

private fun hsl(h: Int, s: Int, l: Int, alpha: Float = 1f): Color {
  val saturation = s / 100.0
  val lightness = l / 100.0
  val c = (1 - kotlin.math.abs(2 * lightness - 1)) * saturation
  val hp = h / 60.0
  val x = c * (1 - kotlin.math.abs(hp % 2 - 1))
  val (r1, g1, b1) = when {
    hp < 1 -> Triple(c, x, 0.0)
    hp < 2 -> Triple(x, c, 0.0)
    hp < 3 -> Triple(0.0, c, x)
    hp < 4 -> Triple(0.0, x, c)
    hp < 5 -> Triple(x, 0.0, c)
    else -> Triple(c, 0.0, x)
  }
  val m = lightness - c / 2
  return Color((r1 + m).toFloat(), (g1 + m).toFloat(), (b1 + m).toFloat(), alpha)
}

data class VesporColors(
  val background: Color,
  val surface: Color,
  val card: Color,
  val foreground: Color,
  val mutedForeground: Color,
  val border: Color,
  val input: Color,
  val primary: Color,
  val primaryForeground: Color,
  val secondary: Color,
  val secondaryForeground: Color,
  val tertiary: Color,
  val warning: Color,
  val muted: Color,
  val accent: Color,
  val destructive: Color,
  val ring: Color,
  val scrim: Color,
  // Academic status — deliberately separate from UI-intent tokens: "your
  // attendance is critical" is a fact, not a destructive button. Never the
  // only signal — the margin sentence states it in words.
  val safe: Color,
  val caution: Color,
  val critical: Color,
  // Tick strip.
  val tickFilled: Color,
  val tickEmpty: Color,
  val tickPending: Color,
  val tickThreshold: Color,
  val gold: Color,
)

val VesporLightColors = VesporColors(
  background = hsl(30, 25, 98),
  surface = hsl(30, 22, 96),
  card = Color(0xFFFFFFFF),
  foreground = hsl(20, 15, 10),
  mutedForeground = hsl(24, 8, 42),
  border = hsl(28, 18, 88),
  input = hsl(28, 18, 85),
  primary = hsl(20, 72, 45),
  primaryForeground = Color(0xFFFFFFFF),
  secondary = hsl(28, 25, 93),
  secondaryForeground = hsl(20, 15, 14),
  tertiary = hsl(161, 45, 34),
  warning = hsl(28, 68, 42),
  muted = hsl(28, 20, 94),
  accent = hsl(28, 22, 92),
  destructive = hsl(0, 72, 47),
  ring = hsl(20, 72, 45),
  scrim = hsl(24, 14, 8),
  safe = hsl(161, 45, 34),
  caution = hsl(28, 68, 42),
  critical = hsl(0, 72, 47),
  tickFilled = hsl(161, 45, 34),
  tickEmpty = hsl(28, 18, 85),
  tickPending = hsl(24, 8, 62),
  tickThreshold = hsl(20, 15, 10),
  gold = Color(0xFFE8C945),
)

val VesporDarkColors = VesporColors(
  background = hsl(20, 10, 6),
  surface = hsl(21, 9, 7),
  card = hsl(22, 9, 10),
  foreground = hsl(40, 12, 94),
  mutedForeground = hsl(38, 8, 64),
  border = hsl(26, 9, 17),
  input = hsl(26, 9, 20),
  primary = hsl(20, 78, 59), // exact v2 #E87A45
  primaryForeground = hsl(30, 40, 8), // near-black ink, never white (DEC-027)
  secondary = hsl(24, 8, 16),
  secondaryForeground = hsl(38, 12, 90),
  tertiary = hsl(161, 45, 42),
  warning = hsl(28, 68, 50),
  muted = hsl(23, 8, 13),
  accent = hsl(24, 8, 15),
  destructive = hsl(0, 68, 56),
  ring = hsl(20, 78, 59),
  scrim = hsl(20, 12, 3),
  safe = hsl(161, 45, 42),
  caution = hsl(28, 68, 50),
  critical = hsl(0, 68, 56),
  tickFilled = hsl(161, 45, 42),
  tickEmpty = hsl(26, 9, 20),
  tickPending = hsl(38, 8, 46),
  tickThreshold = hsl(40, 12, 94),
  gold = Color(0xFFE8C945),
)

/** Subject palette — stored Subject.color is the KEY "subject-1"…"subject-6". */
fun subjectColor(key: String?, dark: Boolean): Color {
  val lightMap = mapOf(
    "subject-1" to hsl(18, 73, 45),
    "subject-2" to hsl(31, 72, 50),
    "subject-3" to hsl(152, 39, 40),
    "subject-4" to hsl(258, 47, 56),
    "subject-5" to hsl(340, 56, 51),
    "subject-6" to hsl(213, 53, 50),
  )
  val darkMap = mapOf(
    "subject-1" to hsl(18, 78, 60),
    "subject-2" to hsl(31, 75, 60),
    "subject-3" to hsl(152, 40, 52),
    "subject-4" to hsl(258, 52, 68),
    "subject-5" to hsl(340, 60, 64),
    "subject-6" to hsl(213, 60, 62),
  )
  return (if (dark) darkMap[key] else lightMap[key]) ?: hsl(18, 73, 45)
}

// ── Typography — bundled TTFs (Bricolage Grotesque display, Hanken Grotesk
// body, Instrument Serif accent, JetBrains Mono labels) ─────────────────────

object VesporFonts {
  val display = FontFamily(
    Font(R.font.bricolagegrotesque, FontWeight.Normal),
    Font(R.font.bricolagegrotesque, FontWeight.Medium),
    Font(R.font.bricolagegrotesque, FontWeight.SemiBold),
    Font(R.font.bricolagegrotesque, FontWeight.Bold),
  )
  val body = FontFamily(
    Font(R.font.hankengrotesk, FontWeight.Normal),
    Font(R.font.hankengrotesk, FontWeight.Medium),
    Font(R.font.hankengrotesk, FontWeight.SemiBold),
    Font(R.font.hankengrotesk, FontWeight.Bold),
    Font(R.font.hankengroteskitalic, FontWeight.Normal),
  )
  val serif = FontFamily(
    Font(R.font.instrumentserifregular, FontWeight.Normal),
    Font(R.font.instrumentserifitalic, FontWeight.Normal),
  )
  val mono = FontFamily(Font(R.font.jetbrainsmono, FontWeight.Normal))
}

object VesporType {
  val largeTitle = TextStyle(fontFamily = VesporFonts.display, fontWeight = FontWeight.Bold, fontSize = 30.sp)
  val title = TextStyle(fontFamily = VesporFonts.display, fontWeight = FontWeight.Bold, fontSize = 22.sp)
  val headline = TextStyle(fontFamily = VesporFonts.display, fontWeight = FontWeight.SemiBold, fontSize = 17.sp)
  val body = TextStyle(fontFamily = VesporFonts.body, fontSize = 16.sp)
  val caption = TextStyle(fontFamily = VesporFonts.body, fontSize = 13.sp)
  fun stat(size: Int = 34) = TextStyle(fontFamily = VesporFonts.display, fontWeight = FontWeight.Bold, fontSize = size.sp)
  fun labelMono(size: Int = 11) = TextStyle(fontFamily = VesporFonts.mono, fontWeight = FontWeight.Medium, fontSize = size.sp)
  val chip = TextStyle(fontFamily = VesporFonts.body, fontWeight = FontWeight.Medium, fontSize = 12.sp)
  fun display(size: Int, weight: FontWeight = FontWeight.Bold) =
    TextStyle(fontFamily = VesporFonts.display, fontWeight = weight, fontSize = size.sp)
  fun serifAccent(size: Int = 20) =
    TextStyle(fontFamily = VesporFonts.serif, fontWeight = FontWeight.Normal, fontSize = size.sp)
}

// ── Composition local + theme ───────────────────────────────────────────────

val LocalVesporColors = staticCompositionLocalOf { VesporDarkColors }

object Vespor {
  val colors: VesporColors
    @Composable get() = LocalVesporColors.current
}

@Composable
fun VesporTheme(darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
  val vespor = if (darkTheme) VesporDarkColors else VesporLightColors
  val colorScheme = if (darkTheme) {
    darkColorScheme(
      primary = vespor.primary,
      onPrimary = vespor.primaryForeground,
      background = vespor.background,
      onBackground = vespor.foreground,
      surface = vespor.card,
      onSurface = vespor.foreground,
      error = vespor.destructive,
      onError = Color.White,
      outline = vespor.border,
    )
  } else {
    lightColorScheme(
      primary = vespor.primary,
      onPrimary = vespor.primaryForeground,
      background = vespor.background,
      onBackground = vespor.foreground,
      surface = vespor.card,
      onSurface = vespor.foreground,
      error = vespor.destructive,
      onError = Color.White,
      outline = vespor.border,
    )
  }

  val view = LocalView.current
  if (!view.isInEditMode) {
    SideEffect {
      val window = (view.context as Activity).window
      window.statusBarColor = android.graphics.Color.TRANSPARENT
      WindowCompat.getInsetsController(window, view).apply {
        isAppearanceLightStatusBars = !darkTheme
      }
    }
  }

  CompositionLocalProvider(LocalVesporColors provides vespor) {
    MaterialTheme(
      colorScheme = colorScheme,
      typography = Typography(
        titleLarge = VesporType.title,
        bodyLarge = VesporType.body,
      ),
      content = content,
    )
  }
}

// ── Shared surfaces ─────────────────────────────────────────────────────────

object Dim {
  val radius = 12.dp
  val radiusSmall = 8.dp
  val cardPadding = 16.dp
  val gap = 12.dp
}

@Composable
fun VesporCard(modifier: Modifier = Modifier, content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
  val colors = Vespor.colors
  Surface(
    modifier = modifier,
    shape = RoundedCornerShape(Dim.radius),
    color = colors.card,
    border = androidx.compose.foundation.BorderStroke(1.dp, colors.border),
  ) {
    androidx.compose.foundation.layout.Column(
      modifier = Modifier.padding(Dim.cardPadding),
      content = content,
    )
  }
}

/** Full-screen warm canvas. */
@Composable
fun VesporBackground(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
  androidx.compose.foundation.layout.Box(
    modifier = modifier
      .fillMaxSize()
      .background(Vespor.colors.background),
  ) { content() }
}

/** One emphasis word per heading — Instrument Serif italic in the primary. */
@Composable
fun SerifAccent(text: String, size: Int = 20) {
  androidx.compose.material3.Text(
    text = text,
    style = VesporType.serifAccent(size),
    color = Vespor.colors.primary,
  )
}

/** Brand mark — rounded "V" tile. */
@Composable
fun LogoMark(size: Int = 64) {
  val colors = Vespor.colors
  androidx.compose.foundation.layout.Box(
    modifier = Modifier
      .size((size).dp)
      .clip(RoundedCornerShape((size * 0.28f).dp))
      .background(
        androidx.compose.ui.graphics.Brush.linearGradient(
          listOf(colors.primary, colors.gold),
        )
      ),
    contentAlignment = androidx.compose.ui.Alignment.Center,
  ) {
    androidx.compose.material3.Text(
      "V",
      style = VesporType.display((size * 0.55).toInt(), FontWeight.Bold),
      color = Color.White,
    )
  }
}
