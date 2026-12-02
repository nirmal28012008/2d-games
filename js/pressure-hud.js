function requiredElement(root, selector) {
  const element = root.querySelector(selector);
  if (!element) {
    throw new Error(`Pressure HUD is missing "${selector}".`);
  }
  return element;
}

export function getPressureState(percentage) {
  if (percentage >= 90) {
    return "critical";
  }
  if (percentage >= 70) {
    return "danger";
  }
  if (percentage >= 40) {
    return "caution";
  }
  return "stable";
}

function getWarningText(pressureState) {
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

  const hud = {
    root,
    current: requiredElement(root, "[data-pressure-current]"),
    maximum: requiredElement(root, "[data-pressure-maximum]"),
    percentage: requiredElement(root, "[data-pressure-percent]"),
    warning: requiredElement(root, "[data-pressure-warning-text]"),
    meter: requiredElement(root, "[data-pressure-meter]"),
    fill: requiredElement(root, "[data-pressure-fill]"),
  };
  return hud;
}

export function updatePressureHud(hud, state) {
  const { pressure, maxPressure } = state;
  if (!Number.isFinite(pressure) || !Number.isFinite(maxPressure) || maxPressure <= 0) {
    throw new RangeError("Pressure HUD requires a finite pressure and positive maximum.");
  }

  const boundedPressure = Math.min(maxPressure, Math.max(0, pressure));
  const percentage = boundedPressure / maxPressure * 100;
  const pressureState = getPressureState(percentage);
  const currentText = boundedPressure.toFixed(1);
  const maximumText = formatMaximum(maxPressure);
  const percentageText = `${percentage.toFixed(1)}%`;
  const accessibleText = `${currentText} of ${maximumText} (${percentage.toFixed(1)} percent)`;

  if (hud.root.dataset.pressureState !== pressureState) {
    hud.root.dataset.pressureState = pressureState;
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
}
