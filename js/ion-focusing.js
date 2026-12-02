import { findNearestTubePoint } from "./energy-tube.js";

const FOCUS_STATES = new Set([
  "FREE",
  "APPROACHING",
  "ENTERING",
  "FOCUSED",
  "LOST",
]);

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function limitVector(vector, maximumMagnitude) {
  const magnitude = Math.hypot(vector.x, vector.y);
  if (magnitude > maximumMagnitude) {
    const scale = maximumMagnitude / magnitude;
    vector.x *= scale;
    vector.y *= scale;
  }
}

function magneticAlignment(ion, target, distance) {
  if (ion.magneticForceMagnitude <= 0) {
    return 0;
  }

  if (distance > 0.001) {
    const towardX = (target.x - ion.x) / distance;
    const towardY = (target.y - ion.y) / distance;
    return ion.magneticDirection.x * towardX + ion.magneticDirection.y * towardY;
  }

  return ion.magneticDirection.x * target.tangentX
    + ion.magneticDirection.y * target.tangentY;
}

function setFocusState(ion, nextState) {
  if (!FOCUS_STATES.has(nextState)) {
    throw new RangeError(`Unknown ion focusing state "${nextState}".`);
  }

  if (ion.focusState !== nextState) {
    ion.focusState = nextState;
    ion.focusStateTime = 0;
    if (nextState === "LOST") {
      ion.focusingAcceleration.x = 0;
      ion.focusingAcceleration.y = 0;
      ion.focusingVelocity.x = 0;
      ion.focusingVelocity.y = 0;
    }
  }
}

function applyTubeGuidance(ion, target, distance, config) {
  const desiredSpeed = Math.max(
    ion.speed * config.forwardSpeedRatio,
    config.minimumForwardSpeed,
  );
  ion.focusingAcceleration.x = (
    target.tangentX * desiredSpeed - ion.vx
  ) * config.tubeFollowingStrength;
  ion.focusingAcceleration.y = (
    target.tangentY * desiredSpeed - ion.vy
  ) * config.tubeFollowingStrength;
  if (distance > 0) {
    const centeringForce = Math.min(
      config.maximumTubeGuidanceAcceleration,
      distance * config.tubeCenteringStrength,
    );
    ion.focusingAcceleration.x += (
      (target.x - ion.x) / distance * centeringForce
    );
    ion.focusingAcceleration.y += (
      (target.y - ion.y) / distance * centeringForce
    );
  }
  limitVector(
    ion.focusingAcceleration,
    config.maximumTubeGuidanceAcceleration,
  );
}

export function resolveIonFocusingSettings(config, level) {
  const settings = config.ionFocusing.levels[level];
  if (!settings) {
    throw new RangeError(`Unknown ion-focusing preset "${level}".`);
  }
  return settings;
}

export function updateIonFocusing(ions, tube, config, deltaTime) {
  for (const ion of ions) {
    if (!ion.active) {
      continue;
    }

    ion.focusingAcceleration.x = 0;
    ion.focusingAcceleration.y = 0;
    const target = findNearestTubePoint(
      ion.x,
      ion.y,
      tube,
      ion.tubeTarget,
    );
    ion.tubeDistance = target.distance;
    ion.tubePathProgress = target.progress;

    const distance = target.distance;
    const tubeHalfWidth = tube.width / 2;
    const safeHalfWidth = Math.max(1, tubeHalfWidth - ion.radius);
    const insideTube = distance <= safeHalfWidth;
    const withinCaptureRange = distance <= config.captureRadius;
    const alignedForce = ion.magneticForceMagnitude >= config.minimumMagneticForce
      && magneticAlignment(ion, target, distance) >= config.minimumGuidanceAlignment;
    const inTubeGuidingForce = ion.magneticForceMagnitude >= config.minimumMagneticForce
      && Math.max(
        magneticAlignment(ion, target, distance),
        ion.magneticDirection.x * target.tangentX
          + ion.magneticDirection.y * target.tangentY,
      ) >= config.minimumGuidanceAlignment;

    ion.focusStateTime += deltaTime;
    if (ion.focusState === "FREE") {
      if (insideTube && inTubeGuidingForce) {
        ion.focusAttempted = true;
        setFocusState(ion, "ENTERING");
      } else if (withinCaptureRange && alignedForce) {
        ion.focusAttempted = true;
        setFocusState(ion, "APPROACHING");
      } else if (ion.pathProgress >= config.lostPathProgress) {
        setFocusState(ion, "LOST");
      }
    } else if (ion.focusState === "APPROACHING") {
      if (distance <= tubeHalfWidth + ion.radius && ion.focusAttempted) {
        setFocusState(ion, "ENTERING");
      } else if (
        distance > config.captureRadius * 1.35
        || ion.focusStateTime >= config.approachTimeout
        || ion.pathProgress >= config.lostPathProgress
      ) {
        setFocusState(ion, "LOST");
      } else if (withinCaptureRange && alignedForce) {
        const alignment = magneticAlignment(ion, target, distance);
        const alignmentStrength = clamp(
          (alignment - config.minimumGuidanceAlignment)
            / (1 - config.minimumGuidanceAlignment),
          0,
          1,
        );
        const proximityStrength = clamp(1 - distance / config.captureRadius, 0.12, 1);
        const guidance = config.approachAcceleration
          * alignmentStrength
          * proximityStrength;
        ion.focusingAcceleration.x = (target.x - ion.x) / distance * guidance;
        ion.focusingAcceleration.y = (target.y - ion.y) / distance * guidance;
      }
    } else if (ion.focusState === "ENTERING") {
      if (insideTube) {
        setFocusState(ion, "FOCUSED");
      } else if (
        distance > tubeHalfWidth + ion.radius
        || ion.focusStateTime >= config.approachTimeout
      ) {
        setFocusState(ion, "LOST");
      } else {
        applyTubeGuidance(ion, target, distance, config);
      }
    } else if (ion.focusState === "FOCUSED") {
      if (distance > safeHalfWidth + config.focusedBoundaryGrace) {
        setFocusState(ion, "LOST");
      } else {
        applyTubeGuidance(ion, target, distance, config);
      }
    }
  }
}
