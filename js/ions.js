let nextIonId = 1;

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function resolveIonSpawnSettings(config, level) {
  const ionConfig = config.ionSpawning;
  const levelConfig = ionConfig.levels[level];
  if (!levelConfig) {
    throw new RangeError(`Unknown ion-spawning preset "${level}".`);
  }
  if (levelConfig.spawnPoints.length === 0) {
    throw new RangeError(`Ion-spawning preset "${level}" has no spawn points.`);
  }

  return {
    ...levelConfig,
    minimumRadius: ionConfig.minimumRadius,
    maximumRadius: ionConfig.maximumRadius,
    pulseSpeed: ionConfig.pulseSpeed,
    chargeVisuals: ionConfig.chargeVisuals,
    canvasWidth: config.canvasWidth,
    canvasHeight: config.canvasHeight,
  };
}

export function createIon(x, y, charge, config) {
  if (charge !== "positive" && charge !== "negative") {
    throw new RangeError(`Unknown ion charge "${charge}".`);
  }

  const visual = config.chargeVisuals[charge];
  const radius = Math.floor(
    Math.random() * (config.maximumRadius - config.minimumRadius + 1),
  ) + config.minimumRadius;

  return {
    id: `ion-${nextIonId++}`,
    x,
    y,
    radius,
    size: radius * 2,
    charge,
    color: visual.color,
    glowRgb: visual.glowRgb,
    symbol: charge === "positive" ? "+" : "\u2212",
    spawnTimestamp: Date.now(),
    active: true,
    animationPhase: Math.random() * Math.PI * 2,
  };
}

export function removeInactiveIons(ions) {
  let activeCount = 0;
  for (let index = 0; index < ions.length; index += 1) {
    const ion = ions[index];
    if (!ion.active) {
      continue;
    }

    ions[activeCount] = ion;
    activeCount += 1;
  }
  ions.length = activeCount;
}

export function spawnIon(state, config) {
  removeInactiveIons(state.ions);
  if (state.ions.length >= config.maximumActiveIons) {
    return null;
  }

  const pointIndex = state.ionSpawner.nextSpawnPoint % config.spawnPoints.length;
  const point = config.spawnPoints[pointIndex];
  state.ionSpawner.nextSpawnPoint = (pointIndex + 1) % config.spawnPoints.length;

  state.ionSpawner.chargeAccumulator += config.positiveSpawnRatio;
  let charge = "negative";
  if (state.ionSpawner.chargeAccumulator >= 1) {
    charge = "positive";
    state.ionSpawner.chargeAccumulator -= 1;
  }

  const x = clamp(
    point.x * config.canvasWidth + (Math.random() * 2 - 1) * config.spawnSpreadX,
    0,
    config.canvasWidth,
  );
  const y = clamp(
    point.y * config.canvasHeight + (Math.random() * 2 - 1) * config.spawnSpreadY,
    0,
    config.canvasHeight,
  );
  const ion = createIon(x, y, charge, config);
  state.ions.push(ion);
  return ion;
}

export function updateIonSpawning(state, deltaTime, config) {
  state.ionSpawner.elapsed += deltaTime;
  if (state.ionSpawner.elapsed < config.spawnInterval) {
    return null;
  }

  state.ionSpawner.elapsed %= config.spawnInterval;
  return spawnIon(state, config);
}

export function updateIonVisuals(ions, deltaTime, config) {
  removeInactiveIons(ions);
  for (const ion of ions) {
    ion.animationPhase = (ion.animationPhase + config.pulseSpeed * deltaTime)
      % (Math.PI * 2);
  }
}
