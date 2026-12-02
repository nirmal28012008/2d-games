export function drawIon(context, ion, particleEffects = true) {
  if (!ion.active) {
    return;
  }

  const pulse = 0.9 + Math.sin(ion.animationPhase) * 0.1;
  const focusBoost = ion.focusState === "FOCUSED"
    ? 1.28
    : ion.focusState === "ENTERING"
      ? 1.12
      : 1;
  const glowRadius = ion.radius * 3.2 * pulse * focusBoost;
  const coreRadius = ion.radius * 0.68 * pulse;

  context.save();
  context.lineCap = "round";
  if (ion.focusState === "APPROACHING" && ion.tubeTarget) {
    context.globalAlpha = 0.4;
    context.setLineDash([3, 5]);
    context.strokeStyle = "#b7fbff";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(ion.x, ion.y);
    context.lineTo(ion.tubeTarget.x, ion.tubeTarget.y);
    context.stroke();
    context.setLineDash([]);
  }

  if (particleEffects) {
    context.strokeStyle = ion.color;
    for (let step = 0; step < ion.trail.length - 1; step += 1) {
      const olderIndex = (ion.trailIndex + step) % ion.trail.length;
      const newerIndex = (olderIndex + 1) % ion.trail.length;
      const older = ion.trail[olderIndex];
      const newer = ion.trail[newerIndex];
      const focusTrailBoost = ion.focusState === "FOCUSED" ? 0.22 : 0;
      const lostTrailOpacity = ion.focusState === "LOST" ? 0.55 : 1;
      context.globalAlpha = (step + 1) / ion.trail.length
        * (0.28 + ion.magneticEffect * 0.2 + focusTrailBoost)
        * lostTrailOpacity;
      context.lineWidth = ion.radius * (
        0.3 - step / ion.trail.length * 0.2 + ion.magneticEffect * 0.08
      );
      context.beginPath();
      context.moveTo(older.x, older.y);
      context.lineTo(newer.x, newer.y);
      context.stroke();
    }
  }

  context.globalAlpha = 1;
  context.translate(ion.x, ion.y);
  context.rotate(ion.rotation + Math.sin(ion.animationPhase * 0.6) * 0.08);
  const glow = context.createRadialGradient(
    0,
    0,
    ion.radius * 0.12,
    0,
    0,
    glowRadius,
  );
  glow.addColorStop(0, `rgba(${ion.glowRgb}, ${ion.focusState === "FOCUSED" ? 0.62 : 0.48})`);
  glow.addColorStop(0.45, `rgba(${ion.glowRgb}, ${ion.focusState === "FOCUSED" ? 0.27 : 0.2})`);
  glow.addColorStop(1, `rgba(${ion.glowRgb}, 0)`);
  context.fillStyle = glow;
  context.beginPath();
  context.arc(0, 0, glowRadius, 0, Math.PI * 2);
  context.fill();

  context.shadowColor = ion.color;
  context.shadowBlur = ion.radius * (ion.focusState === "FOCUSED" ? 2.2 : 1.6);
  context.fillStyle = ion.color;
  context.beginPath();
  context.arc(0, 0, coreRadius, 0, Math.PI * 2);
  context.fill();

  if (ion.inMagneticField) {
    context.globalAlpha = 0.2 + ion.magneticEffect * 0.4;
    context.strokeStyle = "#d9fbff";
    context.lineWidth = 1;
    context.beginPath();
    context.arc(0, 0, coreRadius + 2 + ion.magneticEffect * 2, 0, Math.PI * 2);
    context.stroke();
  }

  if (ion.focusState === "APPROACHING") {
    context.globalAlpha = 0.82;
    context.setLineDash([2, 3]);
    context.strokeStyle = "#d6fbff";
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(0, 0, coreRadius + 5, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
  } else if (ion.focusState === "ENTERING") {
    context.globalAlpha = 0.95;
    context.strokeStyle = "#f0ffff";
    context.lineWidth = 1.8;
    context.shadowColor = "#81f7ff";
    context.shadowBlur = 9;
    context.beginPath();
    context.arc(0, 0, coreRadius + 5, 0, Math.PI * 2);
    context.stroke();
  } else if (ion.focusState === "FOCUSED") {
    context.globalAlpha = 0.82;
    context.strokeStyle = "#b3fbff";
    context.lineWidth = 1.4;
    context.shadowColor = "#8ff9ff";
    context.shadowBlur = 9;
    context.beginPath();
    context.arc(0, 0, coreRadius + 4, 0, Math.PI * 2);
    context.stroke();
  } else if (ion.focusState === "LOST") {
    context.globalAlpha = 0.78;
    context.setLineDash([3, 3]);
    context.strokeStyle = "#ff9299";
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(0, 0, coreRadius + 4, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
  }

  if (ion.routeState === "STALLED") {
    context.globalAlpha = 0.62 + 0.24 * Math.sin(ion.animationPhase * 1.4);
    context.setLineDash([3, 3]);
    context.strokeStyle = "#ffad68";
    context.lineWidth = 1.8;
    context.beginPath();
    context.arc(0, 0, coreRadius + 8, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
  } else if (ion.routeState === "SLOWING") {
    context.globalAlpha = 0.46;
    context.setLineDash([2, 4]);
    context.strokeStyle = "#ffd08b";
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(0, 0, coreRadius + 6, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
  }

  if (
    particleEffects
    && (ion.focusState === "ENTERING" || ion.focusState === "FOCUSED")
  ) {
    const sparkCount = ion.focusState === "FOCUSED" ? 4 : 3;
    context.fillStyle = "#eaffff";
    context.shadowColor = "#8ff9ff";
    context.shadowBlur = 6;
    for (let spark = 0; spark < sparkCount; spark += 1) {
      const angle = ion.animationPhase * 0.72 + spark * Math.PI * 2 / sparkCount;
      const orbit = coreRadius + 4 + Math.sin(
        ion.animationPhase * 1.3 + spark,
      ) * 1.5;
      context.globalAlpha = ion.focusState === "FOCUSED" ? 0.72 : 0.52;
      context.beginPath();
      context.arc(
        Math.cos(angle) * orbit,
        Math.sin(angle) * orbit,
        ion.radius * 0.1,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  } else if (
    particleEffects
    && ion.focusState === "LOST"
    && ion.focusStateTime < 0.7
  ) {
    const dissipation = ion.focusStateTime / 0.7;
    context.fillStyle = "#ffd1d6";
    for (let shard = 0; shard < 5; shard += 1) {
      const angle = shard * Math.PI * 2 / 5 + ion.animationPhase * 0.3;
      const distance = ion.radius * (0.5 + dissipation * 1.8);
      context.globalAlpha = 1 - dissipation;
      context.fillRect(
        Math.cos(angle) * distance,
        Math.sin(angle) * distance,
        Math.max(1, ion.radius * 0.1),
        Math.max(1, ion.radius * 0.1),
      );
    }
  }

  if (ion.collisionFlash > 0) {
    const strength = Math.min(1, ion.collisionFlash / 0.18);
    const flashRadius = coreRadius + 5 + (1 - strength) * 4;
    const flashColor = ion.collisionType === "tube" ? "#a4fcff" : "#fff3b0";
    context.globalAlpha = strength;
    context.strokeStyle = flashColor;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(0, 0, flashRadius, 0, Math.PI * 2);
    context.stroke();

    if (particleEffects && ion.collisionType === "ion") {
      const offsetX = ion.collisionPointX - ion.x;
      const offsetY = ion.collisionPointY - ion.y;
      context.fillStyle = "#fff4c2";
      for (let spark = 0; spark < 4; spark += 1) {
        const angle = ion.animationPhase + spark * Math.PI / 2;
        const distance = 4 + (1 - strength) * 5;
        context.beginPath();
        context.arc(
          offsetX + Math.cos(angle) * distance,
          offsetY + Math.sin(angle) * distance,
          1.2 * strength,
          0,
          Math.PI * 2,
        );
        context.fill();
      }
    }
  }

  context.globalAlpha = 1;
  context.shadowBlur = 0;
  context.strokeStyle = "#f4fbff";
  context.lineWidth = Math.max(1, ion.radius * 0.18);
  const markRadius = ion.radius * 0.42;
  context.beginPath();
  context.moveTo(-markRadius, 0);
  context.lineTo(markRadius, 0);
  if (ion.charge === "positive") {
    context.moveTo(0, -markRadius);
    context.lineTo(0, markRadius);
  }
  context.stroke();
  context.restore();
}
