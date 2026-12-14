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
import { createCampaignManager } from "./campaign-manager.js";
import {
  createCampaignHud,
  setCampaignLevelListOpen,
  updateCampaignHud,
} from "./campaign-hud.js";
import {
  createMissionManager,
  pauseGameTimer,
  resumeGameTimer,
  startGameTimer,
  updateGameTimer,
  updateMissionProgress,
} from "./missions.js";
import { createMissionHud, updateMissionHud } from "./mission-hud.js";
import { createMenu } from "./menu.js";
import { createAudioManager } from "./audio-manager.js";
import { calculateLevelResults } from "./results.js";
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
  ["KeyE", "northeast"],
  ["KeyR", "southwest"],
  ["KeyT", "southeast"],
]);

const FAILURE_MESSAGES = Object.freeze({
  PRESSURE: Object.freeze({
    eyebrow: "CONTAINMENT FAILURE",
    reason: "CRITICAL PRESSURE REDLINE",
    message: "Quadrupole stabilization lost.",
  }),
  TIMEOUT: Object.freeze({
    eyebrow: "MISSION FAILURE",
    reason: "MISSION TIMER EXPIRED",
    message: "The mission timer reached zero before the objectives were complete.",
  }),
  PRESSURE_LIMIT: Object.freeze({
    eyebrow: "MISSION FAILURE",
    reason: "PRESSURE LIMIT EXCEEDED",
    message: "Peak central pressure exceeded the mission safety limit.",
  }),
});

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Required game canvas "#game-canvas" was not found.');
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("The browser could not create a 2D canvas context.");
}

const frontEnd = document.querySelector("#front-end");
const gameShell = document.querySelector("#game-shell");
if (!frontEnd || !gameShell) {
  throw new Error("The main menu and gameplay shells are required.");
}

const campaign = createCampaignManager(GAME_CONFIG);
let screenMode = "menu";
const menu = createMenu(frontEnd, campaign, startLevelFromMenu);
const audioStatus = frontEnd.querySelector("[data-audio-status]");
if (!audioStatus) {
  throw new Error('Required audio status element "[data-audio-status]" was not found.');
}
const audioManager = createAudioManager({
  settings: menu.getSettings(),
  onStatus(message) {
    audioStatus.textContent = message;
  },
});
audioManager.playMusic("menu");
window.addEventListener("fjordbound:settings-change", (event) => {
  audioManager.setSettings(event.detail);
});
window.addEventListener("pointerdown", () => {
  void audioManager.unlock();
}, { once: true });
window.addEventListener("keydown", () => {
  void audioManager.unlock();
}, { once: true, capture: true });
window.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest("button")) {
    audioManager.playSfx("button");
  }
});
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    audioManager.destroy();
  }
});

function createLevelRuntime(level) {
  const gameState = createInitialState(GAME_CONFIG, level);
  createMissionManager(gameState, GAME_CONFIG, level);
  return {
    gameState,
    ionSpawnSettings: resolveIonSpawnSettings(GAME_CONFIG, level),
    energyTube: createEnergyTube(
      GAME_CONFIG,
      level,
      GAME_CONFIG.canvasWidth,
      GAME_CONFIG.canvasHeight,
    ),
    focusingSettings: resolveIonFocusingSettings(GAME_CONFIG, level),
    pressureSettings: resolveCentralPressureSettings(GAME_CONFIG, level),
    pressureFailureSettings: resolvePressureFailureSettings(GAME_CONFIG, level),
    icebergSettings: resolveIcebergSettings(GAME_CONFIG, level),
    routeObstructionSettings: resolveRouteObstructionSettings(GAME_CONFIG, level),
    camera: createCamera(
      GAME_CONFIG.camera,
      level,
      GAME_CONFIG.canvasWidth,
      GAME_CONFIG.canvasHeight,
    ),
    scene: createBackground(GAME_CONFIG, level),
  };
}

