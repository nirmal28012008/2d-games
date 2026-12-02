import {
  checkCircleCollision,
  checkCircleRectangleCollision,
  checkWorldBoundaryCollision,
} from "./collision.js";

const TWO_PI = Math.PI * 2;
const WORLD_BOUNDS = { left: 0, top: 0, right: 0, bottom: 0 };
const SPAWN_CANDIDATE = { x: 0, y: 0, radius: 0 };

const ICE_PALETTES = [
  {
    body: "#5794a8",
    shadow: "rgba(3, 25, 43, 0.45)",
    snow: "#e5f4ed",
    edge: "#a9dce1",
    crack: "rgba(30, 75, 96, 0.56)",
    glow: "#c5ffff",
  },
  {
    body: "#6da9b7",
    shadow: "rgba(5, 29, 47, 0.42)",
    snow: "#f0f8ed",
    edge: "#c2e9e9",
    crack: "rgba(49, 96, 113, 0.5)",
    glow: "#dcffff",
  },
  {
    body: "#3d7f99",
    shadow: "rgba(2, 20, 39, 0.5)",
    snow: "#d6ece9",
    edge: "#91c5d2",
    crack: "rgba(23, 58, 83, 0.58)",
    glow: "#a8f4ff",
  },
];

function randomBetween(minimum, maximum, random) {
  return minimum + (maximum - minimum) * random();
}

function removeInactiveIcebergs(state) {
  for (let index = state.icebergs.length - 1; index >= 0; index -= 1) {
    if (!state.icebergs[index].active) {
      state.icebergs.splice(index, 1);
    }
  }
}

function getPlayableChannelBounds(settings, y) {
  const channel = settings.playableChannel;
  const normalizedY = y / settings.canvasHeight;
  if (
    normalizedY < channel[0][0]
    || normalizedY > channel[channel.length - 1][0]
  ) {
    return null;
  }

  for (let index = 1; index < channel.length; index += 1) {
    const upperPoint = channel[index];
    if (normalizedY > upperPoint[0]) {
      continue;
    }

    const lowerPoint = channel[index - 1];
    const progress = (normalizedY - lowerPoint[0])
      / (upperPoint[0] - lowerPoint[0]);
    return {
      left: (
        lowerPoint[1] + (upperPoint[1] - lowerPoint[1]) * progress
      ) * settings.canvasWidth,
      right: (
        lowerPoint[2] + (upperPoint[2] - lowerPoint[2]) * progress
      ) * settings.canvasWidth,
    };
  }
  return null;
}

function isCircleInsidePlayableChannel(circle, settings) {
  const offsets = [-circle.radius, 0, circle.radius];
  for (const offset of offsets) {
    const channelBounds = getPlayableChannelBounds(settings, circle.y + offset);
    if (
      !channelBounds
      || circle.x - circle.radius < channelBounds.left
      || circle.x + circle.radius > channelBounds.right
    ) {
      return false;
    }
  }
  return true;
}

function getActiveIcebergCount(icebergs) {
  let count = 0;
  for (const iceberg of icebergs) {
    if (iceberg.active) {
      count += 1;
    }
  }
  return count;
}

function selectIcebergType(settings, random) {
  const weights = settings.sizeWeights;
  const totalWeight = weights.small + weights.medium + weights.large;
  if (!Number.isFinite(totalWeight) || totalWeight <= 0) {
    throw new RangeError("Iceberg size weights must have a positive total.");
  }

  let selection = random() * totalWeight;
  for (const type of ["small", "medium", "large"]) {
    selection -= weights[type];
    if (selection < 0) {
      return type;
    }
  }
  return "large";
}

function generateSurfaceDetails(random) {
  const crackCount = 2 + Math.floor(random() * 3);
  const cracks = [];
  for (let index = 0; index < crackCount; index += 1) {
    const startX = randomBetween(-0.56, 0.56, random);
    const startY = randomBetween(-0.16, 0.48, random);
    cracks.push({
      startX,
      startY,
      middleX: startX + randomBetween(-0.24, 0.24, random),
      middleY: startY + randomBetween(0.08, 0.25, random),
      endX: startX + randomBetween(-0.34, 0.34, random),
      endY: startY + randomBetween(0.18, 0.42, random),
    });
  }

  const highlightCount = 2 + Math.floor(random() * 4);
  const highlights = [];
  for (let index = 0; index < highlightCount; index += 1) {
    highlights.push({
      x: randomBetween(-0.62, 0.62, random),
      y: randomBetween(-0.62, 0.54, random),
      radius: randomBetween(0.012, 0.03, random),
      phase: random() * TWO_PI,
    });
  }
  return { cracks, highlights };
}

