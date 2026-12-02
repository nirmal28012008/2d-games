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

function createLevelPlayerPreset() {
  return Object.freeze({
    spawn: Object.freeze({
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT * 0.6,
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
      frozenPassage: createLevelPlayerPreset(),
      shiftingCurrents: createLevelPlayerPreset(),
      calvingFrontier: createLevelPlayerPreset(),
      pressureAbyss: createLevelPlayerPreset(),
      theLastIce: createLevelPlayerPreset(),
    }),
  }),
  magneticFields: Object.freeze({
    minimumStrength: 0,
    maximumStrength: 100,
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
      frozenPassage: createMagneticInteractionPreset(),
      shiftingCurrents: createMagneticInteractionPreset(),
      calvingFrontier: createMagneticInteractionPreset(),
      pressureAbyss: createMagneticInteractionPreset(),
      theLastIce: createMagneticInteractionPreset(),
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
      ]),
      shiftingCurrents: createIonSpawnPreset([
        [0.53, 0.42], [0.56, 0.47], [0.54, 0.58],
        [0.46, 0.69], [0.62, 0.81], [0.66, 0.91],
      ]),
      calvingFrontier: createIonSpawnPreset([
        [0.52, 0.42], [0.54, 0.49], [0.51, 0.6],
        [0.52, 0.71], [0.64, 0.83], [0.67, 0.92],
      ]),
      pressureAbyss: createIonSpawnPreset([
        [0.53, 0.42], [0.56, 0.48], [0.5, 0.59],
        [0.48, 0.7], [0.62, 0.82], [0.66, 0.92],
      ]),
      theLastIce: createIonSpawnPreset([
        [0.52, 0.42], [0.55, 0.48], [0.49, 0.6],
        [0.53, 0.71], [0.65, 0.83], [0.67, 0.92],
      ]),
    }),
  }),
  title: "Fjordbound",
});
