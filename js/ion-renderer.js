export function drawIon(context, ion) {
  if (!ion.active) {
    return;
  }

  const pulse = 0.9 + Math.sin(ion.animationPhase) * 0.1;
  const glowRadius = ion.radius * 3.2 * pulse;
  const coreRadius = ion.radius * 0.68 * pulse;

  context.save();
  context.lineCap = "round";
  context.strokeStyle = ion.color;
  for (let step = 0; step < ion.trail.length - 1; step += 1) {
    const olderIndex = (ion.trailIndex + step) % ion.trail.length;
    const newerIndex = (olderIndex + 1) % ion.trail.length;
    const older = ion.trail[olderIndex];
    const newer = ion.trail[newerIndex];
    context.globalAlpha = (step + 1) / ion.trail.length
      * (0.28 + ion.magneticEffect * 0.2);
    context.lineWidth = ion.radius * (
      0.3 - step / ion.trail.length * 0.2 + ion.magneticEffect * 0.08
    );
    context.beginPath();
    context.moveTo(older.x, older.y);
    context.lineTo(newer.x, newer.y);
    context.stroke();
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
  glow.addColorStop(0, `rgba(${ion.glowRgb}, 0.48)`);
  glow.addColorStop(0.45, `rgba(${ion.glowRgb}, 0.2)`);
  glow.addColorStop(1, `rgba(${ion.glowRgb}, 0)`);
  context.fillStyle = glow;
  context.beginPath();
  context.arc(0, 0, glowRadius, 0, Math.PI * 2);
  context.fill();

  context.shadowColor = ion.color;
  context.shadowBlur = ion.radius * 1.6;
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
