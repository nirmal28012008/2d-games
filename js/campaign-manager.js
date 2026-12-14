import { calculateCampaignResults } from "./results.js";

const CAMPAIGN_STORAGE_KEY = "fjordbound.campaign.v1";

const LEVEL_PRESET_GROUPS = Object.freeze([
  "camera",
  "player",
  "magneticFields",
  "magneticInteraction",
  "energyTube",
  "ionFocusing",
  "icebergs",
  "centralPressure",
  "pressureFailure",
  "routeObstruction",
  "missions",
  "ionSpawning",
]);

export function resolveCampaignLevelSettings(config, levelId) {
  const metadata = config.campaign.levels[levelId];
  if (!metadata) {
    throw new RangeError(`Unknown campaign level "${levelId}".`);
  }

  const settings = {};
  for (const group of LEVEL_PRESET_GROUPS) {
    const levelSettings = group === "player"
      ? config.player.levels[levelId]
      : group === "ionSpawning"
        ? config.ionSpawning.levels[levelId]
        : group === "missions"
          ? config.missions.levels[levelId]
          : config[group].levels[levelId];
    if (!levelSettings) {
      throw new RangeError(`Campaign level "${levelId}" is missing its ${group} preset.`);
    }
    settings[group] = levelSettings;
  }

  const mission = settings.missions;
  const ionSpawn = settings.ionSpawning;
  const magneticFields = settings.magneticFields;
  const magneticInteraction = settings.magneticInteraction;
  return Object.freeze({
    ...metadata,
    levelNumber: config.campaign.levelOrder.indexOf(levelId) + 1,
    environment: metadata.environment,
    rigSpawn: settings.player.spawn,
    ionSpawnInterval: ionSpawn.spawnInterval,
    maximumActiveIons: ionSpawn.maximumActiveIons,
    ionMovementSpeed: Object.freeze({
      base: ionSpawn.baseSpeed,
      minimum: ionSpawn.minimumSpeed,
      maximum: ionSpawn.maximumSpeed,
    }),
    tube: settings.energyTube,
    magneticFields: Object.freeze({
      ...magneticFields,
      ...magneticInteraction,
    }),
    icebergSpawn: Object.freeze({
      intervalMinimum: settings.icebergs.spawnIntervalMinimum,
      intervalMaximum: settings.icebergs.spawnIntervalMaximum,
      maximumActive: settings.icebergs.maximumActiveIcebergs,
    }),
    pressureSensitivity: settings.centralPressure,
    missionObjectives: mission.objectives,
    timeLimit: mission.duration,
    presets: Object.freeze(settings),
  });
}

