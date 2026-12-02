export function drawMagneticDebug(context, ions, config) {
  context.save();
  context.font = "12px Segoe UI, sans-serif";
  context.textBaseline = "bottom";
  let labelIndex = 0;

  for (const ion of ions) {
    if (!ion.active) {
      continue;
    }

    const forceRatio = config.maximumMagneticForce > 0
      ? Math.min(1, ion.magneticForceMagnitude / config.maximumMagneticForce)
      : 0;
    if (ion.magneticForceMagnitude > 0.01) {
      const arrowLength = 14 + forceRatio * 22;
      const endX = ion.x + ion.magneticDirection.x * arrowLength;
      const endY = ion.y + ion.magneticDirection.y * arrowLength;
      const arrowAngle = Math.atan2(endY - ion.y, endX - ion.x);
      const arrowHead = 4;

      context.strokeStyle = "#fff0a8";
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(ion.x, ion.y);
      context.lineTo(endX, endY);
      context.lineTo(
        endX - arrowHead * Math.cos(arrowAngle - Math.PI / 6),
        endY - arrowHead * Math.sin(arrowAngle - Math.PI / 6),
      );
      context.moveTo(endX, endY);
      context.lineTo(
        endX - arrowHead * Math.cos(arrowAngle + Math.PI / 6),
        endY - arrowHead * Math.sin(arrowAngle + Math.PI / 6),
      );
      context.stroke();
    }

    const distance = Number.isFinite(ion.nearestPoleDistance)
      ? `${Math.round(ion.nearestPoleDistance)}px`
      : "--";
    const label = `${ion.nearestPoleName}  ${ion.magneticForceMagnitude.toFixed(1)} px/s2  d:${distance}`;
    const labelRow = labelIndex % 3;
    labelIndex += 1;
    const labelX = ion.x + ion.radius + 5 + labelRow * 7;
    const labelY = ion.y - ion.radius - 3 - labelRow * 13;
    const labelWidth = context.measureText(label).width + 8;

    context.fillStyle = "rgba(3, 15, 25, 0.82)";
    context.fillRect(labelX, labelY - 13, labelWidth, 15);
    context.fillStyle = "#e9f8ff";
    context.fillText(label, labelX + 4, labelY);
  }

  context.restore();
}
