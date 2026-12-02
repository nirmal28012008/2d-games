import {
  checkCircleCollision,
  pointSegmentDistanceSquared,
} from "./collision.js";
import { findNearestTubePoint, sampleTubePath } from "./energy-tube.js";

const TWO_PI = Math.PI * 2;
const INTERSECTION = { startDistance: 0, endDistance: 0 };
const DRAW_START = {};
const DRAW_END = {};
const DRAW_MARKER = {};

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function segmentCircleInterval(circle, start, end, radius, result) {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const lengthSquared = deltaX * deltaX + deltaY * deltaY;
  const projection = lengthSquared > 0
    ? clamp(
      ((circle.x - start.x) * deltaX + (circle.y - start.y) * deltaY)
        / lengthSquared,
      0,
      1,
    )
    : 0;
  const distanceSquared = pointSegmentDistanceSquared(
    circle.x,
    circle.y,
    start,
    end,
  );
  const radiusSquared = radius * radius;
  if (distanceSquared > radiusSquared) {
    return false;
  }

  const halfInterval = lengthSquared > 0
    ? Math.sqrt(Math.max(0, radiusSquared - distanceSquared) / lengthSquared)
    : 0;
  const intervalStart = Math.max(0, projection - halfInterval);
  const intervalEnd = Math.min(1, projection + halfInterval);
  if (intervalStart > intervalEnd) {
    return false;
  }

  result.startDistance = start.distance
    + (end.distance - start.distance) * intervalStart;
  result.endDistance = start.distance
    + (end.distance - start.distance) * intervalEnd;
  return true;
}

function segmentIntersectsIceberg(iceberg, tube, routeSegment, interval) {
  const circle = iceberg.collisionShape;
  const expandedRadius = circle.radius + tube.width / 2;
  let intersects = false;

  for (
    let pointIndex = routeSegment.startIndex + 1;
    pointIndex <= routeSegment.endIndex;
    pointIndex += 1
  ) {
    const start = tube.points[pointIndex - 1];
    const end = tube.points[pointIndex];
    if (
      segmentCircleInterval(
        circle,
        start,
        end,
        expandedRadius,
        interval,
      )
    ) {
      intersects = true;
      routeSegment.obstructionStartDistance = Math.min(
        routeSegment.obstructionStartDistance,
        interval.startDistance,
      );
      routeSegment.obstructionEndDistance = Math.max(
        routeSegment.obstructionEndDistance,
        interval.endDistance,
      );
    }
  }
  return intersects;
}

export function resolveRouteObstructionSettings(config, level) {
  const settings = config.routeObstruction.levels[level];
  if (!settings) {
    throw new RangeError(`Unknown route-obstruction preset "${level}".`);
  }
  return {
    ...config.routeObstruction,
    ...settings,
    maximumImpactParticles: config.icebergs.maximumImpactParticles,
  };
}

export function checkIcebergTubeIntersection(iceberg, tube) {
  if (!iceberg.active) {
    return false;
  }

  const circle = iceberg.collisionShape;
  const expandedRadius = circle.radius + tube.width / 2;
  const radiusSquared = expandedRadius * expandedRadius;
  for (let pointIndex = 1; pointIndex < tube.points.length; pointIndex += 1) {
    if (
      pointSegmentDistanceSquared(
        circle.x,
        circle.y,
        tube.points[pointIndex - 1],
        tube.points[pointIndex],
      ) <= radiusSquared
    ) {
      return true;
    }
  }
  return false;
}

export function detectRouteObstruction(icebergs, tube) {
  for (const segment of tube.routeSegments) {
    segment.obstructed = false;
    segment.blockerCount = 0;
    segment.obstructionStartDistance = Infinity;
    segment.obstructionEndDistance = -Infinity;
  }

  for (const iceberg of icebergs) {
    if (!iceberg.active) {
      continue;
    }
    for (const segment of tube.routeSegments) {
      if (segmentIntersectsIceberg(iceberg, tube, segment, INTERSECTION)) {
        segment.obstructed = true;
        segment.blockerCount += 1;
      }
    }
  }
  return tube.routeSegments;
}

export function getObstructedTubeSegments(tube) {
  return tube.routeSegments.filter((segment) => segment.obstructed);
}

export function updateRouteStatus(state, tube) {
  const routeStatus = state.routeStatus;
  let obstructedSegments = 0;
  for (const segment of tube.routeSegments) {
    if (segment.obstructed) {
      obstructedSegments += 1;
    }
  }

  let stalledIonCount = 0;
  for (const ion of state.ions) {
    if (ion.active && ion.routeState === "STALLED") {
      stalledIonCount += 1;
    }
  }

  routeStatus.totalSegments = tube.routeSegments.length;
  routeStatus.obstructedSegments = obstructedSegments;
  routeStatus.openSegments = routeStatus.totalSegments - obstructedSegments;
  routeStatus.stalledIonCount = stalledIonCount;
  routeStatus.status = obstructedSegments === 0
    ? "CLEAR"
    : routeStatus.openSegments === 0
      ? "BLOCKED"
      : "PARTIALLY BLOCKED";
  return routeStatus;
}

