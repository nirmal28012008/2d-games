import { constrainIonToTube, findNearestTubePoint } from "./energy-tube.js";

const CHANNEL_BOUNDS = { left: 0, right: 0, top: 0, bottom: 0 };
const WORLD_BOUNDS = { left: 0, right: 0, top: 0, bottom: 0 };
const DEFAULT_COLLISION_OPTIONS = Object.freeze({});
const COLLISION_RESTITUTION = 0.08;
const POSITION_CORRECTION = 0.82;

function getHalfWidth(body, radiusOverride = null) {
  if (radiusOverride !== null) {
    return radiusOverride;
  }
  if (Number.isFinite(body.collisionWidth)) {
    return body.collisionWidth / 2;
  }
  if (Number.isFinite(body.radius)) {
    return body.radius;
  }
  return Number.isFinite(body.width) ? body.width / 2 : 0;
}

function getHalfHeight(body, radiusOverride = null) {
  if (radiusOverride !== null) {
    return radiusOverride;
  }
  if (Number.isFinite(body.collisionHeight)) {
    return body.collisionHeight / 2;
  }
  if (Number.isFinite(body.radius)) {
    return body.radius;
  }
  return Number.isFinite(body.height) ? body.height / 2 : 0;
}

function getPlayableChannel(config) {
  return config.player ? config.player.playableChannel : config.playableChannel;
}

function getVelocity(body, axis) {
  const key = axis === "x" ? "vx" : "vy";
  if (Number.isFinite(body[key])) {
    return body[key];
  }
  return body.velocity ? body.velocity[axis] || 0 : 0;
}

function setVelocity(body, axis, value) {
  const key = axis === "x" ? "vx" : "vy";
  if (Number.isFinite(body[key]) || !body.velocity) {
    body[key] = value;
  } else {
    body.velocity[axis] = value;
  }
}

function rectangleEdges(rectangle) {
  if (
    Number.isFinite(rectangle.left)
    && Number.isFinite(rectangle.right)
    && Number.isFinite(rectangle.top)
    && Number.isFinite(rectangle.bottom)
  ) {
    return rectangle;
  }

  const halfWidth = rectangle.collisionWidth
    ? rectangle.collisionWidth / 2
    : rectangle.width / 2;
  const halfHeight = rectangle.collisionHeight
    ? rectangle.collisionHeight / 2
    : rectangle.height / 2;
  return {
    left: rectangle.x - halfWidth,
    right: rectangle.x + halfWidth,
    top: rectangle.y - halfHeight,
    bottom: rectangle.y + halfHeight,
  };
}

