const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 720;

const cameraBounds = Object.freeze({
  left: 0,
  top: 0,
  right: CANVAS_WIDTH,
  bottom: CANVAS_HEIGHT,
});

function createLevelCameraPreset() {
  return Object.freeze({
    startX: CANVAS_WIDTH / 2,
    startY: CANVAS_HEIGHT / 2,
    zoom: 1,
    offsetX: CANVAS_WIDTH / 2,
    offsetY: CANVAS_HEIGHT / 2,
    bounds: cameraBounds,
  });
}

function createLevelPlayerPreset(x = CANVAS_WIDTH / 2, y = CANVAS_HEIGHT * 0.6) {
  return Object.freeze({
    spawn: Object.freeze({
      x,
      y,
    }),
  });
}

function createIonSpawnPreset(points, overrides = {}) {
  const {
    maximumActiveIons = 30,
    spawnInterval = 2,
    positiveSpawnRatio = 0.5,
    spawnSpreadX = 12,
    spawnSpreadY = 8,
    baseSpeed = 48,
    minimumSpeed = 34,
    maximumSpeed = 64,
    driftIntensity = 4,
    driftFrequency = 1.5,
    pathFollowingStrength = 5,
    movementVariation = 0.16,
    lookAheadDistance = 24,
    pathSamplesPerSegment = 20,
    trailLength = 7,
    trailSampleInterval = 0.06,
  } = overrides;

  return Object.freeze({
    maximumActiveIons,
    spawnInterval,
    positiveSpawnRatio,
    spawnSpreadX,
    spawnSpreadY,
    baseSpeed,
    minimumSpeed,
    maximumSpeed,
    driftIntensity,
    driftFrequency,
    pathFollowingStrength,
    movementVariation,
    lookAheadDistance,
    pathSamplesPerSegment,
    trailLength,
    trailSampleInterval,
    spawnPoints: Object.freeze(points.map(([x, y]) => Object.freeze({ x, y }))),
    pathWaypoints: Object.freeze(
      (overrides.pathWaypoints || points)
        .map(([x, y]) => Object.freeze({ x, y })),
    ),
  });
}

function createMagneticInteractionPreset(overrides = {}) {
  const {
    magneticForceMultiplier = 50000,
    maximumMagneticForce = 90,
    minimumForceDistance = 12,
    magneticInfluenceRadius = 72,
    maximumIonVelocity = 96,
    magneticDamping = 2.5,
  } = overrides;

  return Object.freeze({
    magneticForceMultiplier,
    maximumMagneticForce,
    minimumForceDistance,
    magneticInfluenceRadius,
    maximumIonVelocity,
    magneticDamping,
  });
}

function createEnergyTubePreset(waypoints, overrides = {}) {
  const {
    width = 42,
    entranceExitProximity = 34,
    animationSpeed = 24,
  } = overrides;

  return Object.freeze({
    width,
    entranceExitProximity,
    animationSpeed,
    waypoints: Object.freeze(
      waypoints.map(([x, y]) => Object.freeze({ x, y })),
    ),
  });
}

function createIonFocusingPreset(overrides = {}) {
  const {
    captureRadius = 150,
    minimumMagneticForce = 0.1,
    minimumGuidanceAlignment = 0.15,
    approachAcceleration = 100,
    tubeFollowingStrength = 6,
    tubeCenteringStrength = 10,
    maximumTubeGuidanceAcceleration = 170,
    guidanceDamping = 3.5,
    approachTimeout = 5,
    lostPathProgress = 0.96,
    focusedBoundaryGrace = 3,
    forwardSpeedRatio = 0.9,
    minimumForwardSpeed = 28,
  } = overrides;

  return Object.freeze({
    captureRadius,
    minimumMagneticForce,
    minimumGuidanceAlignment,
    approachAcceleration,
    tubeFollowingStrength,
    tubeCenteringStrength,
    maximumTubeGuidanceAcceleration,
    guidanceDamping,
    approachTimeout,
    lostPathProgress,
    focusedBoundaryGrace,
    forwardSpeedRatio,
    minimumForwardSpeed,
  });
}