let currentLevel = campaign.getCurrentLevelId();
let levelRuntime = createLevelRuntime(currentLevel);
let gameState = levelRuntime.gameState;
let ionSpawnSettings = levelRuntime.ionSpawnSettings;
let energyTube = levelRuntime.energyTube;
let focusingSettings = levelRuntime.focusingSettings;
let pressureSettings = levelRuntime.pressureSettings;
let pressureFailureSettings = levelRuntime.pressureFailureSettings;
let icebergSettings = levelRuntime.icebergSettings;
let routeObstructionSettings = levelRuntime.routeObstructionSettings;
let camera = levelRuntime.camera;
let scene = levelRuntime.scene;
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
const missionHudRoot = document.querySelector("#mission-hud");
let missionHud = createMissionHud(missionHudRoot, gameState.mission);
const campaignHud = createCampaignHud(
  document.querySelector("#campaign-hud"),
  campaign,
  handleCampaignLevelListToggle,
  handleCampaignLevelSelect,
  handleRestartLevel,
);
const failureOverlay = document.querySelector("#failure-overlay");
if (!failureOverlay) {
  throw new Error('Required failure overlay "#failure-overlay" was not found.');
}
const failureEyebrow = failureOverlay.querySelector("[data-failure-eyebrow]");
const failureTitle = failureOverlay.querySelector("[data-failure-title]");
const failureReason = failureOverlay.querySelector("[data-failure-reason]");
const failureMessage = failureOverlay.querySelector("[data-failure-message]");
const failureStats = new Map(
  Array.from(failureOverlay.querySelectorAll("[data-failure-stat]"), (element) => [
    element.dataset.failureStat,
    element,
  ]),
);
if (
  !failureEyebrow
  || !failureTitle
  || !failureReason
  || !failureMessage
  || ["score", "spawned", "focused", "lost", "pressure", "survived"]
    .some((key) => !failureStats.has(key))
) {
  throw new Error("The failure overlay is missing its message elements.");
}
const failureRestartButton = failureOverlay.querySelector("[data-failure-restart]");
const failureLevelsButton = failureOverlay.querySelector("[data-failure-levels]");
const failureMenuButton = failureOverlay.querySelector("[data-failure-menu]");
const gameMenuButton = document.querySelector("[data-open-main-menu]");
const campaignOverlay = document.querySelector("#campaign-overlay");
const campaignOverlayEyebrow = campaignOverlay
  ? campaignOverlay.querySelector("[data-campaign-overlay-eyebrow]")
  : null;
const campaignOverlayTitle = campaignOverlay
  ? campaignOverlay.querySelector("[data-campaign-overlay-title]")
  : null;
const campaignOverlayMessage = campaignOverlay
  ? campaignOverlay.querySelector("[data-campaign-overlay-message]")
  : null;
const levelResultTitle = campaignOverlay
  ? campaignOverlay.querySelector("[data-level-result-title]")
  : null;
const victoryStats = campaignOverlay
  ? new Map(
    Array.from(campaignOverlay.querySelectorAll("[data-victory-stat]"), (element) => [
      element.dataset.victoryStat,
      element,
    ]),
  )
  : new Map();
const campaignContinueButton = campaignOverlay
  ? campaignOverlay.querySelector("[data-campaign-continue]")
  : null;
const campaignViewResultsButton = campaignOverlay
  ? campaignOverlay.querySelector("[data-campaign-view-results]")
  : null;
const campaignReplayButton = campaignOverlay
  ? campaignOverlay.querySelector("[data-campaign-replay]")
  : null;
const campaignMenuButton = campaignOverlay
  ? campaignOverlay.querySelector("[data-campaign-menu]")
  : null;
const campaignResultsOverlay = document.querySelector("#campaign-results-overlay");
const campaignResultsStats = campaignResultsOverlay
  ? new Map(
    Array.from(
      campaignResultsOverlay.querySelectorAll("[data-campaign-stat]"),
      (element) => [element.dataset.campaignStat, element],
    ),
  )
  : new Map();
const replayCampaignButton = campaignResultsOverlay
  ? campaignResultsOverlay.querySelector("[data-replay-campaign]")
  : null;