function resolveCampaignStorage(storage) {
  if (storage !== undefined) {
    return storage;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidVictoryResult(result, levelId) {
  return Boolean(
    result
    && typeof result === "object"
    && !Array.isArray(result)
    && result.levelId === levelId
    && result.outcome === "VICTORY"
    && Number.isFinite(result.score)
    && Number.isFinite(result.timeTaken)
    && result.timeTaken >= 0
    && Number.isFinite(result.totalIonsSpawned)
    && result.totalIonsSpawned >= 0
    && Number.isFinite(result.totalIonsFocused)
    && result.totalIonsFocused >= 0
    && Number.isFinite(result.totalIonsLost)
    && result.totalIonsLost >= 0
    && Number.isFinite(result.focusSuccessPercent),
  );
}

export function createCampaignManager(config, storage) {
  const levelOrder = config.campaign.levelOrder;
  if (levelOrder.length !== 5 || new Set(levelOrder).size !== levelOrder.length) {
    throw new RangeError("Campaign configuration must contain five unique level IDs.");
  }

  const levels = levelOrder.map((levelId, index) => {
    const settings = resolveCampaignLevelSettings(config, levelId);
    if (
      settings.id !== levelId
      || typeof settings.name !== "string"
      || typeof settings.difficulty !== "string"
      || settings.levelNumber !== index + 1
      || settings.name !== settings.presets.missions.name
      || settings.difficulty !== settings.presets.missions.difficulty
    ) {
      throw new RangeError(`Campaign level "${levelId}" has inconsistent metadata.`);
    }
    return settings;
  });

  const levelById = new Map(levels.map((level) => [level.id, level]));
  const storageReference = resolveCampaignStorage(storage);
  const completedLevels = new Set();
  const completedLevelResults = new Map();
  const unlockedLevels = new Set([levelOrder[0]]);
  let currentLevelId = levelOrder[0];
  let campaignCompleted = false;
  let campaignResults = null;

  function loadSavedProgress() {
    if (!storageReference) {
      return;
    }
    let raw = null;
    try {
      raw = storageReference.getItem(CAMPAIGN_STORAGE_KEY);
    } catch {
      return;
    }
    if (!raw) {
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return;
    }

    if (Array.isArray(parsed.unlockedLevels)) {
      for (const levelId of parsed.unlockedLevels) {
        if (typeof levelId === "string" && levelById.has(levelId)) {
          unlockedLevels.add(levelId);
        }
      }
    }

    if (Array.isArray(parsed.completedLevels)) {
      for (const levelId of parsed.completedLevels) {
        if (typeof levelId === "string" && levelById.has(levelId)) {
          completedLevels.add(levelId);
          unlockedLevels.add(levelId);
          const nextLevelId = levelOrder[levelOrder.indexOf(levelId) + 1];
          if (nextLevelId) {
            unlockedLevels.add(nextLevelId);
          }
        }
      }
    }

    if (
      parsed.completedLevelResults
      && typeof parsed.completedLevelResults === "object"
      && !Array.isArray(parsed.completedLevelResults)
    ) {
      for (const levelId of completedLevels) {
        const savedResult = parsed.completedLevelResults[levelId];
        if (isValidVictoryResult(savedResult, levelId)) {
          completedLevelResults.set(levelId, Object.freeze({ ...savedResult }));
        }
      }
    }

    if (
      typeof parsed.currentLevelId === "string"
      && unlockedLevels.has(parsed.currentLevelId)
    ) {
      currentLevelId = parsed.currentLevelId;
    } else {
      currentLevelId = getContinueLevelId() || levelOrder[0];
    }

    campaignCompleted = completedLevels.size === levels.length;
    if (campaignCompleted && completedLevelResults.size === levels.length) {
      campaignResults = calculateCampaignResults(
        Array.from(completedLevelResults.values()),
        levelOrder,
      );
    }
  }

  function saveProgress() {
    if (!storageReference) {
      return;
    }
    try {
      const serializedResults = {};
      for (const [levelId, result] of completedLevelResults.entries()) {
        serializedResults[levelId] = result;
      }
      storageReference.setItem(
        CAMPAIGN_STORAGE_KEY,
        JSON.stringify({
          currentLevelId,
          unlockedLevels: levelOrder.filter((id) => unlockedLevels.has(id)),
          completedLevels: levelOrder.filter((id) => completedLevels.has(id)),
          completedLevelResults: serializedResults,
        }),
      );
    } catch {
      // Ignore storage write errors (e.g. private browsing or quota limits).
    }
  }

  loadSavedProgress();

  function getContinueLevelId() {
    if (campaignCompleted) {
      return null;
    }
    const availableLevels = levelOrder.filter(
      (levelId) => unlockedLevels.has(levelId) && !completedLevels.has(levelId),
    );
    return availableLevels[availableLevels.length - 1] || null;
  }

  function getProgress() {
    const unlockedIds = levelOrder.filter((levelId) => unlockedLevels.has(levelId));
    return {
      currentLevelNumber: levelById.get(currentLevelId).levelNumber,
      levelCount: levels.length,
      completedCount: completedLevels.size,
      unlockedCount: unlockedLevels.size,
      campaignCompleted,
      highestUnlockedLevelId: unlockedIds[unlockedIds.length - 1],
    };
  }

  return {
    getCurrentLevelId() {
      return currentLevelId;
    },
    getCurrentLevel() {
      return levelById.get(currentLevelId);
    },
    getLevel(levelId) {
      const level = levelById.get(levelId);
      if (!level) {
        throw new RangeError(`Unknown campaign level "${levelId}".`);
      }
      return level;
    },
    getLevels() {
      return levels.map((level) => ({
        ...level,
        unlocked: unlockedLevels.has(level.id),
        completed: completedLevels.has(level.id),
        current: level.id === currentLevelId,
      }));
    },
    getProgress,
    getContinueLevelId,
    getCampaignResults() {
      return campaignResults;
    },
    isLevelUnlocked(levelId) {
      return unlockedLevels.has(levelId);
    },
    selectLevel(levelId) {
      if (!levelById.has(levelId)) {
        throw new RangeError(`Unknown campaign level "${levelId}".`);
      }
      if (!unlockedLevels.has(levelId)) {
        return false;
      }
      currentLevelId = levelId;
      saveProgress();
      return true;
    },
    completeCurrentLevel(levelId = currentLevelId, levelResult = null) {
      if (levelId !== currentLevelId) {
        throw new RangeError("Only the active campaign level can be completed.");
      }
      if (!unlockedLevels.has(levelId)) {
        throw new RangeError(`Campaign level "${levelId}" is locked.`);
      }
      if (levelResult) {
        if (levelResult.levelId !== levelId || levelResult.outcome !== "VICTORY") {
          throw new TypeError("Only a victory result for the active level can be recorded.");
        }
        if (!completedLevelResults.has(levelId)) {
          completedLevelResults.set(levelId, levelResult);
        }
      }

      completedLevels.add(levelId);
      const currentIndex = levelOrder.indexOf(levelId);
      const nextLevelId = levelOrder[currentIndex + 1] || null;
      if (nextLevelId) {
        unlockedLevels.add(nextLevelId);
      }
      campaignCompleted = completedLevels.size === levels.length;
      if (campaignCompleted && !campaignResults) {
        campaignResults = calculateCampaignResults(
          Array.from(completedLevelResults.values()),
          levelOrder,
        );
      }
      saveProgress();
      return {
        completedLevelId: levelId,
        nextLevelId: getContinueLevelId(),
        campaignCompleted,
        progress: getProgress(),
        campaignResults,
      };
    },
    resetCampaign() {
      completedLevels.clear();
      completedLevelResults.clear();
      unlockedLevels.clear();
      unlockedLevels.add(levelOrder[0]);
      currentLevelId = levelOrder[0];
      campaignCompleted = false;
      campaignResults = null;
      saveProgress();
      return currentLevelId;
    },
  };
}