function createCentralPressurePreset(overrides = {}) {
  const {
    basePressure = 6,
    pressurePerUnfocusedIon = 0.8,
    pressurePerLostIon = 2,
    magneticInstabilityMultiplier = 2.4,
    tubeCongestionMultiplier = 1.5,
    pressureRecoveryRate = 0.4,
    stableFieldRecoveryRate = 0.25,
    focusedRecoveryPerIon = 0.4,
    maximumPressureRiseRate = 7,
    maximumPressureRecoveryRate = 3,
    maximumPressure = 100,
    distancePressureMultiplier = 1.2,
    distanceReference = 80,
    forceChangeRateThreshold = 450,
    unstableTurnRateThreshold = 4,
    congestionDistanceMultiplier = 1.4,
    congestionPairSaturation = 4,
    forceChangeWeight = 0.4,
    cancellationWeight = 0.35,
    turnWeight = 0.25,
    poleImbalanceWeight = 0.3,
    pressurePerStalledIon = 0.8,
    pressurePerObstructedTubeSegment = 0.16,
  } = overrides;

  return Object.freeze({
    basePressure,
    pressurePerUnfocusedIon,
    pressurePerLostIon,
    magneticInstabilityMultiplier,
    tubeCongestionMultiplier,
    pressureRecoveryRate,
    stableFieldRecoveryRate,
    focusedRecoveryPerIon,
    maximumPressureRiseRate,
    maximumPressureRecoveryRate,
    maximumPressure,
    distancePressureMultiplier,
    distanceReference,
    forceChangeRateThreshold,
    unstableTurnRateThreshold,
    congestionDistanceMultiplier,
    congestionPairSaturation,
    forceChangeWeight,
    cancellationWeight,
    turnWeight,
    poleImbalanceWeight,
    pressurePerStalledIon,
    pressurePerObstructedTubeSegment,
  });
}

function createPressureFailurePreset() {
  const dangerThresholdPercent = 70;
  const criticalThresholdPercent = 90;
  const redlineThresholdPercent = 100;
  const failureFlashDuration = 0.48;
  const failureShakeDuration = 0.62;
  const failureMessageDelay = 0.58;

  return Object.freeze({
    dangerThresholdPercent,
    criticalThresholdPercent,
    redlineThresholdPercent,
    failureFlashDuration,
    failureShakeDuration,
    failureMessageDelay,
    failureSequenceDuration: Math.max(
      failureFlashDuration,
      failureShakeDuration,
      failureMessageDelay,
    ),
    screenShakeAmplitude: 7,
  });
}

const ICEBERG_SPAWN_REGIONS = Object.freeze([
  { x: 0.495, y: 0.46, spreadX: 0.02, spreadY: 0.012, directionX: 0.12, directionY: 1 },
  { x: 0.495, y: 0.52, spreadX: 0.025, spreadY: 0.014, directionX: 0.08, directionY: 1 },
  { x: 0.485, y: 0.58, spreadX: 0.025, spreadY: 0.014, directionX: -0.12, directionY: 1 },
  { x: 0.475, y: 0.64, spreadX: 0.025, spreadY: 0.014, directionX: -0.18, directionY: 1 },
  { x: 0.47, y: 0.7, spreadX: 0.03, spreadY: 0.016, directionX: -0.04, directionY: 1 },
  { x: 0.49, y: 0.76, spreadX: 0.035, spreadY: 0.016, directionX: 0.18, directionY: 1 },
  { x: 0.51, y: 0.82, spreadX: 0.04, spreadY: 0.018, directionX: 0.38, directionY: 0.92 },
  { x: 0.55, y: 0.88, spreadX: 0.045, spreadY: 0.018, directionX: 0.72, directionY: 0.7 },
].map((region) => Object.freeze(region)));

function createIcebergPreset(overrides = {}) {
  const {
    maximumActiveIcebergs = 8,
    spawnIntervalMinimum = 8,
    spawnIntervalMaximum = 15,
    collisionRestitution = 0.06,
    sizeWeights = { small: 0.4, medium: 0.4, large: 0.2 },
  } = overrides;

  return Object.freeze({
    maximumActiveIcebergs,
    spawnIntervalMinimum,
    spawnIntervalMaximum,
    collisionRestitution,
    sizeWeights: Object.freeze({ ...sizeWeights }),
    spawnRegions: ICEBERG_SPAWN_REGIONS,
  });
}

function createRouteObstructionPreset(overrides = {}) {
  const {
    stallApproachDistance = 36,
    stopBuffer = 4,
    stopTriggerDistance = 1.5,
  } = overrides;

  return Object.freeze({
    stallApproachDistance,
    stopBuffer,
    stopTriggerDistance,
  });
}

function createMissionObjective(
  id,
  title,
  description,
  type,
  target,
  metric = null,
  bonusReward = 0,
) {
  return Object.freeze({
    id,
    title,
    description,
    type,
    target,
    mandatory: true,
    ...(metric ? { metric } : {}),
    ...(bonusReward > 0 ? { bonusReward } : {}),
  });
}

function createEnvironmentPreset(overrides) {
  const {
    skyTop,
    skyMiddle,
    skyHorizon,
    auroraRgb,
    auroraOpacity,
    waterHighlightRgb,
    waterHighlightOpacity,
    fogRgb,
    fogOpacity,
    waterHighlightSpeed,
    fogDriftSpeed,
    snowFallSpeed,
    snowDriftSpeed,
    floatingIceSpeed,
  } = overrides;

  return Object.freeze({
    sky: Object.freeze([skyTop, skyMiddle, skyHorizon]),
    auroraRgb,
    auroraOpacity,
    waterHighlightRgb,
    waterHighlightOpacity,
    fogRgb,
    fogOpacity,
    waterHighlightSpeed,
    fogDriftSpeed,
    snowFallSpeed,
    snowDriftSpeed,
    floatingIceSpeed,
  });
}

