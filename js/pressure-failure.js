export function resolvePressureFailureSettings(config, level) {
  const settings = config.pressureFailure.levels[level];
  if (!settings) {
    throw new RangeError(`Unknown pressure-failure preset "${level}".`);
  }
  return settings;
}

export function getPressureRedlineState(percentage, settings) {
  if (percentage >= settings.redlineThresholdPercent) {
    return "REDLINE_BREACH";
  }
  if (percentage >= settings.criticalThresholdPercent) {
    return "CRITICAL";
  }
  if (percentage >= settings.dangerThresholdPercent) {
    return "DANGER";
  }
  return "NORMAL";
}

export function updatePressureFailure(state, deltaTime, settings) {
  if (state.gameOver) {
    state.failureSequenceElapsed = Math.min(
      settings.failureSequenceDuration,
      state.failureSequenceElapsed + deltaTime,
    );
    return false;
  }
  if (state.gameWon) {
    return false;
  }

  const pressurePercent = state.maxPressure > 0
    ? state.pressure / state.maxPressure * 100
    : 0;
  if (getPressureRedlineState(pressurePercent, settings) !== "REDLINE_BREACH") {
    return false;
  }

  state.gameOver = true;
  state.gameOverReason = "PRESSURE";
  state.failureSequenceElapsed = 0;
  return true;
}
