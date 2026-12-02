function requiredElement(root, selector) {
  const element = root.querySelector(selector);
  if (!element) {
    throw new Error(`Ion-focusing HUD is missing "${selector}".`);
  }
  return element;
}

export function createFocusingHud(root) {
  if (!root) {
    throw new Error('Required ion-focusing HUD "#focus-hud" was not found.');
  }

  const hud = {
    total: requiredElement(root, "[data-focus-total]"),
    approaching: requiredElement(root, "[data-focus-approaching]"),
    focused: requiredElement(root, "[data-focus-focused]"),
    lost: requiredElement(root, "[data-focus-lost]"),
    success: requiredElement(root, "[data-focus-success]"),
    meter: requiredElement(root, "[data-focus-meter]"),
    meterFill: requiredElement(root, "[data-focus-meter-fill]"),
    previousValues: "",
  };
  updateFocusingHud(hud, []);
  return hud;
}

export function updateFocusingHud(hud, ions) {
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