const CAMPAIGN_LEVEL_ORDER = Object.freeze([
  "frozenPassage",
  "shiftingCurrents",
  "calvingFrontier",
  "pressureAbyss",
  "theLastIce",
]);

const CAMPAIGN_LEVELS = Object.freeze({
  frozenPassage: Object.freeze({
    id: "frozenPassage",
    name: "Frozen Passage",
    difficulty: "Beginner",
    description: "Learn the four-pole array on a forgiving, open route.",
    environment: createEnvironmentPreset({
      skyTop: "#081c31",
      skyMiddle: "#17394f",
      skyHorizon: "#456b79",
      auroraRgb: "104, 196, 199",
      auroraOpacity: 0.22,
      waterHighlightRgb: "172, 231, 231",
      waterHighlightOpacity: 0.23,
      fogRgb: "185, 225, 224",
      fogOpacity: 0.2,
      waterHighlightSpeed: 0.8,
      fogDriftSpeed: 13,
      snowFallSpeed: 28,
      snowDriftSpeed: 8,
      floatingIceSpeed: 5,
    }),
  }),
  shiftingCurrents: Object.freeze({
    id: "shiftingCurrents",
    name: "Shifting Currents",
    difficulty: "Easy–Medium",
    description: "Steer through shifting currents and a longer channel.",
    environment: createEnvironmentPreset({
      skyTop: "#0a1a31",
      skyMiddle: "#1d3b57",
      skyHorizon: "#527185",
      auroraRgb: "105, 179, 218",
      auroraOpacity: 0.2,
      waterHighlightRgb: "142, 218, 237",
      waterHighlightOpacity: 0.25,
      fogRgb: "159, 211, 226",
      fogOpacity: 0.18,
      waterHighlightSpeed: 1.05,
      fogDriftSpeed: 16,
      snowFallSpeed: 31,
      snowDriftSpeed: 10,
      floatingIceSpeed: 5.8,
    }),
  }),
  calvingFrontier: Object.freeze({
    id: "calvingFrontier",
    name: "Calving Frontier",
    difficulty: "Medium",
    description: "Manage calving floes while keeping the route usable.",
    environment: createEnvironmentPreset({
      skyTop: "#10192f",
      skyMiddle: "#27364f",
      skyHorizon: "#5c6e7c",
      auroraRgb: "178, 157, 208",
      auroraOpacity: 0.2,
      waterHighlightRgb: "180, 218, 228",
      waterHighlightOpacity: 0.21,
      fogRgb: "190, 202, 221",
      fogOpacity: 0.19,
      waterHighlightSpeed: 1.2,
      fogDriftSpeed: 19,
      snowFallSpeed: 35,
      snowDriftSpeed: 11,
      floatingIceSpeed: 6.2,
    }),
  }),
  pressureAbyss: Object.freeze({
    id: "pressureAbyss",
    name: "Pressure Abyss",
    difficulty: "Hard",
    description: "Survive high pressure, narrow passages, and frequent ice.",
    environment: createEnvironmentPreset({
      skyTop: "#061426",
      skyMiddle: "#122c46",
      skyHorizon: "#38596d",
      auroraRgb: "73, 156, 196",
      auroraOpacity: 0.17,
      waterHighlightRgb: "117, 194, 215",
      waterHighlightOpacity: 0.18,
      fogRgb: "139, 183, 204",
      fogOpacity: 0.16,
      waterHighlightSpeed: 1.35,
      fogDriftSpeed: 22,
      snowFallSpeed: 39,
      snowDriftSpeed: 13,
      floatingIceSpeed: 6.8,
    }),
  }),
  theLastIce: Object.freeze({
    id: "theLastIce",
    name: "The Last Ice",
    difficulty: "Expert",
    description: "Master every system in the fjord's final passage.",
    environment: createEnvironmentPreset({
      skyTop: "#041322",
      skyMiddle: "#15334a",
      skyHorizon: "#648494",
      auroraRgb: "120, 218, 226",
      auroraOpacity: 0.27,
      waterHighlightRgb: "194, 239, 238",
      waterHighlightOpacity: 0.28,
      fogRgb: "194, 230, 229",
      fogOpacity: 0.22,
      waterHighlightSpeed: 1.55,
      fogDriftSpeed: 26,
      snowFallSpeed: 43,
      snowDriftSpeed: 15,
      floatingIceSpeed: 7.4,
    }),
  }),
});

