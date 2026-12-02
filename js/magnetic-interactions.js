function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function calculateMagneticForces(ions, player, config) {
  const cosine = Math.cos(player.rotation);
  const sine = Math.sin(player.rotation);

  for (const pole of player.poles) {
    pole.worldX = player.x + pole.localX * cosine - pole.localY * sine;
    pole.worldY = player.y + pole.localX * sine + pole.localY * cosine;
  }

  for (const ion of ions) {
    if (!ion.active) {
      continue;
    }

    let totalX = 0;
    let totalY = 0;
    let totalContribution = 0;
    let nearestDistance = Infinity;
    let nearestPole = null;
    let inMagneticField = false;
    const ionCharge = ion.charge === "positive" ? 1 : -1;

    for (const pole of player.poles) {
      if (!pole.active) {
        continue;
      }

      const offsetX = ion.x - pole.worldX;
      const offsetY = ion.y - pole.worldY;
      const distance = Math.hypot(offsetX, offsetY);

      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestPole = pole;
      }

      const strengthRatio = clamp(
        pole.strength / config.maximumPoleStrength,
        0,
        1,
      );
      const influenceRadius = Math.min(config.magneticInfluenceRadius, pole.fieldRadius);
      if (
        strengthRatio === 0
        || influenceRadius <= 0
        || distance >= influenceRadius
      ) {
        continue;
      }

      inMagneticField = true;
      const normalizedDistance = distance / influenceRadius;
      const falloff = (1 - normalizedDistance) * (1 - normalizedDistance);
      const safeDistance = Math.max(distance, config.minimumForceDistance);
      const force = config.magneticForceMultiplier
        * strengthRatio
        * falloff
        / (safeDistance * safeDistance);
      const polarity = pole.polarity === "North" ? 1 : -1;
      const forceDirection = ionCharge * polarity;

      if (distance > 0) {
        totalX += offsetX / distance * forceDirection * force;
        totalY += offsetY / distance * forceDirection * force;
      }
      totalContribution += force;
    }

    let forceMagnitude = Math.hypot(totalX, totalY);
    if (forceMagnitude > config.maximumMagneticForce) {
      const forceScale = config.maximumMagneticForce / forceMagnitude;
      totalX *= forceScale;
      totalY *= forceScale;
      forceMagnitude = config.maximumMagneticForce;
    }

    ion.magneticAcceleration.x = totalX;
    ion.magneticAcceleration.y = totalY;
    ion.magneticForceMagnitude = forceMagnitude;
    ion.magneticEffect = config.maximumMagneticForce > 0
      ? clamp(totalContribution / config.maximumMagneticForce, 0, 1)
      : 0;
    ion.magneticDirection.x = forceMagnitude > 0 ? totalX / forceMagnitude : 0;
    ion.magneticDirection.y = forceMagnitude > 0 ? totalY / forceMagnitude : 0;
    ion.inMagneticField = inMagneticField;
    ion.nearestPoleId = nearestPole ? nearestPole.id : null;
    ion.nearestPoleName = nearestPole ? nearestPole.name : "None";
    ion.nearestPoleDistance = nearestPole ? nearestDistance : Infinity;
  }
}
