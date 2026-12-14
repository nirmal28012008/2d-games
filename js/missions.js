import { findNearestTubePoint } from "./energy-tube.js";
import { checkIcebergTubeIntersection } from "./route-obstruction.js";

const VALID_OBJECTIVE_TYPES = new Set([
  "count",
  "deadline",
  "pressure-limit",
  "route-usable",
]);
const NAVIGATION_TARGET = {};

function requireMission(state) {
  if (!state.mission) {
    throw new Error("Mission state has not been initialized.");
  }
  return state.mission;
}

function validateDeltaTime(deltaTime) {
  if (!Number.isFinite(deltaTime) || deltaTime < 0) {
    throw new RangeError("Mission updates require a finite, non-negative delta time.");
  }
}

function completeObjective(state, objective) {
  if (objective.completed) {
    return;
  }
  objective.completed = true;
  if (objective.bonusReward) {
    state.score += objective.bonusReward;
  }
}

function trackMissionMetrics(state, tube) {
  const { metrics, scoring } = state.mission;
  metrics.maxPressureReached = Math.max(
    metrics.maxPressureReached,
    state.pressure,
  );
  const pressurePercent = state.maxPressure > 0
    ? state.pressure / state.maxPressure * 100
    : 0;
  const pressureIsCritical = pressurePercent >= state.mission.criticalPressureThreshold;
  if (pressureIsCritical && !metrics.criticalPressureActive) {
    metrics.criticalPressureWarnings += 1;
    state.score -= scoring.criticalPressurePenalty;
  }
  metrics.criticalPressureActive = pressureIsCritical;

  for (const ion of state.ions) {
    if (!ion.id) {
      continue;
    }
    metrics.spawnedIonIds.add(ion.id);
    if (ion.focusState === "FOCUSED") {
      if (!metrics.focusedIonIds.has(ion.id)) {
        metrics.focusedIonIds.add(ion.id);
        state.score += scoring.focusedIonPoints;
      }
      const nearest = findNearestTubePoint(
        ion.x,
        ion.y,
        tube,
        NAVIGATION_TARGET,
      );
      const distanceToExit = Math.hypot(
        ion.x - tube.exit.x,
        ion.y - tube.exit.y,
      );
      if (
        distanceToExit <= tube.entranceExitProximity
        && nearest.distance <= tube.width / 2 + ion.radius
      ) {
        metrics.navigatedIonIds.add(ion.id);
      }
    }
    if (ion.focusState === "LOST" && !metrics.lostIonIds.has(ion.id)) {
      metrics.lostIonIds.add(ion.id);
      state.score -= scoring.lostIonPenalty;
    }
  }

  const activeObstructionIds = new Set();
  for (const iceberg of state.icebergs) {
    if (!iceberg.active || !checkIcebergTubeIntersection(iceberg, tube)) {
      continue;
    }
    if (!iceberg.id) {
      throw new TypeError("Mission tracking requires each iceberg to have a unique ID.");
    }
    metrics.obstructionIds.add(iceberg.id);
    activeObstructionIds.add(iceberg.id);
  }
  for (const obstructionId of metrics.obstructionIds) {
    if (!activeObstructionIds.has(obstructionId)) {
      metrics.clearedObstructionIds.add(obstructionId);
    }
  }

  const obstructedSegments = new Set();
  for (const segment of tube.routeSegments) {
    if (segment.obstructed) {
      obstructedSegments.add(segment.index);
    }
  }
  for (const segmentIndex of metrics.previousObstructedSegments) {
    if (!obstructedSegments.has(segmentIndex)) {
      metrics.clearedTubeSegmentIds.add(segmentIndex);
    }
  }
  metrics.previousObstructedSegments = obstructedSegments;
}

function getObjectiveProgress(objective, mission, state) {
  const { metrics } = mission;
  switch (objective.type) {
    case "count":
      switch (objective.metric) {
        case "focusedIons":
          return metrics.focusedIonIds.size;
        case "tubeNavigations":
          return metrics.navigatedIonIds.size;
        case "icebergObstructions":
          return metrics.obstructionIds.size;
        case "clearedTubeSections":
          return metrics.clearedTubeSegmentIds.size;
        default:
          throw new RangeError(`Unknown mission metric "${objective.metric}".`);
      }
    case "deadline":
      return state.timeRemaining;
    case "pressure-limit":
      return metrics.maxPressureReached / state.maxPressure * 100;
    case "route-usable":
      return state.routeStatus.openSegments > 0 ? 1 : 0;
    default:
      throw new RangeError(`Unknown mission objective type "${objective.type}".`);
  }
}

