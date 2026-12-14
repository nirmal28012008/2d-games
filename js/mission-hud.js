function requiredElement(root, selector) {
  const element = root.querySelector(selector);
  if (!element) {
    throw new Error(`Mission HUD is missing "${selector}".`);
  }
  return element;
}

function formatTime(seconds) {
  const totalSeconds = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function setText(element, value) {
  const text = String(value);
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

function createObjectiveElement(objective) {
  const item = document.createElement("li");
  item.className = "mission-hud__objective";
  item.dataset.objectiveId = objective.id;

  const heading = document.createElement("div");
  heading.className = "mission-hud__objective-heading";
  const title = document.createElement("strong");
  title.className = "mission-hud__objective-title";
  title.textContent = objective.title;
  const state = document.createElement("span");
  state.className = "mission-hud__objective-state";
  state.setAttribute("aria-label", "Objective status");
  heading.append(title, state);

  const description = document.createElement("p");
  description.className = "mission-hud__objective-description";
  description.textContent = objective.description;

  const progressRow = document.createElement("div");
  progressRow.className = "mission-hud__progress-row";
  const track = document.createElement("span");
  track.className = "mission-hud__progress-track";
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-label", objective.title);
  track.setAttribute("aria-valuemin", "0");
  const fill = document.createElement("span");
  fill.className = "mission-hud__progress-fill";
  track.append(fill);
  const value = document.createElement("span");
  value.className = "mission-hud__progress-value";
  progressRow.append(track, value);

  item.append(heading, description, progressRow);
  if (objective.bonusReward) {
    const reward = document.createElement("span");
    reward.className = "mission-hud__reward";
    reward.textContent = `BONUS +${objective.bonusReward}`;
    item.append(reward);
  }

  return { item, state, track, fill, value };
}

export function createMissionHud(root, mission) {
  if (!root) {
    throw new Error('Required mission HUD "#mission-hud" was not found.');
  }
  if (!mission) {
    throw new Error("Mission HUD requires an initialized mission.");
  }

  const objectiveList = requiredElement(root, "[data-mission-objectives]");
  objectiveList.replaceChildren();
  const objectiveElements = mission.objectives.map((objective) => {
    const elements = createObjectiveElement(objective);
    objectiveList.append(elements.item);
    return elements;
  });
  return {
    root,
    level: requiredElement(root, "[data-mission-level]"),
    difficulty: requiredElement(root, "[data-mission-difficulty]"),
    timer: requiredElement(root, "[data-mission-timer]"),
    warning: requiredElement(root, "[data-mission-warning]"),
    status: requiredElement(root, "[data-mission-status]"),
    objectiveElements,
  };
}

export function updateMissionHud(hud, state) {
  const mission = state.mission;
  if (!mission) {
    throw new Error("Mission HUD cannot update before mission initialization.");
  }

  setText(hud.level, mission.name.toUpperCase());
  setText(hud.difficulty, mission.difficulty.toUpperCase());
  setText(hud.timer, formatTime(state.timeRemaining));
  setText(hud.status, mission.status);
  const warningText = mission.timeWarningLevel === "FINAL"
    ? "FINAL COUNTDOWN"
    : mission.timeWarningLevel === "URGENT"
      ? "URGENT – COMPLETE OBJECTIVES"
      : mission.timeWarningLevel === "LOW"
        ? "TIME RUNNING LOW"
        : "";
  setText(hud.warning, warningText);
  hud.root.dataset.missionState = mission.status.toLowerCase().replaceAll(" ", "-");
  hud.root.dataset.timeWarning = mission.timeWarningLevel.toLowerCase();

  for (let index = 0; index < mission.objectives.length; index += 1) {
    const objective = mission.objectives[index];
    const elements = hud.objectiveElements[index];
    const progress = Math.max(0, objective.currentProgress);
    let valueText;
    let progressPercent;

    switch (objective.type) {
      case "count":
        valueText = `${Math.min(progress, objective.target)} / ${objective.target}`;
        progressPercent = Math.min(1, progress / objective.target) * 100;
        break;
      case "deadline":
        valueText = `${formatTime(state.timeRemaining)} left`;
        progressPercent = Math.max(
          0,
          Math.min(1, state.timeRemaining / mission.duration),
        ) * 100;
        break;
      case "pressure-limit":
        valueText = `Peak ${progress.toFixed(0)}% / < ${objective.target}%`;
        progressPercent = Math.min(1, progress / objective.target) * 100;
        break;
      case "route-usable":
        valueText = state.routeStatus.openSegments > 0
          ? `${state.routeStatus.openSegments} OPEN`
          : "BLOCKED";
        progressPercent = state.routeStatus.openSegments > 0 ? 100 : 0;
        break;
      default:
        throw new RangeError(`Unknown mission objective type "${objective.type}".`);
    }

    const completionText = objective.failed
      ? "FAILED"
      : objective.completed
        ? "COMPLETE"
        : "IN PROGRESS";
    setText(elements.state, completionText);
    setText(elements.value, valueText);
    elements.item.classList.toggle("is-complete", objective.completed);
    elements.item.classList.toggle("is-failed", Boolean(objective.failed));
    elements.track.setAttribute("aria-valuemax", String(objective.target));
    elements.track.setAttribute(
      "aria-valuenow",
      String(Math.min(progress, objective.target)),
    );
    elements.track.setAttribute("aria-valuetext", valueText);
    const fillWidth = `${progressPercent}%`;
    if (elements.fill.style.width !== fillWidth) {
      elements.fill.style.width = fillWidth;
    }
  }
}
