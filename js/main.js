import { GAME_CONFIG } from "./config.js";
import { drawGame } from "./game.js";
import { createInitialState } from "./state.js";

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Required game canvas "#game-canvas" was not found.');
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("The browser could not create a 2D canvas context.");
}

const gameState = createInitialState();

function render() {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, GAME_CONFIG.maxDevicePixelRatio);
  canvas.width = Math.round(GAME_CONFIG.canvasWidth * pixelRatio);
  canvas.height = Math.round(GAME_CONFIG.canvasHeight * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  drawGame(context, gameState, GAME_CONFIG);
}

render();
window.addEventListener("resize", render);
