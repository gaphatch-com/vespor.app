package com.scholr.android.core

/** Async load state — mirrors mobile-native's SwiftUI `LoadState<Value>`. */
sealed interface LoadState<out T> {
  data object Loading : LoadState<Nothing>
  data class Loaded<T>(val value: T) : LoadState<T>
  data class Failed(val message: String) : LoadState<Nothing>
}
