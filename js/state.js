import { GAME_CONFIG } from "./config.js";
import { createPoleStates } from "./magnetic-fields.js";
import { updatePlayerCollisionBounds } from "./player.js";

function createPlayerState(config, level) {
  const settings = config.player || GAME_CONFIG.player;
  const preset = settings.levels[level];
  if (!preset) {
    throw new RangeError(`Unknown player spawn preset "${level}".`);
  }

  const { x, y } = preset.spawn;
  const player = {
    x,
    y,
    width: settings.width,
    height: settings.height,
    collisionWidth: settings.collisionWidth,
    collisionHeight: settings.collisionHeight,
    maxSpeed: settings.maxSpeed,
    acceleration: settings.acceleration,
    deceleration: settings.deceleration,
    velocity: { x: 0, y: 0 },
    direction: { x: 0, y: -1 },
    rotation: 0,
    collisionBounds: {},
    collisionFlash: 0,
    collisionType: "",
    collisionPointX: x,
    collisionPointY: y,
    icebergCollisionThisFrame: false,
    wasTouchingIceberg: false,
    poles: createPoleStates(
      config.magneticFields || GAME_CONFIG.magneticFields,
      settings.width,
      settings.height,
      level,
    ),
  };

  updatePlayerCollisionBounds(player);
  return player;
}

export function createInitialState(config = GAME_CONFIG, level = "frozenPassage") {
  const campaignLevel = config.campaign
    ? config.campaign.levels[level]
    : null;
  if (config.campaign && !campaignLevel) {
    throw new RangeError(`Unknown campaign level "${level}".`);
  }
  const environment = campaignLevel ? campaignLevel.environment : null;
  const {
    canvasWidth = 1280,
    canvasHeight = 720,
    snowParticleCount = 34,
  } = config;
  const snowFallSpeed = environment
    ? environment.snowFallSpeed
    : config.snowFallSpeed || 28;
  const snowDriftSpeed = environment
    ? environment.snowDriftSpeed
    : config.snowDriftSpeed || 8;
  const floatingIceSpeed = environment
    ? environment.floatingIceSpeed
    : config.floatingIceSpeed || 5;
  const pressurePreset = config.centralPressure
    ? config.centralPressure.levels[level]
    : null;
  const missionPreset = config.missions
    ? config.missions.levels[level]
    : null;

  return {
    level,
    gameStarted: false,
    gamePaused: false,
    gameOver: false,
    gameWon: false,
    gameOverReason: "",
    failureSequenceElapsed: 0,
    score: 0,
    pressure: pressurePreset ? pressurePreset.basePressure : 0,
    maxPressure: pressurePreset ? pressurePreset.maximumPressure : 100,
    timeRemaining: missionPreset ? missionPreset.duration : 180,
    mission: null,
    ions: [],
    magneticDebugMode: false,
    collisionDebugMode: false,
    pressureDebugMode: false,
    pressureBreakdown: {
      unfocusedCount: 0,
      lostCount: 0,
      focusedCount: 0,
      unfocusedIons: 0,
      lostIons: 0,
      stalledIonCount: 0,
      stalledIons: 0,
      obstructedTubeSegments: 0,
      routeObstruction: 0,
      magneticInstability: 0,
      magneticInstabilityIndex: 0,
      tubeCongestion: 0,
      congestionIndex: 0,
      focusingRecovery: 0,
      stableFieldRecovery: 0,
      recovery: 0,
    },
    ionSpawner: {
      elapsed: 0,
      chargeAccumulator: 0,
      nextSpawnPoint: 0,
    },
    icebergSpawner: {
      elapsed: 0,
      nextSpawnInterval: 0,
      nextId: 1,
    },
    rigs: [],
    icebergs: [],
    impactParticles: [],
    routeStatus: {
      totalSegments: 0,
      openSegments: 0,
      obstructedSegments: 0,
      stalledIonCount: 0,
      status: "CLEAR",
    },
    player: createPlayerState(config, level),
    environmentTime: 0,
    snowParticles: Array.from({ length: snowParticleCount }, (_, index) => {
      const variation = ((index * 37) % 101) / 100;
      return {
        x: (index * 197 + 83) % canvasWidth,
        y: (index * 131 + 37) % canvasHeight,
        radius: index % 5 === 0 ? 2 : 1,
        fallSpeed: 8 + variation * snowFallSpeed,
        driftSpeed: (((index * 29) % 7) - 3) * snowDriftSpeed / 3,
      };
    }),
    floatingIce: [
      { x: canvasWidth * 0.48, y: canvasHeight * 0.52, scale: 0.48, phase: 0.4 },
      { x: canvasWidth * 0.49, y: canvasHeight * 0.67, scale: 0.66, phase: 2.1 },
      { x: canvasWidth * 0.54, y: canvasHeight * 0.81, scale: 0.78, phase: 4.2 },
    ].map((floe, index) => ({
      ...floe,
      startX: floe.x,
      startY: floe.y,
      flowSpeed: floatingIceSpeed * (0.6 + index * 0.24),
      driftSpeed: index === 1 ? 0.8 : -0.35,
    })),
  };
}
