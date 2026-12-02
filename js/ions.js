import { constrainIonToTube } from "./energy-tube.js";

let nextIonId = 1;

function clamp(value, minimum, maximum) {
  if (minimum > maximum) {
    return (minimum + maximum) / 2;
  }
  return Math.min(maximum, Math.max(minimum, value));
}

function channelEdgeAt(normalizedY, edgeIndex, config) {
  const channel = config.playableChannel;
  if (normalizedY <= channel[0][0]) {
    return channel[0][edgeIndex];
  }

  for (let index = 1; index < channel.length; index += 1) {
    const upper = channel[index];
    if (normalizedY <= upper[0]) {
      const lower = channel[index - 1];
      const amount = (normalizedY - lower[0]) / (upper[0] - lower[0]);
      return lower[edgeIndex] + (upper[edgeIndex] - lower[edgeIndex]) * amount;
    }
  }

  return channel[channel.length - 1][edgeIndex];
}

function constrainPointToChannel(point, radius, config) {
  const channel = config.playableChannel;
  point.y = clamp(
    point.y,
    channel[0][0] * config.canvasHeight + radius,
    channel[channel.length - 1][0] * config.canvasHeight - radius,
  );

  const topY = (point.y - radius) / config.canvasHeight;
  const bottomY = (point.y + radius) / config.canvasHeight;
  const left = Math.max(
    channelEdgeAt(topY, 1, config),
    channelEdgeAt(bottomY, 1, config),
  ) * config.canvasWidth + radius;
  const right = Math.min(
    channelEdgeAt(topY, 2, config),
    channelEdgeAt(bottomY, 2, config),
  ) * config.canvasWidth - radius;
  point.x = clamp(point.x, left, right);
}

function catmullRom(p0, p1, p2, p3, amount, axis) {
  const amountSquared = amount * amount;
  const amountCubed = amountSquared * amount;
  return 0.5 * (
    2 * p1[axis]
    + (-p0[axis] + p2[axis]) * amount
    + (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * amountSquared
    + (-p0[axis] + 3 * p1[axis] - 3 * p2[axis] + p3[axis]) * amountCubed
  );
}

function createIonPath(config) {
  if (config.pathWaypoints.length < 2) {
    throw new RangeError("An ion movement path needs at least two waypoints.");
  }

  const waypoints = config.pathWaypoints.map((waypoint) => {
    const point = {
      x: waypoint.x * config.canvasWidth,
      y: waypoint.y * config.canvasHeight,
    };
    constrainPointToChannel(point, config.maximumRadius + 1, config);
    return point;
  });
  const points = [];

  for (let segment = 0; segment < waypoints.length - 1; segment += 1) {
    const p0 = waypoints[Math.max(0, segment - 1)];
    const p1 = waypoints[segment];
    const p2 = waypoints[segment + 1];
    const p3 = waypoints[Math.min(waypoints.length - 1, segment + 2)];

    for (let step = 0; step < config.pathSamplesPerSegment; step += 1) {
      const amount = step / config.pathSamplesPerSegment;
      const point = {
        x: catmullRom(p0, p1, p2, p3, amount, "x"),
        y: catmullRom(p0, p1, p2, p3, amount, "y"),
        distance: 0,
      };
      constrainPointToChannel(point, config.maximumRadius + 1, config);
      points.push(point);
    }
  }

  const lastWaypoint = waypoints[waypoints.length - 1];
  points.push({ x: lastWaypoint.x, y: lastWaypoint.y, distance: 0 });

  let length = 0;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    length += Math.hypot(current.x - previous.x, current.y - previous.y);
    current.distance = length;
  }

  if (length <= 0) {
    throw new RangeError("Ion movement path must have a non-zero length.");
  }

  return { points, length };
}

function sampleIonPath(path, distance, result) {
  const targetDistance = clamp(distance, 0, path.length);
  let low = 0;
  let high = path.points.length - 1;

  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (path.points[middle].distance < targetDistance) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  const segment = Math.min(low, path.points.length - 2);
  const start = path.points[segment];
  const end = path.points[segment + 1];
  const segmentLength = end.distance - start.distance;
  const amount = segmentLength > 0
    ? clamp((targetDistance - start.distance) / segmentLength, 0, 1)
    : 0;
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const tangentLength = Math.hypot(deltaX, deltaY) || 1;

  result.x = start.x + deltaX * amount;
  result.y = start.y + deltaY * amount;
  result.tangentX = deltaX / tangentLength;
  result.tangentY = deltaY / tangentLength;
}

