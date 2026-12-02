import { getPressureRedlineState } from "./pressure-failure.js";

function requiredElement(root, selector) {
  const element = root.querySelector(selector);
  if (!element) {
    throw new Error(`Pressure HUD is missing "${selector}".`);
  }
  return element;
}

export function getPressureState(percentage, failureSettings) {
  const redlineState = getPressureRedlineState(percentage, failureSettings);
  if (redlineState === "REDLINE_BREACH") {
    return "redline";
  }
  if (redlineState === "CRITICAL") {
    return "critical";
  }
  if (redlineState === "DANGER") {
    return "danger";
  }
  if (percentage >= 40) {
    return "caution";
  }
  return "stable";
}

function getWarningText(pressureState) {
  if (pressureState === "redline") {
    return "REDLINE BREACH";
  }
  if (pressureState === "critical") {
    return "CRITICAL PRESSURE";
  }
  if (pressureState === "danger") {
    return "HIGH PRESSURE";
  }
  if (pressureState === "caution") {
    return "PRESSURE RISING";
  }
  return "SYSTEM STABLE";
}

function formatMaximum(value) {
  return Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1);
}

export function createPressureHud(root) {
  if (!root) {
    throw new Error('Required pressure HUD "#pressure-hud" was not found.');
  }

  const frame = root.closest(".game-frame");
  if (!frame) {
    throw new Error('Pressure HUD must be inside the ".game-frame" element.');
  }

  const hud = {
    root,
    frame,
    current: requiredElement(root, "[data-pressure-current]"),
    maximum: requiredElement(root, "[data-pressure-maximum]"),
    percentage: requiredElement(root, "[data-pressure-percent]"),
    warning: requiredElement(root, "[data-pressure-warning-text]"),
    meter: requiredElement(root, "[data-pressure-meter]"),
    fill: requiredElement(root, "[data-pressure-fill]"),
    previousRedlineState: null,
  };
  return hud;
}

export function updatePressureHud(hud, state, failureSettings) {
  const { pressure, maxPressure } = state;
  if (!Number.isFinite(pressure) || !Number.isFinite(maxPressure) || maxPressure <= 0) {
    throw new RangeError("Pressure HUD requires a finite pressure and positive maximum.");
  }

  const boundedPressure = Math.min(maxPressure, Math.max(0, pressure));
  const percentage = boundedPressure / maxPressure * 100;
  const redlineState = getPressureRedlineState(percentage, failureSettings);
  const pressureState = getPressureState(percentage, failureSettings);
  const currentText = boundedPressure.toFixed(1);
  const maximumText = formatMaximum(maxPressure);
  const percentageText = `${percentage.toFixed(1)}%`;
  const accessibleText = `${currentText} of ${maximumText} (${percentage.toFixed(1)} percent)`;

  if (hud.root.dataset.pressureState !== pressureState) {
    hud.root.dataset.pressureState = pressureState;
  }
  if (hud.root.dataset.redlineState !== redlineState) {
    hud.root.dataset.redlineState = redlineState;
  }
  if (hud.frame.dataset.pressureAlert !== redlineState) {
    hud.frame.dataset.pressureAlert = redlineState;
  }
  if (hud.current.textContent !== currentText) {
    hud.current.textContent = currentText;
  }
  if (hud.maximum.textContent !== maximumText) {
    hud.maximum.textContent = maximumText;
  }
  if (hud.percentage.textContent !== percentageText) {
    hud.percentage.textContent = percentageText;
  }
  const warningText = getWarningText(pressureState);
  if (hud.warning.textContent !== warningText) {
    hud.warning.textContent = warningText;
  }
  const fillWidth = `${percentage}%`;
  if (hud.fill.style.width !== fillWidth) {
    hud.fill.style.width = fillWidth;
  }
  if (hud.meter.getAttribute("aria-valuenow") !== percentage.toFixed(1)) {
    hud.meter.setAttribute("aria-valuenow", percentage.toFixed(1));
  }
  if (hud.meter.getAttribute("aria-valuetext") !== accessibleText) {
    hud.meter.setAttribute("aria-valuetext", accessibleText);
  }

  const enteredCritical = (
    redlineState === "CRITICAL" || redlineState === "REDLINE_BREACH"
  ) && hud.previousRedlineState !== "CRITICAL"
    && hud.previousRedlineState !== "REDLINE_BREACH";
  if (enteredCritical && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("fjordbound:pressure-critical", {
      detail: {
        pressure: boundedPressure,
        maxPressure,
        percentage,
        pressureState: redlineState,
      },
    }));
  }
  hud.previousRedlineState = redlineState;
}
