import { GAME_CONFIG } from "./config.js";
import { createCamera, updateCamera } from "./camera.js";
import { updateCollisions } from "./collision.js";
import {
  resolveCentralPressureSettings,
  updateCentralPressure,
} from "./central-pressure.js";
import {
  resolvePressureFailureSettings,
  updatePressureFailure,
} from "./pressure-failure.js";
import {
  detectRouteObstruction,
  resolveRouteObstructionSettings,
  updateIcebergImpactParticles,
  updateRouteStatus,
} from "./route-obstruction.js";
import { createBackground, render, update } from "./game.js";
import {
  activatePole,
  deactivateAllPoles,
  togglePolePolarity,
  updatePoleFields,
} from "./magnetic-fields.js";
import { calculateMagneticForces } from "./magnetic-interactions.js";
import { createEnergyTube, updateIonTubeDetection } from "./energy-tube.js";
import {
  resolveIonFocusingSettings,
  updateIonFocusing,
} from "./ion-focusing.js";
import { createFocusingHud, updateFocusingHud } from "./focusing-hud.js";
import { createFieldHud, updateFieldHud } from "./hud.js";
import { createPressureHud, updatePressureHud } from "./pressure-hud.js";
import { createRouteHud, updateRouteHud } from "./route-hud.js";
import {
  resolveIcebergSettings,
  spawnIceberg,
  updateIcebergCollisions,
  updateIcebergs,
} from "./icebergs.js";
import {
  resolveIonSpawnSettings,
  spawnIon,
  updateIonMovement,
  updateIonSpawning,
  updateIonVisuals,
} from "./ions.js";
import { isPlayerMovementKey, updatePlayer } from "./player.js";
import { createInitialState } from "./state.js";

const ACTIVATION_KEYS = new Map([
  ["Digit1", "northwest"], ["Numpad1", "northwest"],
  ["Digit2", "northeast"], ["Numpad2", "northeast"],
  ["Digit3", "southwest"], ["Numpad3", "southwest"],
  ["Digit4", "southeast"], ["Numpad4", "southeast"],
]);

const POLARITY_KEYS = new Map([
  ["KeyQ", "northwest"],
  ["KeyW", "northeast"],
  ["KeyE", "southwest"],
  ["KeyR", "southeast"],
]);

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Required game canvas "#game-canvas" was not found.');
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("The browser could not create a 2D canvas context.");
}

const currentLevel = "frozenPassage";
const gameState = createInitialState(GAME_CONFIG, currentLevel);
const ionSpawnSettings = resolveIonSpawnSettings(GAME_CONFIG, currentLevel);
const energyTube = createEnergyTube(
  GAME_CONFIG,
  currentLevel,
  GAME_CONFIG.canvasWidth,
  GAME_CONFIG.canvasHeight,
);
const focusingSettings = resolveIonFocusingSettings(GAME_CONFIG, currentLevel);
const pressureSettings = resolveCentralPressureSettings(GAME_CONFIG, currentLevel);
const pressureFailureSettings = resolvePressureFailureSettings(GAME_CONFIG, currentLevel);
const icebergSettings = resolveIcebergSettings(GAME_CONFIG, currentLevel);
const routeObstructionSettings = resolveRouteObstructionSettings(
  GAME_CONFIG,
  currentLevel,
);
const camera = createCamera(
  GAME_CONFIG.camera,
  currentLevel,
  GAME_CONFIG.canvasWidth,
  GAME_CONFIG.canvasHeight,
);
const scene = createBackground(GAME_CONFIG);
const pressedKeys = new Set();
const fieldHud = createFieldHud(
  document.querySelector("#field-hud"),
  gameState.player.poles,
);
const focusingHud = createFocusingHud(
  document.querySelector("#focus-hud"),
  gameState.player.poles,
);
const pressureHud = createPressureHud(document.querySelector("#pressure-hud"));
const routeHud = createRouteHud(document.querySelector("#route-hud"));
const failureOverlay = document.querySelector("#failure-overlay");
if (!failureOverlay) {
  throw new Error('Required failure overlay "#failure-overlay" was not found.');
}
let pixelRatio = 0;

