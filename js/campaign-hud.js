function requiredElement(root, selector) {
  const element = root.querySelector(selector);
  if (!element) {
    throw new Error(`Campaign HUD is missing "${selector}".`);
  }
  return element;
}

function setText(element, value) {
  const text = String(value);
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

export function createCampaignHud(
  root,
  campaign,
  onToggle,
  onSelectLevel,
  onRestart,
) {
  if (!root || !campaign) {
    throw new Error("Campaign HUD requires a root element and campaign manager.");
  }

  const levelList = requiredElement(root, "[data-campaign-level-list]");
  const entries = campaign.getLevels().map((level) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.className = "campaign-level-button";
    button.type = "button";
    button.dataset.levelId = level.id;

    const number = document.createElement("span");
    number.className = "campaign-level-button__number";
    number.textContent = String(level.levelNumber).padStart(2, "0");
    const name = document.createElement("span");
    name.className = "campaign-level-button__name";
    name.textContent = level.name;
    const status = document.createElement("span");
    status.className = "campaign-level-button__status";
    button.append(number, name, status);
    button.addEventListener("click", () => onSelectLevel(level.id));
    item.append(button);
    levelList.append(item);
    return { id: level.id, button, status };
  });

  const hud = {
    root,
    level: requiredElement(root, "[data-campaign-level]"),
    progress: requiredElement(root, "[data-campaign-progress]"),
    progressBar: requiredElement(root, "[data-campaign-progress-bar]"),
    progressFill: requiredElement(root, "[data-campaign-progress-fill]"),
    levelList,
    toggle: requiredElement(root, "[data-campaign-toggle]"),
    restart: requiredElement(root, "[data-campaign-restart]"),
    entries,
  };
  hud.toggle.addEventListener("click", () => {
    const isOpen = hud.levelList.hidden;
    setCampaignLevelListOpen(hud, isOpen);
    onToggle(isOpen);
  });
  hud.restart.addEventListener("click", onRestart);

  updateCampaignHud(hud, campaign);
  return hud;
}

export function setCampaignLevelListOpen(hud, isOpen) {
  hud.levelList.hidden = !isOpen;
  hud.toggle.setAttribute("aria-expanded", String(isOpen));
  hud.toggle.textContent = isOpen ? "CLOSE LEVELS" : "CAMPAIGN";
}

export function updateCampaignHud(hud, campaign) {
  const progress = campaign.getProgress();
  const levels = campaign.getLevels();
  setText(
    hud.level,
    `LEVEL ${progress.currentLevelNumber} / ${progress.levelCount}`,
  );
  setText(
    hud.progress,
    `${progress.completedCount} / ${progress.levelCount} COMPLETE`,
  );
  hud.progressBar.setAttribute("aria-valuemax", String(progress.levelCount));
  hud.progressBar.setAttribute(
    "aria-valuenow",
    String(progress.completedCount),
  );
  const fillWidth = `${progress.completedCount / progress.levelCount * 100}%`;
  if (hud.progressFill.style.width !== fillWidth) {
    hud.progressFill.style.width = fillWidth;
  }

  for (let index = 0; index < hud.entries.length; index += 1) {
    const entry = hud.entries[index];
    const level = levels[index];
    entry.button.disabled = !level.unlocked;
    entry.button.classList.toggle("is-current", level.current);
    entry.button.classList.toggle("is-complete", level.completed);
    entry.button.setAttribute(
      "aria-current",
      level.current ? "step" : "false",
    );
    setText(
      entry.status,
      level.completed ? "DONE" : level.unlocked ? "OPEN" : "LOCKED",
    );
    entry.button.setAttribute(
      "aria-label",
      `Level ${level.levelNumber}, ${level.name}, ${level.difficulty}, ${
        level.completed ? "completed" : level.unlocked ? "unlocked" : "locked"
      }`,
    );
  }
}