function isEndConditionSatisfied(objective, mission, state) {
  switch (objective.type) {
    case "deadline":
      return state.timeRemaining > 0;
    case "pressure-limit":
      return mission.metrics.maxPressureReached / state.maxPressure * 100
        < objective.target;
    case "route-usable":
      return state.routeStatus.openSegments > 0;
    default:
      return false;
  }
}

export function createMissionManager(state, config, level) {
  const settings = config.missions.levels[level];
  if (!settings) {
    throw new RangeError(`Unknown mission preset "${level}".`);
  }
  if (!Number.isFinite(settings.duration) || settings.duration <= 0) {
    throw new RangeError(`Mission preset "${level}" has an invalid duration.`);
  }
  const scoring = config.scoring;
  for (const key of [
    "focusedIonPoints",
    "missionCompletionBonus",
    "remainingSecondBonus",
    "lostIonPenalty",
    "criticalPressurePenalty",
  ]) {
    if (!scoring || !Number.isFinite(scoring[key]) || scoring[key] < 0) {
      throw new RangeError(`Scoring setting "${key}" must be a non-negative number.`);
    }
  }
  const pressureFailureSettings = config.pressureFailure
    && config.pressureFailure.levels[level];
  const criticalPressureThreshold = pressureFailureSettings
    ? pressureFailureSettings.criticalThresholdPercent
    : 90;
  if (!Number.isFinite(criticalPressureThreshold) || criticalPressureThreshold <= 0) {
    throw new RangeError(`Mission preset "${level}" has an invalid critical-pressure threshold.`);
  }

  const ids = new Set();
  const objectives = settings.objectives.map((objective) => {
    if (!VALID_OBJECTIVE_TYPES.has(objective.type)) {
      throw new RangeError(`Unknown mission objective type "${objective.type}".`);
    }
    if (!objective.id || ids.has(objective.id)) {
      throw new RangeError(`Mission preset "${level}" has a missing or duplicate objective ID.`);
    }
    if (!Number.isFinite(objective.target) || objective.target <= 0) {
      throw new RangeError(`Mission objective "${objective.id}" has an invalid target.`);
    }
    ids.add(objective.id);
    return {
      ...objective,
      currentProgress: 0,
      completed: false,
      failed: false,
    };
  });

  state.timeRemaining = settings.duration;
  state.gameStarted = false;
  state.gamePaused = false;
  state.gameOverReason = "";
  state.mission = {
    level,
    name: settings.name,
    difficulty: settings.difficulty,
    duration: settings.duration,
    criticalPressureThreshold,
    scoring: Object.freeze({ ...scoring }),
    results: null,
    status: "READY",
    timerStarted: false,
    timerPaused: false,
    timerWarningsFired: new Set(),
    timeWarningLevel: "",
    warningThresholds: [...config.missions.warningThresholds],
    objectives,
    metrics: {
      spawnedIonIds: new Set(),
      focusedIonIds: new Set(),
      lostIonIds: new Set(),
      navigatedIonIds: new Set(),
      obstructionIds: new Set(),
      clearedObstructionIds: new Set(),
      clearedTubeSegmentIds: new Set(),
      previousObstructedSegments: new Set(),
      maxPressureReached: state.pressure,
      criticalPressureWarnings: 0,
      criticalPressureActive: false,
    },
  };
  return state.mission;
}

export function startGameTimer(state) {
  const mission = requireMission(state);
  if (
    state.gameOver
    || state.gameWon
    || state.gamePaused
    || mission.timerStarted
  ) {
    return false;
  }
  mission.timerStarted = true;
  mission.timerPaused = false;
  mission.status = "ACTIVE";
  state.gameStarted = true;
  return true;
}

