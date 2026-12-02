import { findNearestTubePoint } from "./energy-tube.js";

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function resolveCentralPressureSettings(config, level) {
  const settings = config.centralPressure.levels[level];
  if (!settings) {
    throw new RangeError(`Unknown central-pressure preset "${level}".`);
  }
  return settings;
}

export function calculateIonPressure(ions, tube, settings, breakdown) {
  let unfocusedPressure = 0;
  let lostPressure = 0;
  let unfocusedCount = 0;
  let lostCount = 0;
  const safeTubeRadius = tube.width / 2;

  for (const ion of ions) {
    if (!ion.active) {
      continue;
    }

    if (ion.focusState === "LOST") {
      lostCount += 1;
      lostPressure += settings.pressurePerLostIon;
      continue;
    }

    const nearest = findNearestTubePoint(
      ion.x,
      ion.y,
      tube,
      ion.tubeTarget || (ion.tubeTarget = {}),
    );
    const insideTube = nearest.distance <= Math.max(0, safeTubeRadius - ion.radius);
    if (!insideTube) {
      const distanceRatio = clamp(
        (nearest.distance - safeTubeRadius) / settings.distanceReference,
        0,
        1,
      );
      unfocusedCount += 1;
      unfocusedPressure += settings.pressurePerUnfocusedIon
        * (1 + distanceRatio * settings.distancePressureMultiplier);
    }
  }

  breakdown.unfocusedCount = unfocusedCount;
  breakdown.lostCount = lostCount;
  breakdown.unfocusedIons = unfocusedPressure;
  breakdown.lostIons = lostPressure;
  return unfocusedPressure + lostPressure;
}

export function calculateMagneticInstability(
  ions,
  poles,
  deltaTime,
  settings,
  maximumMagneticForce,
  breakdown,
) {
  let northStrength = 0;
  let southStrength = 0;
  for (const pole of poles) {
    if (!pole.active) {
      continue;
    }
    if (pole.polarity === "North") {
      northStrength += pole.strength;
    } else {
      southStrength += pole.strength;
    }
  }

  const totalStrength = northStrength + southStrength;
  const poleImbalance = totalStrength > 0
    ? Math.abs(northStrength - southStrength) / totalStrength
    : 0;
  let ionInstabilityTotal = 0;
  let ionCount = 0;

  for (const ion of ions) {
    if (!ion.active) {
      continue;
    }

    if (!ion.pressureHistory) {
      ion.pressureHistory = {
        forceMagnitude: 0,
        velocityX: 0,
        velocityY: 0,
        hasSample: false,
      };
    }
    const history = ion.pressureHistory;
    const velocityX = ion.vx || 0;
    const velocityY = ion.vy || 0;
    const speed = Math.hypot(velocityX, velocityY);
    let forceChangeInstability = 0;
    let turnInstability = 0;

    if (history.hasSample && deltaTime > 0) {
      const forceChangeRate = Math.abs(
        ion.magneticForceMagnitude - history.forceMagnitude,
      ) / deltaTime;
      forceChangeInstability = clamp(
        forceChangeRate / settings.forceChangeRateThreshold,
        0,
        1,
      );

      const previousSpeed = Math.hypot(history.velocityX, history.velocityY);
      if (speed > 5 && previousSpeed > 5) {
        const directionDot = clamp(
          (
            velocityX * history.velocityX
            + velocityY * history.velocityY
          ) / (speed * previousSpeed),
          -1,
          1,
        );
        const turnRate = Math.acos(directionDot) / deltaTime;
        turnInstability = clamp(
          turnRate / settings.unstableTurnRateThreshold,
          0,
          1,
        );
      }
    }

    const totalPoleContribution = Math.max(
      0,
      ion.magneticEffect * maximumMagneticForce,
    );
    const cancellationInstability = totalPoleContribution > 0.01
      ? clamp(
        1 - ion.magneticForceMagnitude / totalPoleContribution,
        0,
        1,
      )
      : 0;
    ion.pressureTurnInstability = turnInstability;
    ionInstabilityTotal += (
      forceChangeInstability * settings.forceChangeWeight
      + cancellationInstability * settings.cancellationWeight
      + turnInstability * settings.turnWeight
    );
    ionCount += 1;

    history.forceMagnitude = ion.magneticForceMagnitude;
    history.velocityX = velocityX;
    history.velocityY = velocityY;
    history.hasSample = true;
  }

  const averageIonInstability = ionCount > 0
    ? ionInstabilityTotal / ionCount
    : 0;
  const instabilityIndex = clamp(
    averageIonInstability * (1 - settings.poleImbalanceWeight)
      + poleImbalance * settings.poleImbalanceWeight,
    0,
    1,
  );
  const contribution = instabilityIndex * settings.magneticInstabilityMultiplier;
  breakdown.magneticInstabilityIndex = instabilityIndex;
  breakdown.magneticInstability = contribution;
  return contribution;
}