function handleKeyDown(event) {
  if (gameState.gameOver) {
    if (event.code.startsWith("Arrow")) {
      event.preventDefault();
    }
    return;
  }

  if (isPlayerMovementKey(event.code)) {
    pressedKeys.add(event.code);
    if (event.code.startsWith("Arrow")) {
      event.preventDefault();
    }
  }

  if (event.repeat) {
    return;
  }

  if (event.code === "KeyI") {
    spawnIon(gameState, ionSpawnSettings);
    return;
  }

  if (event.code === "KeyB") {
    spawnIceberg(gameState, icebergSettings);
    return;
  }

  if (event.code === "KeyM") {
    gameState.magneticDebugMode = !gameState.magneticDebugMode;
    return;
  }

  if (event.code === "KeyC") {
    gameState.collisionDebugMode = !gameState.collisionDebugMode;
    return;
  }

  if (event.code === "KeyP") {
    gameState.pressureDebugMode = !gameState.pressureDebugMode;
    return;
  }

  const activationPole = ACTIVATION_KEYS.get(event.code);
  if (activationPole) {
    activatePole(gameState.player.poles, activationPole);
    updateFieldHud(fieldHud, gameState.player.poles);
    return;
  }

  if (event.code === "Digit0" || event.code === "Numpad0") {
    deactivateAllPoles(gameState.player.poles);
    updateFieldHud(fieldHud, gameState.player.poles);
    return;
  }

  const polarityPole = POLARITY_KEYS.get(event.code);
  if (polarityPole) {
    togglePolePolarity(gameState.player.poles, polarityPole);
    updateFieldHud(fieldHud, gameState.player.poles);
  }
}

function handleKeyUp(event) {
  pressedKeys.delete(event.code);
}

function clearPressedKeys() {
  pressedKeys.clear();
}

function updateFailureOverlay() {
  const visible = gameState.gameOver
    && gameState.failureSequenceElapsed >= pressureFailureSettings.failureMessageDelay;
  const visibleValue = String(visible);
  if (failureOverlay.dataset.visible !== visibleValue) {
    failureOverlay.dataset.visible = visibleValue;
    failureOverlay.setAttribute("aria-hidden", String(!visible));
  }
}

function resizeCanvas() {
  const nextPixelRatio = Math.min(window.devicePixelRatio || 1, GAME_CONFIG.maxDevicePixelRatio);
  if (nextPixelRatio === pixelRatio) {
    return;
  }

  pixelRatio = nextPixelRatio;
  canvas.width = Math.round(GAME_CONFIG.canvasWidth * pixelRatio);
  canvas.height = Math.round(GAME_CONFIG.canvasHeight * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

let previousTimestamp = null;

function gameLoop(timestamp) {
  resizeCanvas();

  const deltaTime = previousTimestamp === null
    ? 0
    : Math.min((timestamp - previousTimestamp) / 1000, GAME_CONFIG.maxDeltaTime);
  previousTimestamp = timestamp;

  if (gameState.gameOver) {
    updatePressureFailure(gameState, deltaTime, pressureFailureSettings);
  } else {
    update(gameState, deltaTime, GAME_CONFIG);
    updateIcebergs(gameState, deltaTime, icebergSettings);
    detectRouteObstruction(gameState.icebergs, energyTube);
    updatePlayer(gameState.player, pressedKeys, deltaTime, GAME_CONFIG);
    updatePoleFields(
      gameState.player.poles,
      deltaTime,
      GAME_CONFIG.magneticFields,
    );
    calculateMagneticForces(
      gameState.ions,
      gameState.player,
      ionSpawnSettings,
    );
    updateIonFocusing(gameState.ions, energyTube, focusingSettings, deltaTime);
    updateIonMovement(
      gameState.ions,
      deltaTime,
      ionSpawnSettings,
      focusingSettings,
      energyTube,
      routeObstructionSettings,
    );
    updateCollisions(gameState, GAME_CONFIG, energyTube, deltaTime);
    updateIcebergCollisions(gameState, icebergSettings);
    updateIcebergImpactParticles(
      gameState,
      deltaTime,
      routeObstructionSettings,
    );
    updateRouteStatus(gameState, energyTube);
    updateIonVisuals(gameState.ions, deltaTime, ionSpawnSettings);
    updateIonSpawning(gameState, deltaTime, ionSpawnSettings);
    updateIonTubeDetection(gameState.ions, energyTube);
    updateCentralPressure(
      gameState,
      energyTube,
      deltaTime,
      pressureSettings,
      ionSpawnSettings.maximumMagneticForce,
    );
    updateFieldHud(fieldHud, gameState.player.poles);
    updateFocusingHud(focusingHud, gameState.ions, gameState.player.poles);
    updateRouteHud(routeHud, gameState.routeStatus);
    updateCamera(camera, deltaTime);

    if (updatePressureFailure(gameState, deltaTime, pressureFailureSettings)) {
      clearPressedKeys();
    }
  }

  updatePressureHud(pressureHud, gameState, pressureFailureSettings);
  updateFailureOverlay();
  render(
    context,
    gameState,
    GAME_CONFIG,
    scene,
    camera,
    ionSpawnSettings,
    energyTube,
    pressureFailureSettings,
  );
  window.requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
window.addEventListener("blur", clearPressedKeys);
window.requestAnimationFrame(gameLoop);
