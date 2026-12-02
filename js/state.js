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
    poles: createPoleStates(
      config.magneticFields || GAME_CONFIG.magneticFields,
      settings.width,
      settings.height,
    ),
  };

  updatePlayerCollisionBounds(player);
  return player;
}

export function createInitialState(config = GAME_CONFIG, level = "frozenPassage") {
  const {
    canvasWidth = 1280,
    canvasHeight = 720,
    snowParticleCount = 34,
    snowFallSpeed = 28,
    snowDriftSpeed = 8,
    floatingIceSpeed = 5,
  } = config;

  return {
    gameStarted: false,
    gameOver: false,
    gameWon: false,
    score: 0,
    pressure: 0,
    maxPressure: 100,
    timeRemaining: 180,
    ions: [],
    magneticDebugMode: false,
    collisionDebugMode: false,
    ionSpawner: {
      elapsed: 0,
      chargeAccumulator: 0,
      nextSpawnPoint: 0,
    },
    rigs: [],
    icebergs: [],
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
