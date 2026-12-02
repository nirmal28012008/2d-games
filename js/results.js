function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function calculateMissionCompletionPercent(state) {
  if (state.gameWon) {
    return 100;
  }

  const mission = state.mission;
  const requiredObjectives = mission.objectives.filter(
    (objective) => objective.mandatory !== false,
  );
  if (requiredObjectives.length === 0) {
    return 0;
  }

  let totalProgress = 0;
  for (const objective of requiredObjectives) {
    if (objective.completed) {
      totalProgress += 1;
      continue;
    }

    switch (objective.type) {
      case "count":
        totalProgress += clamp(
          objective.currentProgress / objective.target,
          0,
          1,
        );
        break;
      case "deadline":
        totalProgress += state.timeRemaining > 0 ? 1 : 0;
        break;
      case "pressure-limit":
        totalProgress += mission.metrics.maxPressureReached / state.maxPressure * 100
          < objective.target
          ? 1
          : 0;
        break;
      case "route-usable":
        totalProgress += state.routeStatus.openSegments > 0 ? 1 : 0;
        break;
      default:
        throw new RangeError(`Unknown mission objective type "${objective.type}".`);
    }
  }

  return totalProgress / requiredObjectives.length * 100;
}

export function calculateLevelResults(state, level) {
  if (!state || !state.mission) {
    throw new TypeError("Level results require an initialized mission state.");
  }
  if (!state.gameWon && !state.gameOver) {
    throw new Error("Level results are available only after victory or failure.");
  }
  if (state.mission.results) {
    return state.mission.results;
  }

  const { mission } = state;
  const { metrics } = mission;
  const timeRemaining = clamp(state.timeRemaining, 0, mission.duration);
  const totalIonsSpawned = metrics.spawnedIonIds.size;
  const totalIonsFocused = metrics.focusedIonIds.size;
  const totalIonsLost = metrics.lostIonIds.size;
  const maximumPressureReached = clamp(
    metrics.maxPressureReached,
    0,
    state.maxPressure,
  );
  const result = Object.freeze({
    levelId: level.id,
    levelNumber: level.levelNumber,
    levelName: level.name,
    difficulty: level.difficulty,
    outcome: state.gameWon ? "VICTORY" : "FAILURE",
    failureReason: state.gameOverReason,
    score: state.score,
    missionDuration: mission.duration,
    timeRemaining,
    timeTaken: mission.duration - timeRemaining,
    totalIonsSpawned,
    totalIonsFocused,
    totalIonsLost,
    focusSuccessPercent: totalIonsSpawned > 0
      ? totalIonsFocused / totalIonsSpawned * 100
      : 0,
    maximumPressureReached,
    maximumPressurePercent: maximumPressureReached / state.maxPressure * 100,
    icebergObstructionsEncountered: metrics.obstructionIds.size,
    clearedObstructions: metrics.clearedObstructionIds.size,
    clearedTubeSegments: metrics.clearedTubeSegmentIds.size,
    criticalPressureWarnings: metrics.criticalPressureWarnings,
    missionCompletionPercent: calculateMissionCompletionPercent(state),
    objectivesCompleted: mission.objectives.filter(
      (objective) => objective.mandatory !== false && objective.completed,
    ).length,
    mandatoryObjectiveCount: mission.objectives.filter(
      (objective) => objective.mandatory !== false,
    ).length,
  });
  mission.results = result;
  return result;
}

export function calculateCampaignResults(levelResults, levelOrder) {
  if (!Array.isArray(levelResults) || !Array.isArray(levelOrder) || levelOrder.length === 0) {
    throw new TypeError("Campaign results require level results and a non-empty level order.");
  }

  const resultsByLevel = new Map();
  for (const result of levelResults) {
    if (result.outcome === "VICTORY" && !resultsByLevel.has(result.levelId)) {
      resultsByLevel.set(result.levelId, result);
    }
  }

  const completedResults = [];
  for (const levelId of levelOrder) {
    const result = resultsByLevel.get(levelId);
    if (!result) {
      return null;
    }
    completedResults.push(result);
  }

  let totalCampaignScore = 0;
  let totalIonsSpawned = 0;
  let totalIonsFocused = 0;
  let totalIonsLost = 0;
  let totalTimePlayed = 0;
  let bestPerformingLevel = completedResults[0];

  for (const result of completedResults) {
    totalCampaignScore += result.score;
    totalIonsSpawned += result.totalIonsSpawned;
    totalIonsFocused += result.totalIonsFocused;
    totalIonsLost += result.totalIonsLost;
    totalTimePlayed += result.timeTaken;
    if (
      result.score > bestPerformingLevel.score
      || (
        result.score === bestPerformingLevel.score
        && result.focusSuccessPercent > bestPerformingLevel.focusSuccessPercent
      )
    ) {
      bestPerformingLevel = result;
    }
  }

  return Object.freeze({
    levelsCompleted: completedResults.length,
    totalCampaignScore,
    totalIonsSpawned,
    totalIonsFocused,
    totalIonsLost,
    totalTimePlayed,
    overallSuccessPercent: totalIonsSpawned > 0
      ? totalIonsFocused / totalIonsSpawned * 100
      : 0,
    bestPerformingLevel: Object.freeze({
      levelId: bestPerformingLevel.levelId,
      levelNumber: bestPerformingLevel.levelNumber,
      levelName: bestPerformingLevel.levelName,
      score: bestPerformingLevel.score,
    }),
  });
}
