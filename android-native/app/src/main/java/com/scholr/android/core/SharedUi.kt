package com.scholr.android.core

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun ProgressRing(
  progress: Float,
  tint: Color,
  modifier: Modifier = Modifier,
  lineWidth: Float = 8f,
  size: Int = 64,
  label: String? = null,
) {
  val colors = Scholr.colors
  val animated by animateFloatAsState(
    targetValue = progress.coerceIn(0f, 1f),
    label = "ring",
  )
  Box(modifier = modifier.size(size.dp), contentAlignment = Alignment.Center) {
    Canvas(modifier = Modifier.size(size.dp)) {
      val stroke = Stroke(width = lineWidth, cap = StrokeCap.Round)
      drawArc(
        color = colors.border,
        startAngle = 0f,
        sweepAngle = 360f,
        useCenter = false,
        style = Stroke(width = lineWidth),
      )
      drawArc(
        color = tint,
        startAngle = -90f,
        sweepAngle = 360f * animated,
        useCenter = false,
        style = stroke,
      )
    }
    if (label != null) {
      Text(
        text = label,
        color = colors.foreground,
        fontSize = (size * 0.26).sp,
        fontWeight = FontWeight.ExtraBold,
      )
    }
  }
}

@Composable
fun StatCard(
  value: String,
  label: String,
  icon: ImageVector,
  modifier: Modifier = Modifier,
  tint: Color = Scholr.colors.primary,
) {
  val colors = Scholr.colors
  ScholrCard(modifier = modifier) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
      Icon(icon, contentDescription = null, tint = tint)
      Text(value, style = ScholrType.stat(28), color = colors.foreground)
      Text(label, style = ScholrType.caption, color = colors.mutedForeground)
    }
  }
}

@Composable
fun SectionHeader(
  title: String,
  modifier: Modifier = Modifier,
  actionLabel: String? = null,
  onAction: (() -> Unit)? = null,
) {
  val colors = Scholr.colors
  Row(
    modifier = modifier.fillMaxWidth(),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Text(title, style = ScholrType.headline, color = colors.foreground)
    Box(Modifier.weight(1f))
    if (actionLabel != null && onAction != null) {
      TextButton(onClick = onAction) {
        Text(actionLabel, color = colors.primary, style = ScholrType.caption.copy(fontWeight = FontWeight.SemiBold))
      }
    }
  }
}

@Composable
fun Chip(text: String, tint: Color = Scholr.colors.primary, modifier: Modifier = Modifier) {
  Text(
    text = text,
    color = tint,
    style = ScholrType.chip,
    modifier = modifier
      .clip(CircleShape)
      .background(tint.copy(alpha = 0.14f))
      .padding(horizontal = 10.dp, vertical = 5.dp),
  )
}

@Composable
fun EmptyState(
  icon: ImageVector,
  title: String,
  message: String,
  modifier: Modifier = Modifier,
  actionLabel: String? = null,
  onAction: (() -> Unit)? = null,
) {
  val colors = Scholr.colors
  Column(
    modifier = modifier.fillMaxWidth().padding(32.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(12.dp),
  ) {
    Icon(icon, contentDescription = null, tint = colors.mutedForeground, modifier = Modifier.size(40.dp))
    Text(title, style = ScholrType.headline, color = colors.foreground)
    Text(message, style = ScholrType.body, color = colors.mutedForeground, textAlign = TextAlign.Center)
    if (actionLabel != null && onAction != null) {
      Button(
        onClick = onAction,
        colors = ButtonDefaults.buttonColors(containerColor = colors.primary),
      ) { Text(actionLabel) }
    }
  }
}

@Composable
fun ErrorState(message: String, modifier: Modifier = Modifier, onRetry: (() -> Unit)? = null) {
  val colors = Scholr.colors
  Column(
    modifier = modifier.fillMaxWidth().padding(32.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(12.dp),
  ) {
    Text("Something went wrong", style = ScholrType.headline, color = colors.foreground)
    Text(message, style = ScholrType.caption, color = colors.mutedForeground, textAlign = TextAlign.Center)
    if (onRetry != null) {
      OutlinedButton(onClick = onRetry) { Text("Try again", color = colors.primary) }
    }
  }
}

@Composable
fun LoadingCenter(modifier: Modifier = Modifier) {
  Box(modifier = modifier.fillMaxWidth().padding(40.dp), contentAlignment = Alignment.Center) {
    CircularProgressIndicator(color = Scholr.colors.primary)
  }
}

/** Simple brand mark (rounded gradient "S" tile) — stands in for the app icon. */
@Composable
fun LogoMark(size: Int = 64, modifier: Modifier = Modifier) {
  val colors = Scholr.colors
  Box(
    modifier = modifier
      .size(size.dp)
      .clip(RoundedCornerShape((size * 0.28).dp))
      .background(Brush.linearGradient(listOf(colors.primary, colors.secondary))),
    contentAlignment = Alignment.Center,
  ) {
    Text(
      "S",
      color = Color.White,
      fontSize = (size * 0.55).sp,
      fontWeight = FontWeight.ExtraBold,
    )
  }
}

/** Reusable strikethrough helper for completed task titles. */
val strikethrough = TextDecoration.LineThrough