function channelEdgeAt(normalizedY, edgeIndex, config) {
  const channel = getPlayableChannel(config);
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

function recordCollision(body, type, x, y) {
  if (!("collisionFlash" in body)) {
    return;
  }
  body.collisionFlash = Math.max(body.collisionFlash, 0.24);
  body.collisionType = type;
  body.collisionPointX = x;
  body.collisionPointY = y;
}

function stopAxisMotion(body, axis) {
  const velocityKey = axis === "x" ? "vx" : "vy";
  body[velocityKey] = 0;
  for (const component of ["baseVelocity", "magneticVelocity", "focusingVelocity"]) {
    if (body[component]) {
      body[component][axis] = 0;
    }
  }
}

function clampBodySpeed(body) {
  const maximumSpeed = Number.isFinite(body.maximumSpeed)
    ? body.maximumSpeed
    : body.maxSpeed;
  if (!Number.isFinite(maximumSpeed) || maximumSpeed <= 0) {
    return;
  }
  const velocityX = getVelocity(body, "x");
  const velocityY = getVelocity(body, "y");
  const speed = Math.hypot(velocityX, velocityY);
  if (speed <= maximumSpeed) {
    return;
  }

  const scale = maximumSpeed / speed;
  const nextX = velocityX * scale;
  const nextY = velocityY * scale;
  if (body.magneticVelocity) {
    body.magneticVelocity.x += nextX - body.vx;
    body.magneticVelocity.y += nextY - body.vy;
  }
  setVelocity(body, "x", nextX);
  setVelocity(body, "y", nextY);
}

function applyVelocityImpulse(bodyA, bodyB, normalX, normalY, restitution, inverseMassA, inverseMassB) {
  const relativeVelocityX = getVelocity(bodyB, "x") - getVelocity(bodyA, "x");
  const relativeVelocityY = getVelocity(bodyB, "y") - getVelocity(bodyA, "y");
  const normalVelocity = relativeVelocityX * normalX + relativeVelocityY * normalY;
  if (normalVelocity >= 0) {
    return;
  }

  const impulse = -(1 + restitution) * normalVelocity / (inverseMassA + inverseMassB);
  const impulseX = impulse * normalX;
  const impulseY = impulse * normalY;
  setVelocity(bodyA, "x", getVelocity(bodyA, "x") - impulseX * inverseMassA);
  setVelocity(bodyA, "y", getVelocity(bodyA, "y") - impulseY * inverseMassA);
  setVelocity(bodyB, "x", getVelocity(bodyB, "x") + impulseX * inverseMassB);
  setVelocity(bodyB, "y", getVelocity(bodyB, "y") + impulseY * inverseMassB);

  if (bodyA.magneticVelocity) {
    bodyA.magneticVelocity.x -= impulseX * inverseMassA;
    bodyA.magneticVelocity.y -= impulseY * inverseMassA;
  }
  if (bodyB.magneticVelocity) {
    bodyB.magneticVelocity.x += impulseX * inverseMassB;
    bodyB.magneticVelocity.y += impulseY * inverseMassB;
  }
  clampBodySpeed(bodyA);
  clampBodySpeed(bodyB);
}

export function checkCircleCollision(circleA, circleB) {
  const radius = circleA.radius + circleB.radius;
  const offsetX = circleB.x - circleA.x;
  const offsetY = circleB.y - circleA.y;
  return offsetX * offsetX + offsetY * offsetY <= radius * radius;
}

export function checkRectangleCollision(rectangleA, rectangleB) {
  const a = rectangleEdges(rectangleA);
  const b = rectangleEdges(rectangleB);
  return a.left <= b.right
    && a.right >= b.left
    && a.top <= b.bottom
    && a.bottom >= b.top;
}

export function checkCircleRectangleCollision(circle, rectangle) {
  const edges = rectangleEdges(rectangle);
  const closestX = Math.max(edges.left, Math.min(circle.x, edges.right));
  const closestY = Math.max(edges.top, Math.min(circle.y, edges.bottom));
  const offsetX = circle.x - closestX;
  const offsetY = circle.y - closestY;
  return offsetX * offsetX + offsetY * offsetY <= circle.radius * circle.radius;
}

export function pointSegmentDistanceSquared(pointX, pointY, start, end) {
  const segmentX = end.x - start.x;
  const segmentY = end.y - start.y;
  const lengthSquared = segmentX * segmentX + segmentY * segmentY;
  const amount = lengthSquared > 0
    ? Math.max(
      0,
      Math.min(
        1,
        ((pointX - start.x) * segmentX + (pointY - start.y) * segmentY)
          / lengthSquared,
      ),
    )
    : 0;
  const offsetX = pointX - (start.x + segmentX * amount);
  const offsetY = pointY - (start.y + segmentY * amount);
  return offsetX * offsetX + offsetY * offsetY;
}

export function checkTubeWallCollision(circle, tube, previousDistance = circle.previousTubeDistance) {
  const nearest = findNearestTubePoint(
    circle.x,
    circle.y,
    tube,
    circle.tubeTarget || undefined,
  );
  const wallRadius = tube.width / 2;
  const signedDistance = nearest.distance - wallRadius;

  if (Math.abs(signedDistance) <= circle.radius) {
    return true;
  }
  if (!Number.isFinite(previousDistance)) {
    return false;
  }

  const previousSignedDistance = previousDistance - wallRadius;
  return (
    previousSignedDistance > circle.radius
    && signedDistance < circle.radius
  ) || (
    previousSignedDistance < -circle.radius
    && signedDistance > -circle.radius
  );
}

export function checkWorldBoundaryCollision(body, bounds, radiusOverride = null) {
  const halfWidth = getHalfWidth(body, radiusOverride);
  const halfHeight = getHalfHeight(body, radiusOverride);
  return body.x - halfWidth < bounds.left
    || body.x + halfWidth > bounds.right
    || body.y - halfHeight < bounds.top
    || body.y + halfHeight > bounds.bottom;
}

export function resolveWorldBoundaryCollision(
  body,
  bounds,
  restitution = 0,
  radiusOverride = null,
) {
  const halfWidth = getHalfWidth(body, radiusOverride);
  const halfHeight = getHalfHeight(body, radiusOverride);
  let collided = false;
  const minimumX = bounds.left + halfWidth;
  const maximumX = bounds.right - halfWidth;
  const minimumY = bounds.top + halfHeight;
  const maximumY = bounds.bottom - halfHeight;

  if (body.x < minimumX) {
    body.x = minimumX;
    if (getVelocity(body, "x") < 0) {
      setVelocity(body, "x", -getVelocity(body, "x") * restitution);
    }
    collided = true;
  } else if (body.x > maximumX) {
    body.x = maximumX;
    if (getVelocity(body, "x") > 0) {
      setVelocity(body, "x", -getVelocity(body, "x") * restitution);
    }
    collided = true;
  }
  if (body.y < minimumY) {
    body.y = minimumY;
    if (getVelocity(body, "y") < 0) {
      setVelocity(body, "y", -getVelocity(body, "y") * restitution);
    }
    collided = true;
  } else if (body.y > maximumY) {
    body.y = maximumY;
    if (getVelocity(body, "y") > 0) {
      setVelocity(body, "y", -getVelocity(body, "y") * restitution);
    }
    collided = true;
  }
  return collided;
}

export function resolveCircleToChannel(circle, config, radius = circle.radius) {
  const channel = getPlayableChannel(config);
  const { canvasHeight, canvasWidth } = config;
  CHANNEL_BOUNDS.top = channel[0][0] * canvasHeight;
  CHANNEL_BOUNDS.bottom = channel[channel.length - 1][0] * canvasHeight;
  circle.y = Math.max(
    CHANNEL_BOUNDS.top + radius,
    Math.min(circle.y, CHANNEL_BOUNDS.bottom - radius),
  );

  const topY = (circle.y - radius) / canvasHeight;
  const bottomY = (circle.y + radius) / canvasHeight;
  CHANNEL_BOUNDS.left = Math.max(
    channelEdgeAt(topY, 1, config),
    channelEdgeAt(bottomY, 1, config),
  ) * canvasWidth;
  CHANNEL_BOUNDS.right = Math.min(
    channelEdgeAt(topY, 2, config),
    channelEdgeAt(bottomY, 2, config),
  ) * canvasWidth;

  const previousX = circle.x;
  const previousY = circle.y;
  const collided = resolveWorldBoundaryCollision(circle, CHANNEL_BOUNDS, 0, radius);
  if (circle.x !== previousX) {
    stopAxisMotion(circle, "x");
  }
  if (circle.y !== previousY) {
    stopAxisMotion(circle, "y");
  }
  if (collided && Number.isFinite(circle.previousX)) {
    recordCollision(
      circle,
      "glacier",
      circle.x !== previousX ? circle.x : circle.previousX,
      circle.y !== previousY ? circle.y : circle.previousY,
    );
  }
  return collided;
}

export function resolveRectangleToChannel(rectangle, config) {
  const channel = getPlayableChannel(config);
  const { canvasHeight, canvasWidth } = config;
  const halfWidth = rectangle.collisionWidth / 2;
  const halfHeight = rectangle.collisionHeight / 2;
  const nextY = Math.max(
    channel[0][0] * canvasHeight + halfHeight,
    Math.min(
      rectangle.y,
      channel[channel.length - 1][0] * canvasHeight - halfHeight,
    ),
  );
  const leftEdge = Math.max(
    channelEdgeAt((nextY - halfHeight) / canvasHeight, 1, config),
    channelEdgeAt((nextY + halfHeight) / canvasHeight, 1, config),
  ) * canvasWidth;
  const rightEdge = Math.min(
    channelEdgeAt((nextY - halfHeight) / canvasHeight, 2, config),
    channelEdgeAt((nextY + halfHeight) / canvasHeight, 2, config),
  ) * canvasWidth;

  CHANNEL_BOUNDS.left = leftEdge;
  CHANNEL_BOUNDS.right = rightEdge;
  CHANNEL_BOUNDS.top = channel[0][0] * canvasHeight;
  CHANNEL_BOUNDS.bottom = channel[channel.length - 1][0] * canvasHeight;
  const collided = resolveWorldBoundaryCollision(rectangle, CHANNEL_BOUNDS, 0);
  if (rectangle.collisionBounds) {
    const halfWidth = rectangle.collisionWidth / 2;
    const halfHeight = rectangle.collisionHeight / 2;
    rectangle.collisionBounds.left = rectangle.x - halfWidth;
    rectangle.collisionBounds.right = rectangle.x + halfWidth;
    rectangle.collisionBounds.top = rectangle.y - halfHeight;
    rectangle.collisionBounds.bottom = rectangle.y + halfHeight;
  }
  rectangle.collisionDetected = collided;
  if (collided) {
    recordCollision(rectangle, "glacier", rectangle.x, rectangle.y);
  }
  return collided;
}

export function resolveCollision(bodyA, bodyB, options = DEFAULT_COLLISION_OPTIONS) {
  const isCircleA = Number.isFinite(bodyA.radius);
  const isCircleB = Number.isFinite(bodyB.radius);
  const restitution = options.restitution === undefined
    ? COLLISION_RESTITUTION
    : options.restitution;
  const inverseMassA = options.staticA
    ? 0
    : 1 / (bodyA.mass > 0 ? bodyA.mass : 1);
  const inverseMassB = options.staticB
    ? 0
    : 1 / (bodyB.mass > 0 ? bodyB.mass : 1);
  if (inverseMassA + inverseMassB === 0) {
    return false;
  }

  let normalX = 0;
  let normalY = 0;
  let penetration = 0;

  if (isCircleA && isCircleB) {
    const offsetX = bodyB.x - bodyA.x;
    const offsetY = bodyB.y - bodyA.y;
    const distance = Math.hypot(offsetX, offsetY);
    const combinedRadius = bodyA.radius + bodyB.radius;
    if (distance >= combinedRadius) {
      return false;
    }
    if (distance > 0.0001) {
      normalX = offsetX / distance;
      normalY = offsetY / distance;
    } else {
      normalX = 1;
    }
    penetration = combinedRadius - distance;
  } else if (isCircleA || isCircleB) {
    const circle = isCircleA ? bodyA : bodyB;
    const rectangle = rectangleEdges(isCircleA ? bodyB : bodyA);
    const closestX = Math.max(rectangle.left, Math.min(circle.x, rectangle.right));
    const closestY = Math.max(rectangle.top, Math.min(circle.y, rectangle.bottom));
    let offsetX = closestX - circle.x;
    let offsetY = closestY - circle.y;
    const distance = Math.hypot(offsetX, offsetY);
    if (distance >= circle.radius) {
      return false;
    }

    if (distance > 0.0001) {
      offsetX /= distance;
      offsetY /= distance;
      if (isCircleA) {
        normalX = offsetX;
        normalY = offsetY;
      } else {
        normalX = -offsetX;
        normalY = -offsetY;
      }
      penetration = circle.radius - distance;
    } else {
      const distances = [
        { distance: circle.x - rectangle.left, x: -1, y: 0 },
        { distance: rectangle.right - circle.x, x: 1, y: 0 },
        { distance: circle.y - rectangle.top, x: 0, y: -1 },
        { distance: rectangle.bottom - circle.y, x: 0, y: 1 },
      ];
      let nearest = distances[0];
      for (let index = 1; index < distances.length; index += 1) {
        if (distances[index].distance < nearest.distance) {
          nearest = distances[index];
        }
      }
      normalX = isCircleA ? -nearest.x : nearest.x;
      normalY = isCircleA ? -nearest.y : nearest.y;
      penetration = circle.radius + nearest.distance;
    }
  } else {
    const a = rectangleEdges(bodyA);
    const b = rectangleEdges(bodyB);
    const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (overlapX <= 0 || overlapY <= 0) {
      return false;
    }

    if (overlapX < overlapY) {
      normalX = bodyA.x <= bodyB.x ? 1 : -1;
      penetration = overlapX;
    } else {
      normalY = bodyA.y <= bodyB.y ? 1 : -1;
      penetration = overlapY;
    }
  }

  const correction = Math.max(0, penetration - 0.01)
    * POSITION_CORRECTION
    / (inverseMassA + inverseMassB);
  bodyA.x -= normalX * correction * inverseMassA;
  bodyA.y -= normalY * correction * inverseMassA;
  bodyB.x += normalX * correction * inverseMassB;
  bodyB.y += normalY * correction * inverseMassB;
  applyVelocityImpulse(
    bodyA,
    bodyB,
    normalX,
    normalY,
    restitution,
    inverseMassA,
    inverseMassB,
  );
  return true;
}

export function resolveTubeWallCollision(ion, tube) {
  if (ion.focusState === "ENTERING") {
    return false;
  }

  const nearest = findNearestTubePoint(
    ion.x,
    ion.y,
    tube,
    ion.tubeTarget,
  );
  const halfWidth = tube.width / 2;
  const safeDistance = Math.max(0, halfWidth - ion.radius);
  const previousDistance = ion.previousTubeDistance;
  const outerSide = ion.focusState !== "FOCUSED"
    && (Number.isFinite(previousDistance)
      ? previousDistance >= halfWidth
      : nearest.distance >= halfWidth);
  const targetDistance = outerSide ? halfWidth + ion.radius : safeDistance;
  const isPenetrating = outerSide
    ? nearest.distance < targetDistance
    : nearest.distance > targetDistance;
  const sweptContact = checkTubeWallCollision(ion, tube, previousDistance);
  if (!isPenetrating && !sweptContact) {
    return false;
  }

  let normalX;
  let normalY;
  if (nearest.distance > 0.0001) {
    normalX = (ion.x - nearest.x) / nearest.distance;
    normalY = (ion.y - nearest.y) / nearest.distance;
  } else {
    normalX = -nearest.tangentY;
    normalY = nearest.tangentX;
  }

  const previousX = ion.x;
  const previousY = ion.y;
  ion.x = nearest.x + normalX * targetDistance;
  ion.y = nearest.y + normalY * targetDistance;

  const normalVelocity = ion.vx * normalX + ion.vy * normalY;
  const movingIntoWall = outerSide ? normalVelocity < 0 : normalVelocity > 0;
  if (movingIntoWall) {
    const impulse = (1 + COLLISION_RESTITUTION) * normalVelocity;
    const impulseX = normalX * impulse;
    const impulseY = normalY * impulse;
    ion.vx -= impulseX;
    ion.vy -= impulseY;
    ion.magneticVelocity.x -= impulseX;
    ion.magneticVelocity.y -= impulseY;
    clampBodySpeed(ion);
  }

  if (
    Math.hypot(previousX - ion.x, previousY - ion.y) > 0.05
    || movingIntoWall
  ) {
    recordCollision(
      ion,
      "tube",
      nearest.x + normalX * halfWidth,
      nearest.y + normalY * halfWidth,
    );
  }
  return true;
}

function getObstacleShape(obstacle) {
  if (obstacle.active === false || obstacle.solid === false) {
    return null;
  }
  const shape = obstacle.collisionShape || obstacle;
  if (shape.type === "circle" && Number.isFinite(shape.radius)) {
    return shape;
  }
  if (
    shape.type === "rectangle"
    && Number.isFinite(shape.width)
    && Number.isFinite(shape.height)
  ) {
    return shape;
  }
  return null;
}

function resolveAgainstObstacles(body, obstacles, bodyIsStatic = false) {
  for (const obstacle of obstacles) {
    const shape = getObstacleShape(obstacle);
    if (!shape) {
      continue;
    }

    const collided = resolveCollision(body, shape, {
      staticA: bodyIsStatic,
      staticB: true,
      restitution: Number.isFinite(obstacle.restitution)
        ? obstacle.restitution
        : 0.05,
    });
    if (collided) {
      if (obstacle.collisionKind === "iceberg") {
        body.icebergCollisionThisFrame = true;
        body.icebergContactX = (body.x + shape.x) / 2;
        body.icebergContactY = (body.y + shape.y) / 2;
        body.icebergContactNormalX = body.x - shape.x;
        body.icebergContactNormalY = body.y - shape.y;
      }
      recordCollision(
        body,
        "obstacle",
        (body.x + shape.x) / 2,
        (body.y + shape.y) / 2,
      );
    }
  }
  if (body.collisionBounds) {
    const halfWidth = body.collisionWidth / 2;
    const halfHeight = body.collisionHeight / 2;
    body.collisionBounds.left = body.x - halfWidth;
    body.collisionBounds.right = body.x + halfWidth;
    body.collisionBounds.top = body.y - halfHeight;
    body.collisionBounds.bottom = body.y + halfHeight;
  }
}

function moveRectangleOutOfIcebergs(rectangle, obstacles, config) {
  const halfWidth = rectangle.collisionWidth / 2;
  const halfHeight = rectangle.collisionHeight / 2;
  for (const obstacle of obstacles) {
    const shape = getObstacleShape(obstacle);
    if (
      !shape
      || shape.type !== "circle"
      || !checkCircleRectangleCollision(shape, rectangle)
    ) {
      continue;
    }

    const clearance = shape.radius + 0.02;
    const candidates = [
      { x: shape.x - clearance - halfWidth, y: rectangle.y },
      { x: shape.x + clearance + halfWidth, y: rectangle.y },
      { x: rectangle.x, y: shape.y - clearance - halfHeight },
      { x: rectangle.x, y: shape.y + clearance + halfHeight },
    ];
    let best = null;
    let bestDistanceSquared = Infinity;

    for (const candidate of candidates) {
      const position = {
        ...rectangle,
        x: candidate.x,
        y: candidate.y,
        collisionBounds: {},
      };
      resolveRectangleToChannel(position, config);
      if (
        obstacles.some((other) => {
          const otherShape = getObstacleShape(other);
          return otherShape && checkCircleRectangleCollision(otherShape, position);
        })
      ) {
        continue;
      }

      const offsetX = position.x - rectangle.x;
      const offsetY = position.y - rectangle.y;
      const distanceSquared = offsetX * offsetX + offsetY * offsetY;
      if (distanceSquared < bestDistanceSquared) {
        best = position;
        bestDistanceSquared = distanceSquared;
      }
    }

    if (best) {
      rectangle.x = best.x;
      rectangle.y = best.y;
      rectangle.collisionBounds = best.collisionBounds;
    }
  }
}

export function updateCollisions(state, config, tube, deltaTime) {
  state.player.collisionFlash = Math.max(0, state.player.collisionFlash - deltaTime);
  state.player.icebergCollisionThisFrame = false;
  for (const ion of state.ions) {
    ion.icebergCollisionThisFrame = false;
  }

  const ions = state.ions;
  for (let first = 0; first < ions.length; first += 1) {
    const ionA = ions[first];
    if (!ionA.active) {
      continue;
    }

    for (let second = first + 1; second < ions.length; second += 1) {
      const ionB = ions[second];
      if (!ionB.active || !checkCircleCollision(ionA, ionB)) {
        continue;
      }
      const pointX = (ionA.x + ionB.x) / 2;
      const pointY = (ionA.y + ionB.y) / 2;
      if (resolveCollision(ionA, ionB)) {
        recordCollision(ionA, "ion", pointX, pointY);
        recordCollision(ionB, "ion", pointX, pointY);
      }
    }
  }

  for (const ion of ions) {
    if (!ion.active) {
      continue;
    }
    resolveAgainstObstacles(ion, state.icebergs);
    const beforeChannelX = ion.x;
    const beforeChannelY = ion.y;
    resolveCircleToChannel(ion, config, ion.radius);
    if (ion.x !== beforeChannelX) {
      stopAxisMotion(ion, "x");
    }
    if (ion.y !== beforeChannelY) {
      stopAxisMotion(ion, "y");
    }
    const beforeWorldX = ion.x;
    const beforeWorldY = ion.y;
    WORLD_BOUNDS.left = 0;
    WORLD_BOUNDS.right = config.canvasWidth;
    WORLD_BOUNDS.top = 0;
    WORLD_BOUNDS.bottom = config.canvasHeight;
    if (resolveWorldBoundaryCollision(ion, WORLD_BOUNDS, 0)) {
      recordCollision(ion, "world", beforeWorldX, beforeWorldY);
    }
    resolveTubeWallCollision(ion, tube);
  }

  resolveAgainstObstacles(state.player, state.icebergs, false);
  resolveRectangleToChannel(state.player, config);
  moveRectangleOutOfIcebergs(state.player, state.icebergs, config);
}