export function generateIcebergShape(
  random = Math.random,
  minimumVertices = 7,
  maximumVertices = 11,
) {
  if (typeof random !== "function") {
    throw new TypeError("Iceberg shape generation requires a random function.");
  }
  if (
    !Number.isInteger(minimumVertices)
    || !Number.isInteger(maximumVertices)
    || minimumVertices < 3
    || maximumVertices < minimumVertices
  ) {
    throw new RangeError("Iceberg vertex counts must be valid integers.");
  }

  const vertexCount = minimumVertices
    + Math.floor(random() * (maximumVertices - minimumVertices + 1));
  const angleStep = TWO_PI / vertexCount;
  const firstAngle = random() * TWO_PI;
  const points = [];

  for (let index = 0; index < vertexCount; index += 1) {
    const angle = firstAngle
      + index * angleStep
      + (random() - 0.5) * angleStep * 0.24;
    const radius = randomBetween(0.76, 1, random);
    points.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    });
  }
  return points;
}

export function resolveIcebergSettings(config, level) {
  const settings = config.icebergs.levels[level];
  if (!settings) {
    throw new RangeError(`Unknown iceberg preset "${level}".`);
  }

  return {
    ...config.icebergs,
    ...settings,
    canvasWidth: config.canvasWidth,
    canvasHeight: config.canvasHeight,
    playableChannel: config.player.playableChannel,
    sizeTypes: config.icebergs.sizeTypes,
    levels: config.icebergs.levels,
  };
}

export function createIceberg(
  state,
  shapeType,
  spawnPoint,
  settings,
  random = Math.random,
) {
  const size = settings.sizeTypes[shapeType];
  if (!size) {
    throw new RangeError(`Unknown iceberg shape type "${shapeType}".`);
  }

  const width = randomBetween(size.minimumWidth, size.maximumWidth, random);
  const height = width * randomBetween(size.minimumHeightRatio, size.maximumHeightRatio, random);
  const collisionRadius = Math.hypot(width / 2, height / 2);
  const directionLength = Math.hypot(spawnPoint.directionX, spawnPoint.directionY);
  if (directionLength <= 0) {
    throw new RangeError("Iceberg drift direction must not be zero.");
  }

  const bobPhase = random() * TWO_PI;
  const iceberg = {
    id: `iceberg-${state.icebergSpawner.nextId}`,
    x: spawnPoint.x,
    y: spawnPoint.y,
    width,
    height,
    rotation: random() * TWO_PI,
    rotationSpeed: randomBetween(
      settings.rotationSpeedMinimum,
      settings.rotationSpeedMaximum,
      random,
    ) * (random() < 0.5 ? -1 : 1),
    movementSpeed: randomBetween(size.minimumSpeed, size.maximumSpeed, random),
    direction: {
      x: spawnPoint.directionX / directionLength,
      y: spawnPoint.directionY / directionLength,
    },
    shapeType,
    collisionKind: "iceberg",
    restitution: settings.collisionRestitution,
    shape: generateIcebergShape(
      random,
      settings.minimumVertices,
      settings.maximumVertices,
    ),
    collisionRadius,
    collisionShape: {
      type: "circle",
      x: spawnPoint.x,
      y: spawnPoint.y,
      radius: collisionRadius,
    },
    active: true,
    solid: true,
    spawnTimestamp: state.environmentTime,
    bobAmplitude: randomBetween(
      settings.bobAmplitudeMinimum,
      settings.bobAmplitudeMaximum,
      random,
    ),
    bobSpeed: randomBetween(settings.bobSpeedMinimum, settings.bobSpeedMaximum, random),
    bobPhase,
    bobOffset: 0,
    paletteIndex: Math.floor(random() * ICE_PALETTES.length),
    details: generateSurfaceDetails(random),
    contacts: {
      rig: false,
      ionCount: 0,
      worldBoundary: false,
    },
    audioWasColliding: false,
  };

  state.icebergSpawner.nextId += 1;
  return iceberg;
}

