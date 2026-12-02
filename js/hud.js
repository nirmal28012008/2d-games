function getRequiredElement(row, selector, poleName) {
  const element = row.querySelector(selector);
  if (!element) {
    throw new Error(`HUD markup for ${poleName} is missing "${selector}".`);
  }
  return element;
}

export function createFieldHud(root, poles) {
  if (!root) {
    throw new Error('Required magnetic-field HUD "#field-hud" was not found.');
  }

  const rows = new Map();
  for (const pole of poles) {
    const row = root.querySelector(`[data-pole-id="${pole.id}"]`);
    if (!row) {
      throw new Error(`HUD row for magnetic pole "${pole.id}" was not found.`);
    }

    rows.set(pole.id, {
      row,
      polarity: getRequiredElement(row, "[data-polarity]", pole.name),
      status: getRequiredElement(row, "[data-pole-status]", pole.name),
      meter: getRequiredElement(row, "[data-strength-meter]", pole.name),
      meterFill: getRequiredElement(row, "[data-strength-fill]", pole.name),
      strength: getRequiredElement(row, "[data-strength-value]", pole.name),
      previousActive: null,
      previousPolarity: null,
      previousStrength: null,
    });
  }

  updateFieldHud(rows, poles);
  return rows;
}

export function updateFieldHud(rows, poles) {
  for (const pole of poles) {
    const row = rows.get(pole.id);
    if (!row) {
      throw new Error(`HUD row for magnetic pole "${pole.id}" was not initialized.`);
    }

    const strength = Math.round(pole.strength);
    if (row.previousActive !== pole.active) {
      row.row.classList.toggle("is-active", pole.active);
      row.status.textContent = pole.active ? "ACTIVE" : "OFF";
      row.status.setAttribute("aria-label", pole.active ? "Active" : "Inactive");
      row.previousActive = pole.active;
    }
    if (row.previousPolarity !== pole.polarity) {
      row.polarity.textContent = pole.polarity;
      row.polarity.classList.toggle("is-north", pole.polarity === "North");
      row.polarity.classList.toggle("is-south", pole.polarity === "South");
      row.previousPolarity = pole.polarity;
    }
    if (row.previousStrength !== strength) {
      row.meter.setAttribute("aria-valuenow", String(strength));
      row.meter.setAttribute("aria-valuetext", `${strength}%`);
      row.meterFill.style.width = `${strength}%`;
      row.strength.textContent = `${strength}%`;
      row.previousStrength = strength;
    }
  }
}