const campaignResultsMenuButton = campaignResultsOverlay
  ? campaignResultsOverlay.querySelector("[data-campaign-results-menu]")
  : null;
const transitionOverlay = document.querySelector("#level-transition");
const transitionLevel = transitionOverlay
  ? transitionOverlay.querySelector("[data-transition-level]")
  : null;
const pauseOverlay = document.querySelector("#pause-overlay");
const pauseLevel = pauseOverlay
  ? pauseOverlay.querySelector("[data-pause-level]")
  : null;
const pauseResumeButton = pauseOverlay
  ? pauseOverlay.querySelector("[data-pause-resume]")
  : null;
const pauseRestartButton = pauseOverlay
  ? pauseOverlay.querySelector("[data-pause-restart]")
  : null;
const pauseMenuButton = pauseOverlay
  ? pauseOverlay.querySelector("[data-pause-menu]")
  : null;
if (
  !failureRestartButton
  || !failureLevelsButton
  || !failureMenuButton
  || !gameMenuButton
  || !campaignOverlay
  || !campaignOverlayEyebrow
  || !campaignOverlayTitle
  || !campaignOverlayMessage
  || !levelResultTitle
  || [
    "score",
    "remaining",
    "spawned",
    "focused",
    "lost",
    "pressure",
    "obstructions",
    "cleared",
    "completion",
  ]
    .some((key) => !victoryStats.has(key))
  || !campaignContinueButton
  || !campaignViewResultsButton
  || !campaignReplayButton
  || !campaignMenuButton
  || !campaignResultsOverlay
  || ["levels", "score", "focused", "time", "success", "best"]
    .some((key) => !campaignResultsStats.has(key))
  || !replayCampaignButton
  || !campaignResultsMenuButton
  || !transitionOverlay
  || !transitionLevel
  || !pauseOverlay
  || !pauseLevel
  || !pauseResumeButton
  || !pauseRestartButton
  || !pauseMenuButton
) {
  throw new Error("Campaign and transition UI markup is incomplete.");
}
let campaignCompletionHandled = false;
let failureOverlayDismissed = false;
let campaignMenuOwnsPause = false;
let lastGameOverReason = "";
const audioObstructedSegments = new Set();
const levelTransition = {
  active: false,
  phase: "out",
  elapsed: 0,
  targetLevelId: null,
};
let pixelRatio = 0;

function handleKeyDown(event) {
  if (screenMode !== "gameplay") {
    return;
  }

  if (event.code === "Escape" && !event.repeat) {
    event.preventDefault();
    if (!campaignHud.levelList.hidden) {
      setCampaignLevelListOpen(campaignHud, false);
      handleCampaignLevelListToggle(false);
      return;
    }
    if (gameState.gameOver || gameState.gameWon) {
      returnToMainMenu();
      return;
    }
    if (levelTransition.active) {
      return;
    }
    if (gameState.gamePaused) {
      resumeGameplay();
    } else {
      pauseGameplay();
    }
    return;
  }

  if (levelTransition.active) {
    return;
  }
  if (gameState.gameOver || gameState.gameWon) {
    if (event.code.startsWith("Arrow")) {
      event.preventDefault();
    }
    return;
  }

  if (gameState.gamePaused) {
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
    if (spawnIon(gameState, ionSpawnSettings)) {
      audioManager.playSfx("ionSpawn");
    }
    return;
  }

  if (event.code === "KeyB") {
    if (spawnIceberg(gameState, icebergSettings)) {
      audioManager.playSfx("icebergSpawn");
    }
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
    const pole = gameState.player.poles.find(({ id }) => id === activationPole);
    if (pole && !pole.active) {
      audioManager.playSfx("poleActivation");
    }
    activatePole(gameState.player.poles, activationPole);
    updateFieldHud(fieldHud, gameState.player.poles);
    return;
  }

  if (event.code === "Digit0" || event.code === "Numpad0") {
    if (gameState.player.poles.some(({ active }) => active)) {
      audioManager.playSfx("fieldDeactivate");
    }
    deactivateAllPoles(gameState.player.poles);
    updateFieldHud(fieldHud, gameState.player.poles);
    return;
  }

  const polarityPole = POLARITY_KEYS.get(event.code);
  if (polarityPole) {
    togglePolePolarity(gameState.player.poles, polarityPole);
    audioManager.playSfx("polarityChange");
    updateFieldHud(fieldHud, gameState.player.poles);
  }
}

