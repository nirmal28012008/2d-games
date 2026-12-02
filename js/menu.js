import { createSettingsStore } from "./settings.js";

function requiredElement(root, selector) {
  const element = root.querySelector(selector);
  if (!element) {
    throw new Error(`Fjordbound menu is missing "${selector}".`);
  }
  return element;
}

function createLevelCard(level, onStartLevel) {
  const card = document.createElement("article");
  card.className = "level-card";
  card.dataset.levelStatus = level.completed
    ? "completed"
    : level.unlocked
      ? "unlocked"
      : "locked";

  const heading = document.createElement("div");
  heading.className = "level-card__heading";
  const number = document.createElement("span");
  number.className = "level-card__number";
  number.textContent = String(level.levelNumber).padStart(2, "0");
  const status = document.createElement("span");
  status.className = "level-card__status";
  status.textContent = level.completed
    ? "COMPLETED"
    : level.unlocked
      ? "UNLOCKED"
      : "LOCKED";
  const lock = document.createElement("span");
  lock.className = "level-card__lock";
  lock.setAttribute("aria-hidden", "true");
  lock.hidden = level.unlocked;
  heading.append(number, status, lock);

  const title = document.createElement("h3");
  title.textContent = level.name;
  const difficulty = document.createElement("p");
  difficulty.className = "level-card__difficulty";
  difficulty.textContent = level.difficulty;
  const description = document.createElement("p");
  description.className = "level-card__description";
  description.textContent = level.description;
  const button = document.createElement("button");
  button.className = "menu-button menu-button--level";
  button.type = "button";
  button.dataset.levelPlay = "";
  button.disabled = !level.unlocked;
  button.textContent = level.completed ? "REPLAY LEVEL" : "PLAY LEVEL";
  button.setAttribute(
    "aria-label",
    `${button.textContent}: ${level.name}${level.unlocked ? "" : " (locked)"}`,
  );
  button.addEventListener("click", () => onStartLevel(level.id));
  card.append(heading, title, difficulty, description, button);
  return card;
}

function emitSettingsChange(settings) {
  window.dispatchEvent(new CustomEvent("fjordbound:settings-change", {
    detail: settings,
  }));
}

