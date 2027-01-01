// A small fictional toy. The controller sees pressure, never the user's hands.
export function createPear() {
  let huggingSince = null
  let readyForHug = true

  return function update(timeMs, pressureKPa) {
    if (pressureKPa < 0.8) {
      readyForHug = true
      huggingSince = null
    } else if (readyForHug && pressureKPa >= 2) {
      readyForHug = false
      huggingSince = timeMs
    }

    if (huggingSince !== null && timeMs - huggingSince >= 4000) {
      huggingSince = null
    }
    return huggingSince === null ? 'rest' : 'hug'
  }
}