function updateIonAudioTransitions() {
  for (const ion of gameState.ions) {
    if (ion.audioFocusState === ion.focusState) {
      continue;
    }
    if (ion.focusState === "ENTERING") {
      audioManager.playSfx("ionEnterTube");
    } else if (ion.focusState === "FOCUSED") {
      audioManager.playSfx("ionFocused");
    } else if (ion.focusState === "LOST") {
      audioManager.playSfx("ionLost");
    }
    ion.audioFocusState = ion.focusState;
  }
}

function updateIcebergAudioContacts() {
  for (const iceberg of gameState.icebergs) {
    const isColliding = iceberg.contacts.rig || iceberg.contacts.ionCount > 0;
    if (isColliding && !iceberg.audioWasColliding) {
      audioManager.playSfx("icebergCollision");
    }
    iceberg.audioWasColliding = isColliding;
  }
}

function updateObstructionAudio() {
  for (const segment of energyTube.routeSegments) {
    const segmentId = segment.index;
    if (segment.obstructed) {
      if (!audioObstructedSegments.has(segmentId)) {
        audioManager.playSfx("tubeObstruction", {
          cooldownKey: `obstruction-${segmentId}`,
        });
      }
      audioObstructedSegments.add(segmentId);
    } else {
      audioObstructedSegments.delete(segmentId);
    }
  }
}

function handleKeyUp(event) {
  pressedKeys.delete(event.code);
}

function clearPressedKeys() {
  pressedKeys.clear();
}

function updateInitialHud() {
  updateRouteStatus(gameState, energyTube);
  updateFieldHud(fieldHud, gameState.player.poles);
  updateFocusingHud(focusingHud, gameState.ions, gameState.player.poles);
  updateRouteHud(routeHud, gameState.routeStatus);
  updatePressureHud(pressureHud, gameState, pressureFailureSettings);
  updateMissionHud(missionHud, gameState);
  updateCampaignHud(campaignHud, campaign);
}

function loadCampaignLevel(levelId) {
  if (!campaign.selectLevel(levelId)) {
    return false;
  }
  currentLevel = levelId;
  levelRuntime = createLevelRuntime(levelId);
  gameState = levelRuntime.gameState;
  ionSpawnSettings = levelRuntime.ionSpawnSettings;
  energyTube = levelRuntime.energyTube;
  focusingSettings = levelRuntime.focusingSettings;
  pressureSettings = levelRuntime.pressureSettings;
  pressureFailureSettings = levelRuntime.pressureFailureSettings;
  icebergSettings = levelRuntime.icebergSettings;
  routeObstructionSettings = levelRuntime.routeObstructionSettings;
  camera = levelRuntime.camera;
  scene = levelRuntime.scene;
  audioManager.resetLevelSignals();
  audioManager.playMusic("gameplay");
  audioObstructedSegments.clear();
  lastGameOverReason = "";
  missionHud = createMissionHud(missionHudRoot, gameState.mission);
  campaignCompletionHandled = false;
  failureOverlayDismissed = false;
  failureOverlay.dataset.visible = "false";
  failureOverlay.setAttribute("aria-hidden", "true");
  campaignOverlay.dataset.visible = "false";
  campaignOverlay.setAttribute("aria-hidden", "true");
  campaignResultsOverlay.dataset.visible = "false";
  campaignResultsOverlay.setAttribute("aria-hidden", "true");
  hidePauseOverlay();
  clearPressedKeys();
  updateInitialHud();
  campaignHud.toggle.focus();
  return true;
}

