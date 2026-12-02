function requiredElement(root, selector) {
  const element = root.querySelector(selector);
  if (!element) {
    throw new Error(`Ion-focusing HUD is missing "${selector}".`);
  }
  return element;
}

export function createFocusingHud(root, poles) {
  if (!root) {
    throw new Error('Required ion-focusing HUD "#focus-hud" was not found.');
  }

  const poleStatuses = poles.map((pole) => {
    const element = root.querySelector(`[data-pole-status-id="${pole.id}"]`);
    if (!element) {
      throw new Error(`Focusing HUD is missing status for magnetic pole "${pole.id}".`);
    }
    return {
      id: pole.id,
      shortName: element.dataset.poleShort,
      element,
      previousStatus: "",
    };
  });
  const activePoleCount = requiredElement(root, "[data-active-pole-count]");
  const hud = {
    total: requiredElement(root, "[data-focus-total]"),
    approaching: requiredElement(root, "[data-focus-approaching]"),
    focused: requiredElement(root, "[data-focus-focused]"),
    lost: requiredElement(root, "[data-focus-lost]"),
    success: requiredElement(root, "[data-focus-success]"),
    meter: requiredElement(root, "[data-focus-meter]"),
    meterFill: requiredElement(root, "[data-focus-meter-fill]"),
    poleStatuses,
    activePoleCount,
    previousActivePoleCount: null,
    previousValues: "",
  };
  updateFocusingHud(hud, [], poles);
  return hud;
}

export function updateFocusingHud(hud, ions, poles) {
  let total = 0;
  let approaching = 0;
  let focused = 0;
  let lost = 0;

  for (const ion of ions) {
    if (!ion.active) {
      continue;
    }

    total += 1;
    if (ion.focusState === "APPROACHING" || ion.focusState === "ENTERING") {
      approaching += 1;
    } else if (ion.focusState === "FOCUSED") {
      focused += 1;
    } else if (ion.focusState === "LOST") {
      lost += 1;
    }
  }

  const success = total > 0 ? Math.round(focused / total * 100) : 0;
  const values = `${total}:${approaching}:${focused}:${lost}:${success}`;
  let activePoleTotal = 0;
  for (const pole of poles) {
    const status = hud.poleStatuses.find((entry) => entry.id === pole.id);
    if (!status) {
      throw new Error(`Focusing HUD has no status element for magnetic pole "${pole.id}".`);
    }

    if (pole.active) {
      activePoleTotal += 1;
    }
    const polarity = pole.polarity === "North" ? "N" : "S";
    const activeStatus = pole.active ? "ON" : "OFF";
    const statusText = `${status.shortName} ${polarity} · ${activeStatus}`;
    if (status.previousStatus !== statusText) {
      status.element.textContent = statusText;
      status.element.classList.toggle("is-active", pole.active);
      status.element.setAttribute(
        "aria-label",
        `${pole.name}, ${pole.polarity}, ${pole.active ? "active" : "off"}`,
      );
      status.previousStatus = statusText;
    }
  }
  const activePoleText = `${activePoleTotal} ACTIVE`;
  if (hud.previousActivePoleCount !== activePoleText) {
    hud.activePoleCount.textContent = activePoleText;
    hud.previousActivePoleCount = activePoleText;
  }

  if (hud.previousValues === values) {
    return;
  }

  hud.total.textContent = String(total);
  hud.approaching.textContent = String(approaching);
  hud.focused.textContent = String(focused);
  hud.lost.textContent = String(lost);
  hud.success.textContent = `${success}%`;
  hud.meter.setAttribute("aria-valuenow", String(success));
  hud.meter.setAttribute("aria-valuetext", `${success}% of active ions focused`);
  hud.meterFill.style.width = `${success}%`;
  hud.previousValues = values;
}