export function updateGameTimer(state, deltaTime) {
  validateDeltaTime(deltaTime);
  const mission = requireMission(state);
  const warnings = [];
  if (
    !mission.timerStarted
    || mission.timerPaused
    || state.gamePaused
    || state.gameOver
    || state.gameWon
  ) {
    return { expired: false, warnings };
  }

  if (!Number.isFinite(state.timeRemaining)) {
    throw new RangeError("Game timer requires a finite remaining-time value.");
  }
  const previousTime = state.timeRemaining;
  state.timeRemaining = Math.max(0, previousTime - deltaTime);
  for (const threshold of mission.warningThresholds) {
    if (
      previousTime > threshold
      && state.timeRemaining <= threshold
      && !mission.timerWarningsFired.has(threshold)
    ) {
      mission.timerWarningsFired.add(threshold);
      mission.timeWarningLevel = threshold <= 10
        ? "FINAL"
        : threshold <= 30
          ? "URGENT"
          : "LOW";
      warnings.push(threshold);
    }
  }

  if (state.timeRemaining === 0) {
    state.gameOver = true;
    state.gameOverReason = "TIMEOUT";
    state.failureSequenceElapsed = 0;
    mission.timerStarted = false;
    mission.status = "FAILED";
    return { expired: true, warnings };
  }
  return { expired: false, warnings };
}

export function pauseGameTimer(state) {
  const mission = requireMission(state);
  if (state.gameOver || state.gameWon || state.gamePaused) {
    return false;
  }
  state.gamePaused = true;
  mission.timerPaused = true;
  mission.status = "PAUSED";
  return true;
}

export function resumeGameTimer(state) {
  const mission = requireMission(state);
  if (!state.gamePaused || state.gameOver || state.gameWon) {
    return false;
  }
  state.gamePaused = false;
  mission.timerPaused = false;
  mission.status = mission.timerStarted ? "ACTIVE" : "READY";
  return true;
}

export function resetGameTimer(state, duration = null) {
  const mission = requireMission(state);
  const nextDuration = duration === null ? mission.duration : duration;
  if (!Number.isFinite(nextDuration) || nextDuration <= 0) {
    throw new RangeError("Resetting the game timer requires a positive duration.");
  }
  state.timeRemaining = nextDuration;
  state.gameStarted = false;
  state.gamePaused = false;
  mission.timerStarted = false;
  mission.timerPaused = false;
  mission.timerWarningsFired.clear();
  mission.timeWarningLevel = "";
  if (!state.gameOver && !state.gameWon) {
    mission.status = "READY";
  }
}

export function updateMissionProgress(state, tube) {
  const mission = requireMission(state);
  if (mission.status === "COMPLETE" || state.gameWon) {
    return true;
  }

  trackMissionMetrics(state, tube);
  if (state.gameOver) {
    mission.timerStarted = false;
    mission.status = "FAILED";
    return false;
  }
  if (state.gamePaused || !mission.timerStarted) {
    return false;
  }

  let requiredObjectivesComplete = true;
  let endConditionsComplete = true;
  for (const objective of mission.objectives) {
    objective.currentProgress = getObjectiveProgress(objective, mission, state);
    if (objective.type === "count") {
      if (objective.currentProgress >= objective.target) {
        completeObjective(state, objective);
      } else if (objective.mandatory) {
        requiredObjectivesComplete = false;
      }
    } else if (!isEndConditionSatisfied(objective, mission, state)) {
      endConditionsComplete = false;
      if (objective.type === "pressure-limit") {
        objective.failed = true;
        if (objective.mandatory !== false && !state.gameOver) {
          state.gameOver = true;
          state.gameOverReason = "PRESSURE_LIMIT";
          state.failureSequenceElapsed = 0;
          mission.timerStarted = false;
          mission.status = "FAILED";
        }
      }
    }
  }

  if (state.gameOver) {
    return false;
  }

  if (
    requiredObjectivesComplete
    && endConditionsComplete
    && state.timeRemaining > 0
    && !state.gameOver
  ) {
    for (const objective of mission.objectives) {
      if (objective.type !== "count") {
        completeObjective(state, objective);
      }
    }
    state.score += mission.scoring.missionCompletionBonus;
    state.score += Math.floor(state.timeRemaining)
      * mission.scoring.remainingSecondBonus;
    mission.status = "COMPLETE";
    mission.timerStarted = false;
    mission.timerPaused = false;
    state.gameWon = true;
    return true;
  }
  return false;
}