function startLevelFromMenu(levelId) {
  if (
    screenMode === "starting"
    || screenMode === "gameplay"
    || !campaign.isLevelUnlocked(levelId)
  ) {
    return false;
  }

  screenMode = "starting";
  frontEnd.hidden = true;
  gameShell.hidden = false;
  document.body.dataset.appScreen = "gameplay";
  if (!loadCampaignLevel(levelId)) {
    gameShell.hidden = true;
    frontEnd.hidden = false;
    document.body.dataset.appScreen = "menu";
    screenMode = "menu";
    return false;
  }
  screenMode = "gameplay";
  return true;
}

function returnToMainMenu() {
  if (screenMode !== "gameplay" || levelTransition.active) {
    return false;
  }

  clearPressedKeys();
  hidePauseOverlay();
  hideCampaignOverlay();
  hideCampaignResults();
  failureOverlayDismissed = true;
  if (!campaignHud.levelList.hidden) {
    setCampaignLevelListOpen(campaignHud, false);
    campaignMenuOwnsPause = false;
  }
  if (!gameState.gameOver && !gameState.gameWon && !gameState.gamePaused) {
    pauseGameTimer(gameState);
  }
  screenMode = "menu";
  gameShell.hidden = true;
  frontEnd.hidden = false;
  document.body.dataset.appScreen = "menu";
  menu.showHome();
  audioManager.playMusic("menu");
  return true;
}

function handleCampaignLevelListToggle(isOpen) {
  if (isOpen) {
    campaignMenuOwnsPause = !gameState.gamePaused
      && !gameState.gameOver
      && !gameState.gameWon;
    if (campaignMenuOwnsPause) {
      pauseGameTimer(gameState);
      audioManager.pauseMusic();
      clearPressedKeys();
    }
    return;
  }

  if (campaignMenuOwnsPause && gameState.gamePaused) {
    resumeGameTimer(gameState);
    audioManager.resumeMusic();
  }
  campaignMenuOwnsPause = false;
}

function closeCampaignLevelList(resumeGameplay) {
  if (campaignHud.levelList.hidden) {
    return;
  }
  setCampaignLevelListOpen(campaignHud, false);
  if (resumeGameplay) {
    handleCampaignLevelListToggle(false);
  } else {
    campaignMenuOwnsPause = false;
  }
}

function handleCampaignLevelSelect(levelId) {
  if (campaign.isLevelUnlocked(levelId)) {
    beginLevelTransition(levelId);
  }
}

function handleRestartLevel() {
  beginLevelTransition(currentLevel);
}

function hideCampaignOverlay() {
  campaignOverlay.dataset.visible = "false";
  campaignOverlay.setAttribute("aria-hidden", "true");
}

function hideCampaignResults() {
  campaignResultsOverlay.dataset.visible = "false";
  campaignResultsOverlay.setAttribute("aria-hidden", "true");
}

function showPauseOverlay() {
  const activeLevel = campaign.getLevel(currentLevel);
  pauseLevel.textContent = `LEVEL ${activeLevel.levelNumber} · ${activeLevel.name.toUpperCase()}`;
  pauseOverlay.dataset.visible = "true";
  pauseOverlay.setAttribute("aria-hidden", "false");
  pauseResumeButton.focus();
}

function hidePauseOverlay() {
  pauseOverlay.dataset.visible = "false";
  pauseOverlay.setAttribute("aria-hidden", "true");
}

function pauseGameplay() {
  if (!pauseGameTimer(gameState)) {
    return;
  }
  audioManager.pauseMusic();
  clearPressedKeys();
  showPauseOverlay();
}

function resumeGameplay() {
  if (!resumeGameTimer(gameState)) {
    return;
  }
  hidePauseOverlay();
  audioManager.resumeMusic();
}

function formatDuration(seconds) {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function formatScore(score) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(score);
}

function fillResultStats(stats, entries) {
  for (const [key, value] of Object.entries(entries)) {
    const element = stats.get(key);
    if (element) {
      element.textContent = value;
    }
  }
}

function getLevelResults() {
  return calculateLevelResults(gameState, campaign.getLevel(currentLevel));
}

