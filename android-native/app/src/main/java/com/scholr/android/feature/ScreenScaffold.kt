package com.scholr.android.feature

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.scholr.android.core.Scholr
import com.scholr.android.core.ScholrType

/** Screen header row — title with optional back button and a trailing action. */
@Composable
fun ScreenHeader(
  title: String,
  modifier: Modifier = Modifier,
  onBack: (() -> Unit)? = null,
  actionIcon: ImageVector? = null,
  actionDescription: String? = null,
  onAction: (() -> Unit)? = null,
) {
  val colors = Scholr.colors
  Row(
    modifier = modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(4.dp),
  ) {
    if (onBack != null) {
      IconButton(onClick = onBack) {
        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.foreground)
      }
    }
    Text(title, style = ScholrType.title, color = colors.foreground)
    Box(Modifier.weight(1f))
    if (actionIcon != null && onAction != null) {
      IconButton(onClick = onAction) {
        Icon(actionIcon, contentDescription = actionDescription, tint = colors.primary)
      }
    }
  }
}