export function calculateTubeCongestion(ions, tube, settings, breakdown) {
  const proximityLimit = tube.width * settings.congestionDistanceMultiplier;
  const proximityLimitSquared = proximityLimit * proximityLimit;
  let congestion = 0;

  for (const ion of ions) {
    ion.pressureInsideTube = false;
    if (!ion.active) {
      continue;
    }
    const nearest = findNearestTubePoint(
      ion.x,
      ion.y,
      tube,
      ion.tubeTarget || (ion.tubeTarget = {}),
    );
    ion.pressureInsideTube = nearest.distance
      <= Math.max(0, tube.width / 2 - ion.radius);
  }

  for (let first = 0; first < ions.length; first += 1) {
    const ionA = ions[first];
    if (!ionA.active || !ionA.pressureInsideTube) {
      continue;
    }
    for (let second = first + 1; second < ions.length; second += 1) {
      const ionB = ions[second];
      if (!ionB.active || !ionB.pressureInsideTube) {
        continue;
      }
      const offsetX = ionB.x - ionA.x;
      const offsetY = ionB.y - ionA.y;
      const distanceSquared = offsetX * offsetX + offsetY * offsetY;
      if (distanceSquared < proximityLimitSquared) {
        congestion += 1 - Math.sqrt(distanceSquared) / proximityLimit;
      }
    }
  }

  const congestionIndex = clamp(
    congestion / settings.congestionPairSaturation,
    0,
    1,
  );
  const contribution = congestionIndex * settings.tubeCongestionMultiplier;
  breakdown.congestionIndex = congestionIndex;
  breakdown.tubeCongestion = contribution;
  return contribution;
}

export function calculateFocusingPressure(ions, tube, settings, breakdown) {
  let focusedCount = 0;
  let smoothnessTotal = 0;

  for (const ion of ions) {
    if (!ion.active || ion.focusState !== "FOCUSED") {
      continue;
    }
    const nearest = findNearestTubePoint(
      ion.x,
      ion.y,
      tube,
      ion.tubeTarget || (ion.tubeTarget = {}),
    );
    if (nearest.distance > Math.max(0, tube.width / 2 - ion.radius)) {
      continue;
    }
    focusedCount += 1;
    smoothnessTotal += 1 - clamp(ion.pressureTurnInstability || 0, 0, 1);
  }

  const averageSmoothness = focusedCount > 0
    ? smoothnessTotal / focusedCount
    : 0;
  const recovery = focusedCount
    * settings.focusedRecoveryPerIon
    * averageSmoothness;
  breakdown.focusedCount = focusedCount;
  breakdown.focusingRecovery = recovery;
  return recovery;
}

export function calculateRouteObstructionPressure(
  ions,
  routeStatus,
  settings,
  breakdown,
) {
  let stalledIonCount = 0;
  for (const ion of ions) {
    if (ion.active && ion.routeState === "STALLED") {
      stalledIonCount += 1;
    }
  }

  const obstructedTubeSegments = routeStatus.obstructedSegments;
  const stalledPressure = stalledIonCount * settings.pressurePerStalledIon;
  const routePressure = (
    obstructedTubeSegments * settings.pressurePerObstructedTubeSegment
  );
  breakdown.stalledIonCount = stalledIonCount;
  breakdown.stalledIons = stalledPressure;
  breakdown.obstructedTubeSegments = obstructedTubeSegments;
  breakdown.routeObstruction = routePressure;
  return stalledPressure + routePressure;
}

export function updateCentralPressure(
  state,
  tube,
  deltaTime,
  settings,
  maximumMagneticForce,
) {
  const breakdown = state.pressureBreakdown;
  calculateIonPressure(state.ions, tube, settings, breakdown);
  calculateMagneticInstability(
    state.ions,
    state.player.poles,
    deltaTime,
    settings,
    maximumMagneticForce,
    breakdown,
  );
  calculateTubeCongestion(state.ions, tube, settings, breakdown);
  calculateFocusingPressure(state.ions, tube, settings, breakdown);
  calculateRouteObstructionPressure(
    state.ions,
    state.routeStatus,
    settings,
    breakdown,
  );

  breakdown.stableFieldRecovery = settings.stableFieldRecoveryRate
    * (1 - breakdown.magneticInstabilityIndex);
  breakdown.recovery = Math.min(
    settings.maximumPressureRecoveryRate,
    settings.pressureRecoveryRate
      + breakdown.stableFieldRecovery
      + breakdown.focusingRecovery,
  );

  if (deltaTime > 0) {
    const pressureIncreaseRate = breakdown.unfocusedIons
      + breakdown.lostIons
      + breakdown.magneticInstability
      + breakdown.tubeCongestion;
    const totalPressureIncreaseRate = pressureIncreaseRate
      + breakdown.stalledIons
      + breakdown.routeObstruction;
    const netPressureRate = clamp(
      totalPressureIncreaseRate - breakdown.recovery,
      -breakdown.recovery,
      settings.maximumPressureRiseRate,
    );
    state.pressure = clamp(
      state.pressure + netPressureRate * deltaTime,
      0,
      state.maxPressure,
    );
  }
}