function showCampaignCompletion(campaignCompletion, levelResult) {
  hideCampaignResults();
  levelResultTitle.textContent = `LEVEL ${levelResult.levelNumber} · ${levelResult.levelName.toUpperCase()}`;
  fillResultStats(victoryStats, {
    score: formatScore(levelResult.score),
    remaining: formatDuration(levelResult.timeRemaining),
    spawned: String(levelResult.totalIonsSpawned),
    focused: String(levelResult.totalIonsFocused),
    lost: String(levelResult.totalIonsLost),
    pressure: `${levelResult.maximumPressureReached.toFixed(1)} / ${gameState.maxPressure}`,
    obstructions: String(levelResult.icebergObstructionsEncountered),
    cleared: String(levelResult.clearedObstructions),
    completion: `${Math.round(levelResult.missionCompletionPercent)}%`,
  });
  campaignOverlayEyebrow.textContent = "LEVEL VICTORY";
  campaignOverlayTitle.textContent = "MISSION COMPLETED";
  campaignReplayButton.textContent = campaignCompletion.campaignCompleted
    ? "REPLAY FINAL LEVEL"
    : "REPLAY LEVEL";
  campaignContinueButton.hidden = campaignCompletion.campaignCompleted;
  campaignViewResultsButton.hidden = !campaignCompletion.campaignCompleted;

  if (campaignCompletion.campaignCompleted) {
    campaignOverlayMessage.textContent = "The Last Ice is secure. The five-level campaign is complete.";
  } else {
    const nextLevel = campaign.getLevel(campaignCompletion.nextLevelId);
    campaignOverlayMessage.textContent = `${nextLevel.name} is now unlocked.`;
    campaignContinueButton.textContent = `CONTINUE TO ${nextLevel.name.toUpperCase()}`;
  }

  campaignOverlay.dataset.visible = "true";
  campaignOverlay.setAttribute("aria-hidden", "false");
  const firstAction = campaignCompletion.campaignCompleted
    ? campaignViewResultsButton
    : campaignContinueButton;
  firstAction.focus();
}

function showCampaignResults() {
  const result = campaign.getCampaignResults();
  if (!result || !campaign.getProgress().campaignCompleted) {
    return false;
  }
  hideCampaignOverlay();
  fillResultStats(campaignResultsStats, {
    levels: `${result.levelsCompleted} / ${campaign.getLevels().length}`,
    score: formatScore(result.totalCampaignScore),
    focused: String(result.totalIonsFocused),
    time: formatDuration(result.totalTimePlayed),
    success: `${result.overallSuccessPercent.toFixed(1)}%`,
    best: `${result.bestPerformingLevel.levelName} · ${formatScore(result.bestPerformingLevel.score)}`,
  });
  campaignResultsOverlay.dataset.visible = "true";
  campaignResultsOverlay.setAttribute("aria-hidden", "false");
  replayCampaignButton.focus();
  return true;
}

function beginLevelTransition(levelId) {
  if (levelTransition.active || !campaign.isLevelUnlocked(levelId)) {
    return false;
  }
  closeCampaignLevelList(false);
  clearPressedKeys();
  hidePauseOverlay();
  hideCampaignOverlay();
  hideCampaignResults();
  failureOverlayDismissed = true;
  if (!gameState.gameOver && !gameState.gameWon && !gameState.gamePaused) {
    pauseGameTimer(gameState);
  }
  audioManager.pauseMusic();

  levelTransition.targetLevelId = levelId;
  levelTransition.phase = "out";
  levelTransition.elapsed = 0;
  levelTransition.active = true;
  transitionLevel.textContent = campaign.getLevel(levelId).name.toUpperCase();
  transitionOverlay.style.opacity = "0";
  transitionOverlay.dataset.visible = "true";
  transitionOverlay.setAttribute("aria-hidden", "false");
  return true;
}