function createMissionPreset(levelId, duration, objectives) {
  const level = CAMPAIGN_LEVELS[levelId];
  if (!level) {
    throw new RangeError(`Unknown campaign level "${levelId}".`);
  }

  return Object.freeze({
    name: level.name,
    difficulty: level.difficulty,
    duration,
    objectives: Object.freeze(objectives),
  });
}

export const GAME_CONFIG = Object.freeze({
  canvasWidth: CANVAS_WIDTH,
  canvasHeight: CANVAS_HEIGHT,
  maxDevicePixelRatio: 2,
  maxDeltaTime: 0.05,
  snowParticleCount: 34,
  snowFallSpeed: 28,
  snowDriftSpeed: 8,
  waterHighlightSpeed: 0.8,
  fogDriftSpeed: 13,
  floatingIceSpeed: 5,
  camera: Object.freeze({
    smoothing: 8,
    minZoom: 0.8,
    maxZoom: 2.4,
    levels: Object.freeze({
      frozenPassage: createLevelCameraPreset(),
      shiftingCurrents: createLevelCameraPreset(),
      calvingFrontier: createLevelCameraPreset(),
      pressureAbyss: createLevelCameraPreset(),
      theLastIce: createLevelCameraPreset(),
    }),
  }),
  campaign: Object.freeze({
    levelOrder: CAMPAIGN_LEVEL_ORDER,
    levels: CAMPAIGN_LEVELS,
    transitionDuration: 0.38,
  }),
  player: Object.freeze({
    width: 78,
    height: 64,
    collisionWidth: 54,
    collisionHeight: 40,
    maxSpeed: 190,
    acceleration: 720,
    deceleration: 960,
    playableChannel: Object.freeze([
      Object.freeze([0.36, 0.465, 0.52]),
      Object.freeze([0.4, 0.44, 0.55]),
      Object.freeze([0.46, 0.425, 0.565]),
      Object.freeze([0.52, 0.41, 0.57]),
      Object.freeze([0.59, 0.405, 0.55]),
      Object.freeze([0.68, 0.42, 0.53]),
      Object.freeze([0.76, 0.39, 0.59]),
      Object.freeze([0.86, 0.31, 0.69]),
      Object.freeze([0.97, 0.23, 0.78]),
    ]),
    levels: Object.freeze({
      frozenPassage: createLevelPlayerPreset(CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.6),
      shiftingCurrents: createLevelPlayerPreset(CANVAS_WIDTH * 0.485, CANVAS_HEIGHT * 0.62),
      calvingFrontier: createLevelPlayerPreset(CANVAS_WIDTH * 0.515, CANVAS_HEIGHT * 0.64),
      pressureAbyss: createLevelPlayerPreset(CANVAS_WIDTH * 0.475, CANVAS_HEIGHT * 0.66),
      theLastIce: createLevelPlayerPreset(CANVAS_WIDTH * 0.525, CANVAS_HEIGHT * 0.67),
    }),
  }),
  magneticFields: Object.freeze({
    minimumStrength: 0,
    maximumStrength: 100,
    levels: Object.freeze({
      frozenPassage: Object.freeze({ initialStrength: 64 }),
      shiftingCurrents: Object.freeze({ initialStrength: 58 }),
      calvingFrontier: Object.freeze({ initialStrength: 54 }),
      pressureAbyss: Object.freeze({ initialStrength: 48 }),
      theLastIce: Object.freeze({ initialStrength: 44 }),
    }),
    minimumRadius: 20,
    maximumRadius: 72,
    minimumOpacity: 0.035,
    maximumOpacity: 0.2,
    poleOffsetX: 0.36,
    poleOffsetY: 0.31,
    lineCount: 3,
    animationSpeed: 1.8,
    poles: Object.freeze([
      Object.freeze({
        id: "northwest",
        name: "North-West",
        polarity: "North",
        strength: 50,
        x: -1,
        y: -1,
      }),
      Object.freeze({
        id: "northeast",
        name: "North-East",
        polarity: "South",
        strength: 50,
        x: 1,
        y: -1,
      }),
      Object.freeze({
        id: "southwest",
        name: "South-West",
        polarity: "South",
        strength: 50,
        x: -1,
        y: 1,
      }),
      Object.freeze({
        id: "southeast",
        name: "South-East",
        polarity: "North",
        strength: 50,
        x: 1,
        y: 1,
      }),
    ]),
  }),
  magneticInteraction: Object.freeze({
    levels: Object.freeze({
      frozenPassage: createMagneticInteractionPreset({
        magneticInfluenceRadius: 88,
        maximumIonVelocity: 88,
      }),
      shiftingCurrents: createMagneticInteractionPreset({
        magneticInfluenceRadius: 76,
        maximumIonVelocity: 96,
      }),
      calvingFrontier: createMagneticInteractionPreset({
        magneticForceMultiplier: 46000,
        maximumMagneticForce: 82,
        magneticInfluenceRadius: 68,
        maximumIonVelocity: 104,
      }),
      pressureAbyss: createMagneticInteractionPreset({
        magneticForceMultiplier: 43000,
        maximumMagneticForce: 76,
        magneticInfluenceRadius: 60,
        maximumIonVelocity: 110,
        magneticDamping: 2.8,
      }),
      theLastIce: createMagneticInteractionPreset({
        magneticForceMultiplier: 41000,
        maximumMagneticForce: 72,
        magneticInfluenceRadius: 54,
        maximumIonVelocity: 116,
        magneticDamping: 3,
      }),
    }),
  }),
  energyTube: Object.freeze({
    pathSamplesPerSegment: 24,
    levels: Object.freeze({
      frozenPassage: createEnergyTubePreset([
        [0.5, 0.36], [0.52, 0.44], [0.54, 0.51], [0.53, 0.58],
        [0.48, 0.66], [0.5, 0.74], [0.61, 0.84], [0.68, 0.96],
      ]),
      shiftingCurrents: createEnergyTubePreset([
        [0.49, 0.36], [0.52, 0.42], [0.55, 0.49], [0.53, 0.55],
        [0.46, 0.62], [0.44, 0.66], [0.49, 0.7], [0.54, 0.74],
        [0.58, 0.8], [0.64, 0.87], [0.7, 0.96],
      ], { width: 40 }),
      calvingFrontier: createEnergyTubePreset([
        [0.5, 0.36], [0.53, 0.42], [0.53, 0.48], [0.49, 0.53],
        [0.44, 0.59], [0.45, 0.64], [0.51, 0.68], [0.53, 0.73],
        [0.55, 0.78], [0.63, 0.85], [0.69, 0.96],
      ], { width: 38, animationSpeed: 28 }),
      pressureAbyss: createEnergyTubePreset([
        [0.49, 0.36], [0.52, 0.41], [0.51, 0.46], [0.55, 0.51],
        [0.53, 0.56], [0.46, 0.61], [0.44, 0.66], [0.48, 0.7],
        [0.54, 0.74], [0.55, 0.79], [0.62, 0.84], [0.67, 0.9],
        [0.7, 0.96],
      ], { width: 32, entranceExitProximity: 30, animationSpeed: 32 }),
      theLastIce: createEnergyTubePreset([
        [0.5, 0.36], [0.52, 0.41], [0.52, 0.46], [0.5, 0.5],
        [0.46, 0.54], [0.46, 0.6], [0.5, 0.65], [0.51, 0.69],
        [0.49, 0.73], [0.48, 0.78], [0.55, 0.82], [0.64, 0.87],
        [0.68, 0.93], [0.71, 0.97],
      ], { width: 30, entranceExitProximity: 28, animationSpeed: 36 }),
    }),
  }),
  ionFocusing: Object.freeze({
    levels: Object.freeze({
      frozenPassage: createIonFocusingPreset({
        captureRadius: 175,
        minimumMagneticForce: 0.08,
        minimumGuidanceAlignment: 0.12,
        approachAcceleration: 125,
        tubeFollowingStrength: 7,
        tubeCenteringStrength: 12,
        maximumTubeGuidanceAcceleration: 190,
        guidanceDamping: 3,
      }),
      shiftingCurrents: createIonFocusingPreset({
        captureRadius: 150,
        minimumMagneticForce: 0.12,
        minimumGuidanceAlignment: 0.18,
        approachAcceleration: 100,
        tubeFollowingStrength: 6,
        tubeCenteringStrength: 10,
        maximumTubeGuidanceAcceleration: 160,
        guidanceDamping: 3.5,
      }),
      calvingFrontier: createIonFocusingPreset({
        captureRadius: 125,
        minimumMagneticForce: 0.18,
        minimumGuidanceAlignment: 0.25,
        approachAcceleration: 78,
        tubeFollowingStrength: 5.2,
        tubeCenteringStrength: 8,
        maximumTubeGuidanceAcceleration: 135,
        guidanceDamping: 4,
      }),
      pressureAbyss: createIonFocusingPreset({
        captureRadius: 105,
        minimumMagneticForce: 0.24,
        minimumGuidanceAlignment: 0.32,
        approachAcceleration: 58,
        tubeFollowingStrength: 4.5,
        tubeCenteringStrength: 6.5,
        maximumTubeGuidanceAcceleration: 110,
        guidanceDamping: 4.5,
      }),
      theLastIce: createIonFocusingPreset({
        captureRadius: 90,
        minimumMagneticForce: 0.3,
        minimumGuidanceAlignment: 0.4,
        approachAcceleration: 42,
        tubeFollowingStrength: 3.8,
        tubeCenteringStrength: 5.5,
        maximumTubeGuidanceAcceleration: 90,
        guidanceDamping: 5,
      }),
    }),
  }),
  centralPressure: Object.freeze({
    levels: Object.freeze({
      frozenPassage: createCentralPressurePreset({
        basePressure: 5,
        pressurePerUnfocusedIon: 0.8,
        pressurePerLostIon: 2,
        magneticInstabilityMultiplier: 2.2,
        tubeCongestionMultiplier: 1.3,
        pressureRecoveryRate: 0.4,
        stableFieldRecoveryRate: 0.25,
        focusedRecoveryPerIon: 0.4,
        maximumPressureRiseRate: 5,
        maximumPressureRecoveryRate: 3,
        pressurePerStalledIon: 0.55,
        pressurePerObstructedTubeSegment: 0.08,
      }),
      shiftingCurrents: createCentralPressurePreset({
        basePressure: 7,
        pressurePerUnfocusedIon: 0.95,
        pressurePerLostIon: 2.5,
        magneticInstabilityMultiplier: 2.8,
        tubeCongestionMultiplier: 1.7,
        pressureRecoveryRate: 0.36,
        stableFieldRecoveryRate: 0.23,
        focusedRecoveryPerIon: 0.42,
        maximumPressureRiseRate: 6.5,
        maximumPressureRecoveryRate: 2.7,
        pressurePerStalledIon: 0.75,
        pressurePerObstructedTubeSegment: 0.12,
      }),
      calvingFrontier: createCentralPressurePreset({
        basePressure: 9,
        pressurePerUnfocusedIon: 1.1,
        pressurePerLostIon: 3,
        magneticInstabilityMultiplier: 3.4,
        tubeCongestionMultiplier: 2.1,
        pressureRecoveryRate: 0.32,
        stableFieldRecoveryRate: 0.21,
        focusedRecoveryPerIon: 0.44,
        maximumPressureRiseRate: 7.5,
        maximumPressureRecoveryRate: 2.4,
        pressurePerStalledIon: 0.95,
        pressurePerObstructedTubeSegment: 0.16,
      }),
      pressureAbyss: createCentralPressurePreset({
        basePressure: 11,
        pressurePerUnfocusedIon: 1.25,
        pressurePerLostIon: 3.6,
        magneticInstabilityMultiplier: 4.1,
        tubeCongestionMultiplier: 2.5,
        pressureRecoveryRate: 0.28,
        stableFieldRecoveryRate: 0.18,
        focusedRecoveryPerIon: 0.46,
        maximumPressureRiseRate: 8.5,
        maximumPressureRecoveryRate: 2.1,
        pressurePerStalledIon: 1.2,
        pressurePerObstructedTubeSegment: 0.21,
      }),
      theLastIce: createCentralPressurePreset({
        basePressure: 12,
        pressurePerUnfocusedIon: 1.4,
        pressurePerLostIon: 4.2,
        magneticInstabilityMultiplier: 4.8,
        tubeCongestionMultiplier: 2.9,
        pressureRecoveryRate: 0.24,
        stableFieldRecoveryRate: 0.16,
        focusedRecoveryPerIon: 0.48,
        maximumPressureRiseRate: 9.5,
        maximumPressureRecoveryRate: 1.8,
        pressurePerStalledIon: 1.45,
        pressurePerObstructedTubeSegment: 0.26,
      }),
    }),
  }),
  pressureFailure: Object.freeze({
    levels: Object.freeze({
      frozenPassage: createPressureFailurePreset(),
      shiftingCurrents: createPressureFailurePreset(),
      calvingFrontier: createPressureFailurePreset(),
      pressureAbyss: createPressureFailurePreset(),
      theLastIce: createPressureFailurePreset(),
    }),
  }),
  icebergs: Object.freeze({
    maximumActiveIcebergs: 8,
    spawnAttempts: 18,
    spawnClearance: 8,
    maximumImpactParticles: 48,
    impactParticleCount: 4,
    minimumVertices: 7,
    maximumVertices: 11,
    bobAmplitudeMinimum: 1.5,
    bobAmplitudeMaximum: 3.5,
    bobSpeedMinimum: 0.65,
    bobSpeedMaximum: 1.1,
    rotationSpeedMinimum: 0.012,
    rotationSpeedMaximum: 0.038,
    sizeTypes: Object.freeze({
      small: Object.freeze({
        minimumWidth: 34,
        maximumWidth: 48,
        minimumHeightRatio: 0.66,
        maximumHeightRatio: 0.86,
        minimumSpeed: 2,
        maximumSpeed: 3.8,
      }),
      medium: Object.freeze({
        minimumWidth: 56,
        maximumWidth: 82,
        minimumHeightRatio: 0.66,
        maximumHeightRatio: 0.86,
        minimumSpeed: 1.2,
        maximumSpeed: 2.8,
      }),
      large: Object.freeze({
        minimumWidth: 88,
        maximumWidth: 118,
        minimumHeightRatio: 0.66,
        maximumHeightRatio: 0.86,
        minimumSpeed: 0.7,
        maximumSpeed: 1.8,
      }),
    }),
    levels: Object.freeze({
      frozenPassage: createIcebergPreset({
        maximumActiveIcebergs: 3,
        spawnIntervalMinimum: 13,
        spawnIntervalMaximum: 15,
        collisionRestitution: 0.04,
        sizeWeights: { small: 1, medium: 0, large: 0 },
      }),
      shiftingCurrents: createIcebergPreset({
        maximumActiveIcebergs: 5,
        spawnIntervalMinimum: 10,
        spawnIntervalMaximum: 13,
        collisionRestitution: 0.06,
        sizeWeights: { small: 0.56, medium: 0.38, large: 0.06 },
      }),
      calvingFrontier: createIcebergPreset({
        maximumActiveIcebergs: 7,
        spawnIntervalMinimum: 8,
        spawnIntervalMaximum: 11,
        collisionRestitution: 0.08,
        sizeWeights: { small: 0.25, medium: 0.5, large: 0.25 },
      }),
      pressureAbyss: createIcebergPreset({
        maximumActiveIcebergs: 8,
        spawnIntervalMinimum: 8,
        spawnIntervalMaximum: 10,
        collisionRestitution: 0.1,
        sizeWeights: { small: 0.1, medium: 0.42, large: 0.48 },
      }),
      theLastIce: createIcebergPreset({
        maximumActiveIcebergs: 8,
        spawnIntervalMinimum: 8,
        spawnIntervalMaximum: 9,
        collisionRestitution: 0.12,
        sizeWeights: { small: 0.3, medium: 0.35, large: 0.35 },
      }),
    }),
  }),
  routeObstruction: Object.freeze({
    impactParticleCount: 4,
    minimumImpactSpeed: 20,
    maximumImpactSpeed: 52,
    impactParticleLifetime: 0.34,
    levels: Object.freeze({
      frozenPassage: createRouteObstructionPreset({
        stallApproachDistance: 54,
        stopBuffer: 4,
        stopTriggerDistance: 1.5,
      }),
      shiftingCurrents: createRouteObstructionPreset({
        stallApproachDistance: 44,
        stopBuffer: 4,
        stopTriggerDistance: 1.5,
      }),
      calvingFrontier: createRouteObstructionPreset({
        stallApproachDistance: 36,
        stopBuffer: 3.5,
        stopTriggerDistance: 1.5,
      }),
      pressureAbyss: createRouteObstructionPreset({
        stallApproachDistance: 28,
        stopBuffer: 3,
        stopTriggerDistance: 1.5,
      }),
      theLastIce: createRouteObstructionPreset({
        stallApproachDistance: 22,
        stopBuffer: 2.5,
        stopTriggerDistance: 1.5,
      }),
    }),
  }),
  scoring: Object.freeze({
    focusedIonPoints: 100,
    missionCompletionBonus: 500,
    remainingSecondBonus: 10,
    lostIonPenalty: 50,
    criticalPressurePenalty: 100,
  }),
  missions: Object.freeze({
    warningThresholds: Object.freeze([60, 30, 10]),
    levels: Object.freeze({
      frozenPassage: createMissionPreset("frozenPassage", 180, [
        createMissionObjective(
          "focus-ions",
          "Focus 10 ions",
          "Successfully guide ten ions into the energy tube.",
          "count",
          10,
          "focusedIons",
          100,
        ),
        createMissionObjective(
          "pressure-limit",
          "Keep pressure below 70%",
          "Keep peak central pressure under the safe limit.",
          "pressure-limit",
          70,
          null,
        ),
        createMissionObjective(
          "mission-deadline",
          "Complete before time runs out",
          "Finish every objective before the countdown expires.",
          "deadline",
          180,
          null,
        ),
      ]),
      shiftingCurrents: createMissionPreset("shiftingCurrents", 200, [
        createMissionObjective(
          "focus-ions",
          "Focus 20 ions",
          "Successfully guide twenty ions into the energy tube.",
          "count",
          20,
          "focusedIons",
          200,
        ),
        createMissionObjective(
          "pressure-limit",
          "Keep pressure below 75%",
          "Keep peak central pressure under the safe limit.",
          "pressure-limit",
          75,
          null,
        ),
        createMissionObjective(
          "navigate-tube",
          "Navigate the winding tube",
          "Guide at least one focused ion all the way to the tube exit.",
          "count",
          1,
          "tubeNavigations",
          150,
        ),
      ]),
      calvingFrontier: createMissionPreset("calvingFrontier", 210, [
        createMissionObjective(
          "focus-ions",
          "Focus 25 ions",
          "Successfully guide twenty-five ions into the energy tube.",
          "count",
          25,
          "focusedIons",
          250,
        ),
        createMissionObjective(
          "iceberg-obstruction",
          "Handle an iceberg obstruction",
          "Encounter at least one iceberg intersecting the energy tube.",
          "count",
          1,
          "icebergObstructions",
          150,
        ),
        createMissionObjective(
          "pressure-limit",
          "Keep pressure below 80%",
          "Keep peak central pressure under the safe limit.",
          "pressure-limit",
          80,
          null,
        ),
      ]),
      pressureAbyss: createMissionPreset("pressureAbyss", 240, [
        createMissionObjective(
          "focus-ions",
          "Focus 30 ions",
          "Successfully guide thirty ions into the energy tube.",
          "count",
          30,
          "focusedIons",
          300,
        ),
        createMissionObjective(
          "pressure-survival",
          "Survive increased pressure",
          "Keep peak central pressure below 95% of redline.",
          "pressure-limit",
          95,
          null,
        ),
        createMissionObjective(
          "clear-obstructions",
          "Clear obstructed tube sections",
          "Clear at least two unique tube sections after they are blocked.",
          "count",
          2,
          "clearedTubeSections",
          200,
        ),
        createMissionObjective(
          "route-usable",
          "Maintain a usable route",
          "Leave at least one tube section open when the mission ends.",
          "route-usable",
          1,
        ),
      ]),
      theLastIce: createMissionPreset("theLastIce", 270, [
        createMissionObjective(
          "focus-ions",
          "Focus 40 ions",
          "Successfully guide forty ions into the energy tube.",
          "count",
          40,
          "focusedIons",
          400,
        ),
        createMissionObjective(
          "pressure-limit",
          "Keep pressure below 90%",
          "Keep peak central pressure under the safe limit.",
          "pressure-limit",
          90,
          null,
        ),
        createMissionObjective(
          "route-usable",
          "Finish with the route usable",
          "Leave at least one tube section open when the mission ends.",
          "route-usable",
          1,
        ),
      ]),
    }),
  }),
  ionSpawning: Object.freeze({
    minimumRadius: 4,
    maximumRadius: 7,
    pulseSpeed: 3.6,
    chargeVisuals: Object.freeze({
      positive: Object.freeze({
        color: "#ffb64d",
        glowRgb: "255, 160, 47",
      }),
      negative: Object.freeze({
        color: "#5fe1ff",
        glowRgb: "55, 195, 255",
      }),
    }),
    levels: Object.freeze({
      frozenPassage: createIonSpawnPreset([
        [0.52, 0.42], [0.56, 0.48], [0.52, 0.59],
        [0.49, 0.7], [0.59, 0.82], [0.67, 0.91],
      ], {
        maximumActiveIons: 20,
        spawnInterval: 2.8,
        baseSpeed: 36,
        minimumSpeed: 26,
        maximumSpeed: 46,
        pathFollowingStrength: 5.8,
      }),
      shiftingCurrents: createIonSpawnPreset([
        [0.53, 0.42], [0.56, 0.47], [0.54, 0.58],
        [0.46, 0.69], [0.62, 0.81], [0.66, 0.91],
      ], {
        maximumActiveIons: 24,
        spawnInterval: 2.2,
        baseSpeed: 43,
        minimumSpeed: 33,
        maximumSpeed: 56,
        pathFollowingStrength: 5.3,
      }),
      calvingFrontier: createIonSpawnPreset([
        [0.52, 0.42], [0.54, 0.49], [0.51, 0.6],
        [0.52, 0.71], [0.64, 0.83], [0.67, 0.92],
      ], {
        maximumActiveIons: 28,
        spawnInterval: 1.7,
        baseSpeed: 50,
        minimumSpeed: 39,
        maximumSpeed: 66,
        pathFollowingStrength: 4.9,
      }),
      pressureAbyss: createIonSpawnPreset([
        [0.53, 0.42], [0.56, 0.48], [0.5, 0.59],
        [0.48, 0.7], [0.62, 0.82], [0.66, 0.92],
      ], {
        maximumActiveIons: 30,
        spawnInterval: 1.5,
        baseSpeed: 55,
        minimumSpeed: 43,
        maximumSpeed: 72,
        pathFollowingStrength: 4.5,
      }),
      theLastIce: createIonSpawnPreset([
        [0.52, 0.42], [0.55, 0.48], [0.49, 0.6],
        [0.53, 0.71], [0.65, 0.83], [0.67, 0.92],
      ], {
        maximumActiveIons: 34,
        spawnInterval: 1.25,
        baseSpeed: 60,
        minimumSpeed: 47,
        maximumSpeed: 79,
        pathFollowingStrength: 4.2,
      }),
    }),
  }),
  title: "Fjordbound",
});
