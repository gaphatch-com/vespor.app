// The bunk calculator — the ⭐ hero feature.
// "attended" counts classes where you were PRESENT or LATE; ABSENT does not.

export type BunkResult = {
  attended: number
  total: number
  percentage: number
  threshold: number
  canBunk: number // how many MORE classes you can skip and stay >= threshold
  mustAttend: number // how many you must attend in a row to recover to threshold
  projectedPercentage: (futureBunks: number) => number
}

export function calculateBunk(
  attended: number,
  total: number,
  threshold = 75
): BunkResult {
  const percentage = total > 0 ? (attended / total) * 100 : 0

  // (attended) / (total + n) >= threshold/100  →  n <= attended/(threshold/100) - total
  const canBunk =
    threshold > 0
      ? Math.max(0, Math.floor(attended / (threshold / 100) - total))
      : 0

  // (attended + m) / (total + m) >= threshold/100
  const mustAttend =
    percentage < threshold && threshold < 100
      ? Math.ceil((threshold * total - 100 * attended) / (100 - threshold))
      : 0

  return {
    attended,
    total,
    percentage,
    threshold,
    canBunk,
    mustAttend,
    projectedPercentage: (futureBunks: number) =>
      total + futureBunks > 0 ? (attended / (total + futureBunks)) * 100 : 0,
  }
}