function updateLevelTransition(deltaTime) {
  if (!Number.isFinite(deltaTime) || deltaTime < 0) {
    return;
  }
  levelTransition.elapsed += deltaTime;
  const progress = Math.min(
    1,
    levelTransition.elapsed / GAME_CONFIG.campaign.transitionDuration,
  );
  if (levelTransition.phase === "out") {
    transitionOverlay.style.opacity = String(progress);
    if (progress >= 1) {
      loadCampaignLevel(levelTransition.targetLevelId);
      levelTransition.phase = "in";
      levelTransition.elapsed = 0;
    }
    return;
  }

  transitionOverlay.style.opacity = String(1 - progress);
  if (progress >= 1) {
    levelTransition.active = false;
    levelTransition.targetLevelId = null;
    transitionOverlay.dataset.visible = "false";
    transitionOverlay.setAttribute("aria-hidden", "true");
    transitionOverlay.style.opacity = "";
  }
}

function openCampaignLevelList() {
  hideCampaignOverlay();
  hideCampaignResults();
  if (campaignHud.levelList.hidden) {
    setCampaignLevelListOpen(campaignHud, true);
    handleCampaignLevelListToggle(true);
  }
  campaignHud.toggle.focus();
}

function updateFailureOverlay() {
  if (!gameState.gameOver) {
    return;
  }
  const failureMessages = FAILURE_MESSAGES[gameState.gameOverReason]
    || FAILURE_MESSAGES.PRESSURE;
  const result = getLevelResults();
  if (failureEyebrow.textContent !== failureMessages.eyebrow) {
    failureEyebrow.textContent = failureMessages.eyebrow;
  }
  if (failureTitle.textContent !== "MISSION FAILED") {
    failureTitle.textContent = "MISSION FAILED";
  }
  if (failureReason.textContent !== failureMessages.reason) {
    failureReason.textContent = failureMessages.reason;
  }
  if (failureMessage.textContent !== failureMessages.message) {
    failureMessage.textContent = failureMessages.message;
  }
  fillResultStats(failureStats, {
    score: formatScore(result.score),
    spawned: String(result.totalIonsSpawned),
    focused: String(result.totalIonsFocused),
    lost: String(result.totalIonsLost),
    pressure: `${result.maximumPressureReached.toFixed(1)} / ${gameState.maxPressure}`,
    survived: formatDuration(result.timeTaken),
  });
  const visible = gameState.gameOver
    && !failureOverlayDismissed
    && gameState.failureSequenceElapsed >= pressureFailureSettings.failureMessageDelay;
  const visibleValue = String(visible);
  if (failureOverlay.dataset.visible !== visibleValue) {
    failureOverlay.dataset.visible = visibleValue;
    failureOverlay.setAttribute("aria-hidden", String(!visible));
  }
}

