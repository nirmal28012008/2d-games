import { GAME_CONFIG } from "./config.js";
import { createCamera, updateCamera } from "./camera.js";
import { createBackground, render, update } from "./game.js";
import { isPlayerMovementKey, updatePlayer } from "./player.js";
import { createInitialState } from "./state.js";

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
const camera = createCamera(
  GAME_CONFIG.camera,
  currentLevel,
  GAME_CONFIG.canvasWidth,
  GAME_CONFIG.canvasHeight,
);
const scene = createBackground(GAME_CONFIG);
const pressedKeys = new Set();
let pixelRatio = 0;

function handleKeyDown(event) {
  if (!isPlayerMovementKey(event.code)) {
    return;
  }

  pressedKeys.add(event.code);
  if (event.code.startsWith("Arrow")) {
    event.preventDefault();
  }
}

function handleKeyUp(event) {
  pressedKeys.delete(event.code);
}

function clearPressedKeys() {
  pressedKeys.clear();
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

  update(gameState, deltaTime, GAME_CONFIG);
  updatePlayer(gameState.player, pressedKeys, deltaTime, GAME_CONFIG);
  updateCamera(camera, deltaTime);
  render(context, gameState, GAME_CONFIG, scene, camera);
  window.requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
window.addEventListener("blur", clearPressedKeys);
window.requestAnimationFrame(gameLoop);