function findNearestPathDistance(x, y, path) {
  let nearestDistance = 0;
  let nearestDistanceSquared = Infinity;

  for (let index = 1; index < path.points.length; index += 1) {
    const start = path.points[index - 1];
    const end = path.points[index];
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const segmentLengthSquared = deltaX * deltaX + deltaY * deltaY;
    const amount = segmentLengthSquared > 0
      ? clamp(
        ((x - start.x) * deltaX + (y - start.y) * deltaY) / segmentLengthSquared,
        0,
        1,
      )
      : 0;
    const nearestX = start.x + deltaX * amount;
    const nearestY = start.y + deltaY * amount;
    const offsetX = x - nearestX;
    const offsetY = y - nearestY;
    const distanceSquared = offsetX * offsetX + offsetY * offsetY;

    if (distanceSquared < nearestDistanceSquared) {
      nearestDistanceSquared = distanceSquared;
      nearestDistance = start.distance + Math.sqrt(segmentLengthSquared) * amount;
    }
  }

  return nearestDistance;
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
  const magneticConfig = config.magneticInteraction.levels[level];
  if (!magneticConfig) {
    throw new RangeError(`Unknown magnetic-interaction preset "${level}".`);
  }

  const settings = {
    ...levelConfig,
    ...magneticConfig,
    minimumRadius: ionConfig.minimumRadius,
    maximumRadius: ionConfig.maximumRadius,
    pulseSpeed: ionConfig.pulseSpeed,
    chargeVisuals: ionConfig.chargeVisuals,
    canvasWidth: config.canvasWidth,
    canvasHeight: config.canvasHeight,
    playableChannel: config.player.playableChannel,
    maximumPoleStrength: config.magneticFields.maximumStrength,
  };
  settings.path = createIonPath(settings);
  return settings;
}

