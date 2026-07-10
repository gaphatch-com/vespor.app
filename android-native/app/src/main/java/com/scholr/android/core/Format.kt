package com.scholr.android.core

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.util.Locale

/** Date / percent / byte formatting — mirrors mobile-native's Formatters.swift. */
object Fmt {
  private val monthDay = DateTimeFormatter.ofPattern("MMM d", Locale.getDefault())
  private val monthDayYear = DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.getDefault())
  private val ymd = DateTimeFormatter.ofPattern("yyyy-MM-dd").withZone(ZoneOffset.UTC)

  private fun localDate(instant: Instant): LocalDate =
    instant.atZone(ZoneId.systemDefault()).toLocalDate()

  /** "Jul 8", or "Jul 8, 2025" if not the current year. */
  fun mediumDate(instant: Instant): String {
    val date = localDate(instant)
    val fmt = if (date.year == LocalDate.now().year) monthDay else monthDayYear
    return date.format(fmt)
  }

  /** Relative-ish due label: "Today", "Tomorrow", "Overdue · …", or a date. */
  fun dueLabel(instant: Instant): String {
    val date = localDate(instant)
    val today = LocalDate.now()
    return when {
      date == today -> "Today"
      date == today.plusDays(1) -> "Tomorrow"
      date == today.minusDays(1) -> "Yesterday"
      instant.isBefore(Instant.now()) -> "Overdue · ${mediumDate(instant)}"
      else -> mediumDate(instant)
    }
  }

  fun percent(value: Double, decimals: Int = 0): String =
    String.format(Locale.US, "%.${decimals}f%%", value)

  /** yyyy-MM-dd (UTC) for the attendance API `date` field. */
  fun ymdString(instant: Instant): String = ymd.format(instant)

  /** Binary byte size, e.g. "1.5 GB". */
  fun bytes(value: Double): String {
    val units = listOf("B", "KB", "MB", "GB", "TB")
    var v = value
    var i = 0
    while (v >= 1024 && i < units.lastIndex) {
      v /= 1024
      i++
    }
    val decimals = if (i >= 2 && v < 100) 1 else 0
    return String.format(Locale.US, "%.${decimals}f %s", v, units[i])
  }
}