function resetIonRouteState(ion) {
  ion.routeState = "OPEN";
  ion.routeSpeedScale = 1;
  ion.stalledTubeSegment = -1;
  ion.stalledDuration = 0;
}

function repositionIonAtTubeDistance(ion, tube, pathDistance, nearest) {
  const lateralOffset = clamp(
    (ion.x - nearest.x) * -nearest.tangentY
      + (ion.y - nearest.y) * nearest.tangentX,
    -Math.max(0, tube.width / 2 - ion.radius),
    Math.max(0, tube.width / 2 - ion.radius),
  );
  sampleTubePath(tube, pathDistance, ion.routeCorrectionTarget);
  ion.x = ion.routeCorrectionTarget.x
    - ion.routeCorrectionTarget.tangentY * lateralOffset;
  ion.y = ion.routeCorrectionTarget.y
    + ion.routeCorrectionTarget.tangentX * lateralOffset;
}

export function updateIonRouteConstraint(ion, tube, settings, deltaTime) {
  if (
    ion.focusState !== "FOCUSED"
    && ion.focusState !== "ENTERING"
  ) {
    resetIonRouteState(ion);
    return false;
  }

  const nearest = findNearestTubePoint(
    ion.x,
    ion.y,
    tube,
    ion.routeTarget,
  );
  const currentDistance = nearest.pathDistance;
  let targetSegment = null;
  let targetStopDistance = 0;
  let nearestGap = Infinity;

  for (const segment of tube.routeSegments) {
    if (!segment.obstructed) {
      continue;
    }
    const tubeClearance = Math.max(0, tube.width / 2 - ion.radius);
    let entryDistance = segment.obstructionStartDistance + tubeClearance;
    let exitDistance = segment.obstructionEndDistance - tubeClearance;
    if (entryDistance > exitDistance) {
      entryDistance = (entryDistance + exitDistance) / 2;
      exitDistance = entryDistance;
    }
    if (currentDistance > exitDistance + settings.stopTriggerDistance) {
      continue;
    }

    const stopDistance = Math.max(
      segment.startDistance,
      entryDistance - settings.stopBuffer,
    );
    const gap = stopDistance - currentDistance;
    if (gap < nearestGap) {
      targetSegment = segment;
      targetStopDistance = stopDistance;
      nearestGap = gap;
    }
  }

  if (!targetSegment) {
    resetIonRouteState(ion);
    return false;
  }

  ion.stalledTubeSegment = targetSegment.index;
  if (nearestGap <= settings.stopTriggerDistance) {
    ion.routeState = "STALLED";
    ion.routeSpeedScale = 0;
    ion.stalledDuration += deltaTime;
    if (currentDistance > targetStopDistance) {
      repositionIonAtTubeDistance(
        ion,
        tube,
        targetStopDistance,
        nearest,
      );
    }
    return true;
  }

  ion.stalledDuration = 0;
  if (nearestGap <= settings.stallApproachDistance) {
    ion.routeState = "SLOWING";
    const approach = clamp(
      nearestGap / settings.stallApproachDistance,
      0,
      1,
    );
    ion.routeSpeedScale = approach * approach * (3 - 2 * approach);
  } else {
    ion.routeState = "OPEN";
    ion.routeSpeedScale = 1;
  }
  return false;
}

function spawnImpactParticles(state, body, settings, random) {
  const normalLength = Math.hypot(
    body.icebergContactNormalX,
    body.icebergContactNormalY,
  );
  const normalX = normalLength > 0.001
    ? body.icebergContactNormalX / normalLength
    : Math.cos(random() * TWO_PI);
  const normalY = normalLength > 0.001
    ? body.icebergContactNormalY / normalLength
    : Math.sin(random() * TWO_PI);
  const normalAngle = Math.atan2(normalY, normalX);

  for (let index = 0; index < settings.impactParticleCount; index += 1) {
    if (state.impactParticles.length >= settings.maximumImpactParticles) {
      state.impactParticles.shift();
    }
    const angle = normalAngle + (random() - 0.5) * 1.4;
    const speed = settings.minimumImpactSpeed
      + random() * (settings.maximumImpactSpeed - settings.minimumImpactSpeed);
    const isRigImpact = body === state.player;
    state.impactParticles.push({
      x: body.icebergContactX,
      y: body.icebergContactY,
      vx: isRigImpact && index === 0 ? 0 : Math.cos(angle) * speed,
      vy: isRigImpact && index === 0 ? 0 : Math.sin(angle) * speed,
      radius: 1 + random() * 1.5,
      length: 3 + random() * 4,
      rotation: angle,
      rotationSpeed: (random() - 0.5) * 7,
      kind: isRigImpact
        ? index === 0
          ? "splash"
          : "ice"
        : "ion",
      life: isRigImpact && index === 0
        ? settings.impactParticleLifetime * 1.35
        : settings.impactParticleLifetime,
      maximumLife: isRigImpact && index === 0
        ? settings.impactParticleLifetime * 1.35
        : settings.impactParticleLifetime,
    });
  }
}