export function createMenu(root, campaign, onStartLevel) {
  if (!root || !campaign || typeof onStartLevel !== "function") {
    throw new TypeError("Fjordbound menu requires a root, campaign, and start callback.");
  }

  const screens = Array.from(root.querySelectorAll("[data-menu-screen]"));
  const screenByName = new Map(
    screens.map((screen) => [screen.dataset.menuScreen, screen]),
  );
  const settingsStore = createSettingsStore();
  const levelGrid = requiredElement(root, "[data-level-grid]");
  const continueButton = requiredElement(root, "[data-continue-level]");
  const continueTitle = requiredElement(root, "[data-continue-title]");
  const continueMessage = requiredElement(root, "[data-continue-message]");
  const fullscreenToggle = requiredElement(root, "[data-setting-fullscreen]");
  const settingsStatus = requiredElement(root, "[data-settings-status]");
  const volumeInputs = new Map([
    ["masterVolume", requiredElement(root, "[data-setting-master-volume]")],
    ["musicVolume", requiredElement(root, "[data-setting-music-volume]")],
    ["soundEffectsVolume", requiredElement(root, "[data-setting-sfx-volume]")],
  ]);
  const booleanInputs = new Map([
    ["muted", requiredElement(root, "[data-setting-muted]")],
    ["particleEffects", requiredElement(root, "[data-setting-particles]")],
    ["screenShake", requiredElement(root, "[data-setting-screen-shake]")],
  ]);
  const volumeOutputs = new Map([
    ["masterVolume", requiredElement(root, "[data-value-master-volume]")],
    ["musicVolume", requiredElement(root, "[data-value-music-volume]")],
    ["soundEffectsVolume", requiredElement(root, "[data-value-sfx-volume]")],
  ]);
  let currentScreen = "home";
  let startingLevel = false;
  let feedbackMessage = "";

  function showSettingsStatus() {
    settingsStatus.textContent = settingsStore.getStatusMessage()
      || feedbackMessage;
  }

  function updateSetting(key, value) {
    const settings = settingsStore.update(key, value);
    feedbackMessage = "";
    emitSettingsChange(settings);
    showSettingsStatus();
  }

  function renderLevelSelection() {
    levelGrid.replaceChildren(
      ...campaign.getLevels().map((level) => createLevelCard(level, startLevel)),
    );
  }

  function showScreen(name, focusHeading = true) {
    const nextScreen = screenByName.get(name);
    if (!nextScreen) {
      throw new RangeError(`Unknown Fjordbound menu screen "${name}".`);
    }

    currentScreen = name;
    root.dataset.currentScreen = name;
    for (const screen of screens) {
      screen.hidden = screen !== nextScreen;
    }
    if (name === "levels") {
      renderLevelSelection();
    }
    if (focusHeading) {
      const heading = nextScreen.querySelector("h2");
      if (heading) {
        heading.focus();
      }
    }
  }

  function startLevel(levelId) {
    if (startingLevel || !campaign.isLevelUnlocked(levelId)) {
      return false;
    }
    startingLevel = true;
    if (!onStartLevel(levelId)) {
      startingLevel = false;
      return false;
    }
    return true;
  }

  function openContinueScreen() {
    const progress = campaign.getProgress();
    const levelId = campaign.getContinueLevelId()
      || progress.highestUnlockedLevelId;
    if (!levelId) {
      showScreen("levels");
      return;
    }
    const level = campaign.getLevel(levelId);
    const completed = progress.campaignCompleted;
    continueTitle.textContent = completed
      ? "THE FJORD STILL CALLS"
      : "YOUR EXPEDITION CONTINUES";
    continueMessage.textContent = completed
      ? "Your campaign is complete. Revisit the final passage or choose any unlocked level."
      : `Continue from Level ${level.levelNumber}: ${level.name}. Your unlocked levels are preserved.`;
    continueButton.textContent = completed
      ? `REPLAY ${level.name.toUpperCase()}`
      : `CONTINUE TO ${level.name.toUpperCase()}`;
    continueButton.dataset.levelId = level.id;
    showScreen("continue");
  }

  function showHome() {
    startingLevel = false;
    showScreen("home", false);
  }

  function handleFullscreenChange() {
    const isFullscreen = Boolean(document.fullscreenElement);
    fullscreenToggle.checked = isFullscreen;
    if (isFullscreen !== settingsStore.getSettings().fullscreen) {
      updateSetting("fullscreen", isFullscreen);
    }
  }

  function connectSettings() {
    const settings = settingsStore.getSettings();
    for (const [key, input] of volumeInputs) {
      input.value = String(settings[key]);
      volumeOutputs.get(key).textContent = `${settings[key]}%`;
      input.addEventListener("input", () => {
        volumeOutputs.get(key).textContent = `${input.value}%`;
      });
      input.addEventListener("change", () => {
        updateSetting(key, Number(input.value));
      });
    }

    for (const [key, input] of booleanInputs) {
      input.checked = settings[key];
      input.addEventListener("change", () => {
        updateSetting(key, input.checked);
      });
    }

    fullscreenToggle.checked = Boolean(document.fullscreenElement);
    fullscreenToggle.addEventListener("change", async () => {
      const enabled = fullscreenToggle.checked;
      try {
        if (enabled && !document.fullscreenElement) {
          if (!document.documentElement.requestFullscreen) {
            throw new Error("Fullscreen is not supported by this browser.");
          }
          await document.documentElement.requestFullscreen();
        } else if (!enabled && document.fullscreenElement) {
          await document.exitFullscreen();
        }
        updateSetting("fullscreen", enabled);
      } catch (error) {
        fullscreenToggle.checked = Boolean(document.fullscreenElement);
        updateSetting("fullscreen", fullscreenToggle.checked);
        feedbackMessage = `Fullscreen could not be changed: ${error.message}`;
        showSettingsStatus();
      }
    });
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    showSettingsStatus();
  }

  root.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }
    const target = event.target.closest("[data-menu-target]");
    if (target && root.contains(target)) {
      showScreen(target.dataset.menuTarget);
      return;
    }

    if (event.target.closest("[data-main-play]")) {
      if (campaign.getProgress().completedCount === 0) {
        startLevel(campaign.getCurrentLevelId());
      } else {
        openContinueScreen();
      }
      return;
    }

    if (event.target.closest("[data-menu-back]")) {
      showHome();
      return;
    }

    if (event.target.closest("[data-continue-level]")) {
      startLevel(continueButton.dataset.levelId);
      return;
    }

    if (event.target.closest("[data-replay-last]")) {
      startLevel(campaign.getProgress().highestUnlockedLevelId);
      return;
    }

    if (event.target.closest("[data-continue-level-select]")) {
      showScreen("levels");
    }
  });

  root.addEventListener("keydown", (event) => {
    if (event.code === "Escape" && currentScreen !== "home") {
      event.preventDefault();
      showHome();
    }
  });

  connectSettings();
  showHome();

  return {
    getSettings() {
      return settingsStore.getSettings();
    },
    showHome,
  };
}