failureRestartButton.addEventListener("click", handleRestartLevel);
failureLevelsButton.addEventListener("click", () => {
  failureOverlayDismissed = true;
  openCampaignLevelList();
});
failureMenuButton.addEventListener("click", returnToMainMenu);
gameMenuButton.addEventListener("click", returnToMainMenu);
campaignContinueButton.addEventListener("click", () => {
  const nextLevelId = campaign.getContinueLevelId();
  if (nextLevelId) {
    beginLevelTransition(nextLevelId);
  }
});
campaignReplayButton.addEventListener("click", handleRestartLevel);
campaignViewResultsButton.addEventListener("click", showCampaignResults);
campaignMenuButton.addEventListener("click", returnToMainMenu);
replayCampaignButton.addEventListener("click", () => {
  const firstLevelId = campaign.resetCampaign();
  beginLevelTransition(firstLevelId);
});
campaignResultsMenuButton.addEventListener("click", returnToMainMenu);
pauseResumeButton.addEventListener("click", resumeGameplay);
pauseRestartButton.addEventListener("click", handleRestartLevel);
pauseMenuButton.addEventListener("click", returnToMainMenu);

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
  const visualSettings = menu.getSettings();

  const elapsedTime = previousTimestamp === null
    ? 0
    : Math.max((timestamp - previousTimestamp) / 1000, 0);
  const deltaTime = Math.min(elapsedTime, GAME_CONFIG.maxDeltaTime);
  previousTimestamp = timestamp;

  if (screenMode === "gameplay") {
    if (levelTransition.active) {
      updateLevelTransition(deltaTime);
    } else if (gameState.gameOver) {
      update(gameState, deltaTime, GAME_CONFIG);
      updatePressureFailure(gameState, deltaTime, pressureFailureSettings);
    } else if (gameState.gameWon) {
      update(gameState, deltaTime, GAME_CONFIG);
    } else if (!gameState.gameWon && !gameState.gamePaused) {
      startGameTimer(gameState);
      const timerUpdate = updateGameTimer(gameState, elapsedTime);
      audioManager.handleTimerWarnings(timerUpdate.warnings);
      if (timerUpdate.expired) {
        clearPressedKeys();
        updateMissionProgress(gameState, energyTube);
        if (gameState.gameOver) {
          clearPressedKeys();
        }
      } else {
        update(gameState, deltaTime, GAME_CONFIG);
        if (updateIcebergs(gameState, deltaTime, icebergSettings)) {
          audioManager.playSfx("icebergSpawn");
        }
        detectRouteObstruction(gameState.icebergs, energyTube);
        updatePlayer(gameState.player, pressedKeys, deltaTime, GAME_CONFIG);
        if (Math.hypot(
          gameState.player.velocity.x,
          gameState.player.velocity.y,
        ) > 8) {
          audioManager.playSfx("rigMovement");
        }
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
        updateIonAudioTransitions();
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
        updateIcebergAudioContacts();
        updateIcebergImpactParticles(
          gameState,
          deltaTime,
          routeObstructionSettings,
          undefined,
          visualSettings.particleEffects,
        );
        updateRouteStatus(gameState, energyTube);
        updateObstructionAudio();
        updateIonTubeDetection(gameState.ions, energyTube);
        updateCentralPressure(
          gameState,
          energyTube,
          deltaTime,
          pressureSettings,
          ionSpawnSettings.maximumMagneticForce,
        );
        audioManager.updatePressure(
          gameState.pressure / gameState.maxPressure * 100,
        );
        updateFieldHud(fieldHud, gameState.player.poles);
        updateFocusingHud(focusingHud, gameState.ions, gameState.player.poles);
        updateRouteHud(routeHud, gameState.routeStatus);
        updateCamera(camera, deltaTime);

        if (updatePressureFailure(gameState, deltaTime, pressureFailureSettings)) {
          clearPressedKeys();
        }
        updateMissionProgress(gameState, energyTube);
        if (gameState.gameOver) {
          clearPressedKeys();
        }
        // Record tube exits before visual cleanup removes completed ions.
        updateIonVisuals(gameState.ions, deltaTime, ionSpawnSettings);
        if (!gameState.gameOver && !gameState.gameWon) {
          if (updateIonSpawning(gameState, deltaTime, ionSpawnSettings)) {
            audioManager.playSfx("ionSpawn");
          }
        }
      }
    }

    if (gameState.gameOver && lastGameOverReason !== gameState.gameOverReason) {
      lastGameOverReason = gameState.gameOverReason;
      audioManager.playSfx("gameOver");
      audioManager.playMusic("gameOver");
    }

    if (gameState.gameWon && !campaignCompletionHandled) {
      audioManager.playSfx("levelComplete");
      audioManager.playMusic("victory");
      const levelResult = getLevelResults();
      const result = campaign.completeCurrentLevel(currentLevel, levelResult);
      campaignCompletionHandled = true;
      showCampaignCompletion(result, levelResult);
    }

    updatePressureHud(pressureHud, gameState, pressureFailureSettings);
    updateFailureOverlay();
    updateMissionHud(missionHud, gameState);
    updateCampaignHud(campaignHud, campaign);
    render(
      context,
      gameState,
      GAME_CONFIG,
      scene,
      camera,
      ionSpawnSettings,
      energyTube,
      pressureFailureSettings,
      visualSettings,
    );
  }
  window.requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
window.addEventListener("blur", clearPressedKeys);
updateInitialHud();
window.requestAnimationFrame(gameLoop);