function updateBodyImpact(state, body, settings, random, particleEffects) {
  if (
    particleEffects
    && body.icebergCollisionThisFrame
    && !body.wasTouchingIceberg
  ) {
    spawnImpactParticles(state, body, settings, random);
  }
  body.wasTouchingIceberg = body.icebergCollisionThisFrame;
}

export function updateIcebergImpactParticles(
  state,
  deltaTime,
  settings,
  random = Math.random,
  particleEffects = true,
) {
  updateBodyImpact(state, state.player, settings, random, particleEffects);
  for (const ion of state.ions) {
    updateBodyImpact(state, ion, settings, random, particleEffects);
  }
  if (!particleEffects) {
    state.impactParticles.length = 0;
    return;
  }

  for (let index = state.impactParticles.length - 1; index >= 0; index -= 1) {
    const particle = state.impactParticles[index];
    particle.x += particle.vx * deltaTime;
    particle.y += particle.vy * deltaTime;
    particle.rotation += particle.rotationSpeed * deltaTime;
    particle.vx *= Math.exp(-3.5 * deltaTime);
    particle.vy *= Math.exp(-3.5 * deltaTime);
    particle.life -= deltaTime;
    if (particle.life <= 0) {
      state.impactParticles.splice(index, 1);
    }
  }
}

export function drawIcebergImpactParticles(context, particles) {
  context.save();
  for (const particle of particles) {
    const alpha = clamp(particle.life / particle.maximumLife, 0, 1);
    context.globalAlpha = alpha;
    if (particle.kind === "splash") {
      const progress = 1 - alpha;
      context.strokeStyle = `rgba(150, 236, 244, ${alpha * 0.62})`;
      context.lineWidth = 1.4;
      context.beginPath();
      context.ellipse(
        particle.x,
        particle.y,
        3 + progress * 18,
        2 + progress * 5,
        0,
        0,
        TWO_PI,
      );
      context.stroke();
    } else if (particle.kind === "ice") {
      context.save();
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      context.fillStyle = "#dffaff";
      context.shadowColor = "#a8f4ff";
      context.shadowBlur = 5;
      context.beginPath();
      context.moveTo(-particle.length * 0.5, -particle.radius * 0.5);
      context.lineTo(particle.length * 0.5, 0);
      context.lineTo(-particle.length * 0.5, particle.radius * 0.5);
      context.closePath();
      context.fill();
      context.restore();
    } else {
      context.fillStyle = "#8ff9ff";
      context.shadowColor = "#58dcea";
      context.shadowBlur = 7;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, TWO_PI);
      context.fill();
    }
  }
  context.restore();
}

function traceTubeRange(context, tube, startDistance, endDistance) {
  sampleTubePath(tube, startDistance, DRAW_START);
  sampleTubePath(tube, endDistance, DRAW_END);
  context.beginPath();
  context.moveTo(DRAW_START.x, DRAW_START.y);
  for (const point of tube.points) {
    if (point.distance > startDistance && point.distance < endDistance) {
      context.lineTo(point.x, point.y);
    }
  }
  context.lineTo(DRAW_END.x, DRAW_END.y);
}

export function drawRouteObstructions(context, tube, time) {
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.globalAlpha = 0.82 + 0.12 * Math.sin(time * 4);
  for (const segment of tube.routeSegments) {
    if (!segment.obstructed) {
      continue;
    }

    traceTubeRange(
      context,
      tube,
      segment.obstructionStartDistance,
      segment.obstructionEndDistance,
    );
    context.strokeStyle = "rgba(255, 91, 56, 0.88)";
    context.lineWidth = tube.width + 3;
    context.shadowColor = "#ff563f";
    context.shadowBlur = 17;
    context.stroke();

    traceTubeRange(
      context,
      tube,
      segment.obstructionStartDistance,
      segment.obstructionEndDistance,
    );
    context.strokeStyle = "rgba(255, 171, 91, 0.9)";
    context.lineWidth = Math.max(4, tube.width * 0.28);
    context.shadowBlur = 0;
    context.stroke();

    const markerDistance = (
      segment.obstructionStartDistance + segment.obstructionEndDistance
    ) / 2;
    sampleTubePath(tube, markerDistance, DRAW_MARKER);
    context.fillStyle = "rgba(39, 19, 20, 0.94)";
    context.strokeStyle = "#ff9a61";
    context.lineWidth = 2;
    context.shadowColor = "#ff563f";
    context.shadowBlur = 12;
    context.beginPath();
    context.arc(DRAW_MARKER.x, DRAW_MARKER.y, 8, 0, TWO_PI);
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = "#fff1df";
    context.font = "700 11px Segoe UI, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("!", DRAW_MARKER.x, DRAW_MARKER.y + 0.5);
  }
  context.restore();
}