function canSpawnAt(state, settings, x, y, radius) {
  SPAWN_CANDIDATE.x = x;
  SPAWN_CANDIDATE.y = y;
  SPAWN_CANDIDATE.radius = radius + settings.spawnClearance;
  WORLD_BOUNDS.right = settings.canvasWidth;
  WORLD_BOUNDS.bottom = settings.canvasHeight;

  if (!isCircleInsidePlayableChannel(SPAWN_CANDIDATE, settings)) {
    return false;
  }
  if (checkWorldBoundaryCollision(SPAWN_CANDIDATE, WORLD_BOUNDS)) {
    return false;
  }
  if (checkCircleRectangleCollision(SPAWN_CANDIDATE, state.player)) {
    return false;
  }
  for (const iceberg of state.icebergs) {
    if (
      iceberg.active
      && checkCircleCollision(SPAWN_CANDIDATE, iceberg.collisionShape)
    ) {
      return false;
    }
  }
  for (const ion of state.ions) {
    if (
      ion.active
      && checkCircleCollision(SPAWN_CANDIDATE, ion)
    ) {
      return false;
    }
  }
  return true;
}

export function spawnIceberg(state, settings, random = Math.random) {
  removeInactiveIcebergs(state);
  if (getActiveIcebergCount(state.icebergs) >= settings.maximumActiveIcebergs) {
    return null;
  }

  const shapeType = selectIcebergType(settings, random);
  const size = settings.sizeTypes[shapeType];
  const maximumHeight = size.maximumWidth * size.maximumHeightRatio;
  const spawnRadius = Math.hypot(size.maximumWidth / 2, maximumHeight / 2);

  for (let attempt = 0; attempt < settings.spawnAttempts; attempt += 1) {
    const region = settings.spawnRegions[
      Math.floor(random() * settings.spawnRegions.length)
    ];
    const x = region.x * settings.canvasWidth
      + randomBetween(-region.spreadX, region.spreadX, random) * settings.canvasWidth;
    const y = region.y * settings.canvasHeight
      + randomBetween(-region.spreadY, region.spreadY, random) * settings.canvasHeight;
    if (!canSpawnAt(state, settings, x, y, spawnRadius)) {
      continue;
    }

    const iceberg = createIceberg(
      state,
      shapeType,
      {
        x,
        y,
        directionX: region.directionX,
        directionY: region.directionY,
      },
      settings,
      random,
    );
    state.icebergs.push(iceberg);
    return iceberg;
  }
  return null;
}

export function updateIcebergs(state, deltaTime, settings, random = Math.random) {
  removeInactiveIcebergs(state);

  for (const iceberg of state.icebergs) {
    iceberg.x += iceberg.direction.x * iceberg.movementSpeed * deltaTime;
    iceberg.y += iceberg.direction.y * iceberg.movementSpeed * deltaTime;
    iceberg.rotation += iceberg.rotationSpeed * deltaTime;
    if (iceberg.rotation >= TWO_PI) {
      iceberg.rotation -= TWO_PI;
    } else if (iceberg.rotation < 0) {
      iceberg.rotation += TWO_PI;
    }
    iceberg.bobPhase = (iceberg.bobPhase + iceberg.bobSpeed * deltaTime) % TWO_PI;
    iceberg.bobOffset = Math.sin(iceberg.bobPhase) * iceberg.bobAmplitude;
    iceberg.collisionShape.x = iceberg.x;
    iceberg.collisionShape.y = iceberg.y + iceberg.bobOffset;

    const removalMargin = iceberg.collisionRadius * 2;
    if (
      iceberg.x + removalMargin < 0
      || iceberg.x - removalMargin > settings.canvasWidth
      || iceberg.y + removalMargin < 0
      || iceberg.y - removalMargin > settings.canvasHeight
    ) {
      iceberg.active = false;
    }
  }

  const spawner = state.icebergSpawner;
  let spawnedIceberg = null;
  if (spawner.nextSpawnInterval <= 0) {
    spawner.nextSpawnInterval = randomBetween(
      settings.spawnIntervalMinimum,
      settings.spawnIntervalMaximum,
      random,
    );
  }
  spawner.elapsed += deltaTime;
  if (spawner.elapsed >= spawner.nextSpawnInterval) {
    spawner.elapsed -= spawner.nextSpawnInterval;
    spawnedIceberg = spawnIceberg(state, settings, random);
    spawner.nextSpawnInterval = randomBetween(
      settings.spawnIntervalMinimum,
      settings.spawnIntervalMaximum,
      random,
    );
  }
  return spawnedIceberg;
}

