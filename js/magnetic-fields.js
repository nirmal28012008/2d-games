function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function getPole(poles, id) {
  for (const pole of poles) {
    if (pole.id === id) {
      return pole;
    }
  }
  throw new RangeError(`Unknown magnetic pole "${id}".`);
}

function updateFieldMeasurements(pole, config) {
  const strengthRatio = (pole.strength - config.minimumStrength)
    / (config.maximumStrength - config.minimumStrength);
  pole.fieldRadius = config.minimumRadius
    + strengthRatio * (config.maximumRadius - config.minimumRadius);
  pole.fieldOpacity = config.minimumOpacity
    + strengthRatio * (config.maximumOpacity - config.minimumOpacity);
}

export function createPoleStates(config, rigWidth, rigHeight, level = null) {
  const levelSettings = level && config.levels
    ? config.levels[level]
    : null;
  const initialStrength = levelSettings
    ? levelSettings.initialStrength
    : null;

  return config.poles.map((definition, index) => {
    const pole = {
      id: definition.id,
      name: definition.name,
      polarity: definition.polarity,
      strength: clamp(
        Number.isFinite(initialStrength) ? initialStrength : definition.strength,
        config.minimumStrength,
        config.maximumStrength,
      ),
      active: false,
      visualActivation: 0,
      localX: definition.x * rigWidth * config.poleOffsetX,
      localY: definition.y * rigHeight * config.poleOffsetY,
      fieldRadius: 0,
      fieldOpacity: 0,
      animationPhase: index * Math.PI / 2,
    };
    updateFieldMeasurements(pole, config);
    return pole;
  });
}

export function activatePole(poles, id) {
  const pole = getPole(poles, id);
  pole.active = true;
}

export function togglePolePolarity(poles, id) {
  const pole = getPole(poles, id);
  pole.polarity = pole.polarity === "North" ? "South" : "North";
}

export function deactivateAllPoles(poles) {
  for (const pole of poles) {
    pole.active = false;
  }
}

export function setPoleStrength(poles, id, strength, config) {
  if (!Number.isFinite(strength)) {
    throw new TypeError("Pole field strength must be a finite number.");
  }

  const pole = getPole(poles, id);
  pole.strength = clamp(strength, config.minimumStrength, config.maximumStrength);
  updateFieldMeasurements(pole, config);
}

export function updatePoleFields(poles, deltaTime, config) {
  const activationSmoothing = 1 - Math.exp(-5.5 * deltaTime);
  for (const pole of poles) {
    pole.animationPhase = (pole.animationPhase + config.animationSpeed * deltaTime)
      % (Math.PI * 2);
    const targetActivation = pole.active ? 1 : 0;
    pole.visualActivation += (
      targetActivation - pole.visualActivation
    ) * activationSmoothing;
    updateFieldMeasurements(pole, config);
  }
}