export function createIon(x, y, charge, config) {
  if (charge !== "positive" && charge !== "negative") {
    throw new RangeError(`Unknown ion charge "${charge}".`);
  }

  const visual = config.chargeVisuals[charge];
  const radius = Math.floor(
    Math.random() * (config.maximumRadius - config.minimumRadius + 1),
  ) + config.minimumRadius;
  const speedVariation = (Math.random() * 2 - 1) * config.movementVariation;
  const trail = Array.from({ length: config.trailLength }, () => ({ x, y }));

  return {
    id: `ion-${nextIonId++}`,
    x,
    y,
    vx: 0,
    vy: 0,
    baseVelocity: { x: 0, y: 0 },
    magneticVelocity: { x: 0, y: 0 },
    magneticAcceleration: { x: 0, y: 0 },
    magneticDirection: { x: 0, y: 0 },
    focusingVelocity: { x: 0, y: 0 },
    focusingAcceleration: { x: 0, y: 0 },
    magneticForceMagnitude: 0,
    magneticEffect: 0,
    inMagneticField: false,
    nearestPoleId: null,
    nearestPoleName: "None",
    nearestPoleDistance: Infinity,
    maximumSpeed: config.maximumIonVelocity,
    speed: clamp(
      config.baseSpeed * (1 + speedVariation),
      config.minimumSpeed,
      config.maximumSpeed,
    ),
    direction: { x: 0, y: 1 },
    rotation: 0,
    movementStatus: "moving",
    pathProgress: 0,
    pathDistance: 0,
    radius,
    size: radius * 2,
    charge,
    color: visual.color,
    glowRgb: visual.glowRgb,
    symbol: charge === "positive" ? "+" : "\u2212",
    spawnTimestamp: Date.now(),
    active: true,
    animationPhase: Math.random() * Math.PI * 2,
    driftPhase: Math.random() * Math.PI * 2,
    tubeState: "outside",
    tubeDistance: Infinity,
    tubePathProgress: 0,
    tubeTarget: {},
    focusState: "FREE",
    focusStateTime: 0,
    focusAttempted: false,
    pathTarget: { x, y, tangentX: 0, tangentY: 1 },
    trail,
    trailIndex: 0,
    trailElapsed: 0,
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

  const ion = createIon(
    point.x * config.canvasWidth
      + (Math.random() * 2 - 1) * config.spawnSpreadX,
    point.y * config.canvasHeight
      + (Math.random() * 2 - 1) * config.spawnSpreadY,
    charge,
    config,
  );
  constrainPointToChannel(ion, ion.radius, config);

  ion.pathDistance = findNearestPathDistance(ion.x, ion.y, config.path);
  ion.pathProgress = ion.pathDistance / config.path.length;
  sampleIonPath(config.path, ion.pathDistance, ion.pathTarget);
  ion.direction.x = ion.pathTarget.tangentX;
  ion.direction.y = ion.pathTarget.tangentY;
  ion.vx = ion.direction.x * ion.speed;
  ion.vy = ion.direction.y * ion.speed;
  ion.baseVelocity.x = ion.vx;
  ion.baseVelocity.y = ion.vy;
  ion.rotation = Math.atan2(ion.vy, ion.vx);
  for (const sample of ion.trail) {
    sample.x = ion.x;
    sample.y = ion.y;
  }

  state.ions.push(ion);
  return ion;
}

function updateIonTrail(ion, deltaTime, config) {
  if (ion.trail.length === 0) {
    return;
  }

  ion.trailElapsed += deltaTime;
  if (ion.trailElapsed < config.trailSampleInterval) {
    return;
  }

  ion.trailElapsed %= config.trailSampleInterval;
  const sample = ion.trail[ion.trailIndex];
  sample.x = ion.x;
  sample.y = ion.y;
  ion.trailIndex = (ion.trailIndex + 1) % ion.trail.length;
}

export function updateIonMovement(
  ions,
  deltaTime,
  config,
  focusingConfig = null,
  energyTube = null,
) {
  if (deltaTime <= 0) {
    return;
  }

  const pathEnd = config.path.points[config.path.points.length - 1];
  for (const ion of ions) {
    if (!ion.active) {
      continue;
    }

    ion.pathDistance = Math.min(
      config.path.length,
      ion.pathDistance + ion.speed * deltaTime,
    );
    ion.pathProgress = ion.pathDistance / config.path.length;
    const targetDistance = Math.min(
      config.path.length,
      ion.pathDistance + config.lookAheadDistance,
    );
    sampleIonPath(config.path, targetDistance, ion.pathTarget);

    let directionX = ion.pathTarget.x - ion.x;
    let directionY = ion.pathTarget.y - ion.y;
    let targetDistanceFromIon = Math.hypot(directionX, directionY);
    if (targetDistanceFromIon > 0) {
      directionX /= targetDistanceFromIon;
      directionY /= targetDistanceFromIon;
    } else {
      directionX = ion.pathTarget.tangentX;
      directionY = ion.pathTarget.tangentY;
    }

    const remainingPath = config.path.length - ion.pathDistance;
    const drift = Math.sin(ion.driftPhase)
      * config.driftIntensity
      * Math.min(1, remainingPath / config.lookAheadDistance);
    const targetSpeed = targetDistance === config.path.length
      ? Math.min(ion.speed, targetDistanceFromIon * config.pathFollowingStrength)
      : ion.speed;
    const desiredVelocityX = directionX * targetSpeed - directionY * drift;
    const desiredVelocityY = directionY * targetSpeed + directionX * drift;
    const steering = 1 - Math.exp(-config.pathFollowingStrength * deltaTime);
    ion.baseVelocity.x += (desiredVelocityX - ion.baseVelocity.x) * steering;
    ion.baseVelocity.y += (desiredVelocityY - ion.baseVelocity.y) * steering;

    const magneticDamping = Math.exp(-config.magneticDamping * deltaTime);
    ion.magneticVelocity.x = (
      ion.magneticVelocity.x + ion.magneticAcceleration.x * deltaTime
    ) * magneticDamping;
    ion.magneticVelocity.y = (
      ion.magneticVelocity.y + ion.magneticAcceleration.y * deltaTime
    ) * magneticDamping;
    const focusingDamping = focusingConfig
      ? Math.exp(-focusingConfig.guidanceDamping * deltaTime)
      : 1;
    ion.focusingVelocity.x = (
      ion.focusingVelocity.x + ion.focusingAcceleration.x * deltaTime
    ) * focusingDamping;
    ion.focusingVelocity.y = (
      ion.focusingVelocity.y + ion.focusingAcceleration.y * deltaTime
    ) * focusingDamping;
    ion.vx = ion.baseVelocity.x + ion.magneticVelocity.x + ion.focusingVelocity.x;
    ion.vy = ion.baseVelocity.y + ion.magneticVelocity.y + ion.focusingVelocity.y;

    const resultingSpeed = Math.hypot(ion.vx, ion.vy);
    if (resultingSpeed > ion.maximumSpeed) {
      const speedScale = ion.maximumSpeed / resultingSpeed;
      ion.vx *= speedScale;
      ion.vy *= speedScale;
      ion.magneticVelocity.x = ion.vx - ion.baseVelocity.x - ion.focusingVelocity.x;
      ion.magneticVelocity.y = ion.vy - ion.baseVelocity.y - ion.focusingVelocity.y;
    }

    const nextX = ion.x + ion.vx * deltaTime;
    const nextY = ion.y + ion.vy * deltaTime;
    ion.x = nextX;
    ion.y = nextY;
    if (ion.focusState === "FOCUSED" && energyTube) {
      constrainIonToTube(ion, energyTube);
    }
    const channelX = ion.x;
    const channelY = ion.y;
    constrainPointToChannel(ion, ion.radius, config);
    if (ion.x !== channelX) {
      ion.vx = 0;
      ion.baseVelocity.x = 0;
      ion.magneticVelocity.x = 0;
      ion.focusingVelocity.x = 0;
    }
    if (ion.y !== channelY) {
      ion.vy = 0;
      ion.baseVelocity.y = 0;
      ion.magneticVelocity.y = 0;
      ion.focusingVelocity.y = 0;
    }

    const velocity = Math.hypot(ion.vx, ion.vy);
    if (velocity > 0.001) {
      ion.direction.x = ion.vx / velocity;
      ion.direction.y = ion.vy / velocity;
      ion.rotation = Math.atan2(ion.vy, ion.vx);
    }
    ion.driftPhase = (ion.driftPhase + config.driftFrequency * deltaTime)
      % (Math.PI * 2);
    updateIonTrail(ion, deltaTime, config);

    if (
      ion.pathDistance >= config.path.length
      && Math.hypot(pathEnd.x - ion.x, pathEnd.y - ion.y) <= Math.max(2, ion.radius * 0.5)
    ) {
      ion.x = pathEnd.x;
      ion.y = pathEnd.y;
      ion.vx = 0;
      ion.vy = 0;
      ion.active = false;
      ion.movementStatus = "complete";
    }
  }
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