export function updateIcebergCollisions(state, settings) {
  WORLD_BOUNDS.right = settings.canvasWidth;
  WORLD_BOUNDS.bottom = settings.canvasHeight;

  for (const iceberg of state.icebergs) {
    if (!iceberg.active) {
      continue;
    }

    const contacts = iceberg.contacts;
    contacts.rig = checkCircleRectangleCollision(
      iceberg.collisionShape,
      state.player,
    );
    contacts.ionCount = 0;
    contacts.worldBoundary = checkWorldBoundaryCollision(
      iceberg.collisionShape,
      WORLD_BOUNDS,
    );

    for (const ion of state.ions) {
      if (ion.active && checkCircleCollision(iceberg.collisionShape, ion)) {
        contacts.ionCount += 1;
      }
    }
  }
}

function traceShape(context, points, offsetX = 0, offsetY = 0) {
  context.beginPath();
  context.moveTo(
    (points[0].x + offsetX),
    (points[0].y + offsetY),
  );
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index].x + offsetX, points[index].y + offsetY);
  }
  context.closePath();
}

export function drawIcebergDetails(context, iceberg, environmentTime) {
  const palette = ICE_PALETTES[iceberg.paletteIndex];
  context.save();
  context.strokeStyle = palette.crack;
  context.lineWidth = 0.018;
  context.lineCap = "round";
  for (const crack of iceberg.details.cracks) {
    context.beginPath();
    context.moveTo(crack.startX, crack.startY);
    context.lineTo(crack.middleX, crack.middleY);
    context.lineTo(crack.endX, crack.endY);
    context.stroke();
  }

  const shimmer = 0.28 + 0.18 * Math.sin(environmentTime * 1.4 + iceberg.bobPhase);
  context.globalAlpha = shimmer;
  context.shadowColor = palette.glow;
  context.shadowBlur = 0.045;
  context.fillStyle = palette.glow;
  for (const highlight of iceberg.details.highlights) {
    const pulse = 0.7 + 0.3 * Math.sin(
      environmentTime * 1.8 + highlight.phase,
    );
    context.globalAlpha = shimmer * pulse;
    context.beginPath();
    context.arc(
      highlight.x,
      highlight.y,
      highlight.radius,
      0,
      TWO_PI,
    );
    context.fill();
  }
  context.restore();
}

export function drawIceberg(
  context,
  iceberg,
  environmentTime,
  particleEffects = true,
) {
  if (!iceberg.active) {
    return;
  }

  const palette = ICE_PALETTES[iceberg.paletteIndex];
  context.save();
  context.translate(iceberg.x, iceberg.y + iceberg.bobOffset);
  context.rotate(iceberg.rotation);
  context.scale(iceberg.width / 2, iceberg.height / 2);

  traceShape(context, iceberg.shape, 0.075, 0.12);
  context.fillStyle = palette.shadow;
  context.fill();

  traceShape(context, iceberg.shape);
  context.fillStyle = palette.body;
  context.strokeStyle = palette.edge;
  context.lineWidth = 0.035;
  context.fill();
  context.stroke();

  context.save();
  traceShape(context, iceberg.shape);
  context.clip();
  context.globalAlpha = 0.78;
  context.fillStyle = palette.snow;
  context.fillRect(-1, -1, 2, 0.78);
  context.restore();

  context.save();
  traceShape(context, iceberg.shape);
  context.clip();
  drawIcebergDetails(context, iceberg, environmentTime);
  context.restore();

  if (particleEffects && iceberg.shapeType === "large") {
    context.save();
    context.fillStyle = "#e6fbff";
    context.shadowColor = palette.glow;
    context.shadowBlur = 0.035;
    for (let flake = 0; flake < 3; flake += 1) {
      const phase = environmentTime * 0.8
        + iceberg.bobPhase
        + flake * TWO_PI / 3;
      const drift = Math.sin(environmentTime * 0.55 + flake) * 0.08;
      context.globalAlpha = 0.3 + 0.2 * Math.sin(phase);
      context.beginPath();
      context.arc(
        Math.cos(phase) * 1.08 + drift,
        Math.sin(phase) * 0.86,
        0.018,
        0,
        TWO_PI,
      );
      context.fill();
    }
    context.restore();
  }
  context.restore();
}

export function drawIcebergs(
  context,
  icebergs,
  environmentTime,
  particleEffects = true,
) {
  for (const iceberg of icebergs) {
    drawIceberg(context, iceberg, environmentTime, particleEffects);
  }
}
