export function drawIon(context, ion) {
  if (!ion.active) {
    return;
  }

  const pulse = 0.9 + Math.sin(ion.animationPhase) * 0.1;
  const glowRadius = ion.radius * 3.2 * pulse;
  const coreRadius = ion.radius * 0.68 * pulse;

  context.save();
  const glow = context.createRadialGradient(
    ion.x,
    ion.y,
    ion.radius * 0.12,
    ion.x,
    ion.y,
    glowRadius,
  );
  glow.addColorStop(0, `rgba(${ion.glowRgb}, 0.48)`);
  glow.addColorStop(0.45, `rgba(${ion.glowRgb}, 0.2)`);
  glow.addColorStop(1, `rgba(${ion.glowRgb}, 0)`);
  context.fillStyle = glow;
  context.beginPath();
  context.arc(ion.x, ion.y, glowRadius, 0, Math.PI * 2);
  context.fill();

  context.shadowColor = ion.color;
  context.shadowBlur = ion.radius * 1.6;
  context.fillStyle = ion.color;
  context.beginPath();
  context.arc(ion.x, ion.y, coreRadius, 0, Math.PI * 2);
  context.fill();

  context.shadowBlur = 0;
  context.strokeStyle = "#f4fbff";
  context.lineWidth = Math.max(1, ion.radius * 0.18);
  context.lineCap = "round";
  const markRadius = ion.radius * 0.42;
  context.beginPath();
  context.moveTo(ion.x - markRadius, ion.y);
  context.lineTo(ion.x + markRadius, ion.y);
  if (ion.charge === "positive") {
    context.moveTo(ion.x, ion.y - markRadius);
    context.lineTo(ion.x, ion.y + markRadius);
  }
  context.stroke();
  context.restore();
}
