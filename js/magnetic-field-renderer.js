function drawFieldLines(context, pole, config) {
  const north = pole.polarity === "North";
  context.strokeStyle = north ? "#69eaf1" : "#a5aaff";
  context.lineWidth = 1;
  context.globalAlpha = Math.min(0.68, pole.fieldOpacity * 3.2);

  for (let line = 0; line < config.lineCount; line += 1) {
    const scale = 0.38 + line * 0.19;
    const angle = pole.animationPhase * (line % 2 === 0 ? 1 : -0.72);
    context.beginPath();
    context.ellipse(
      pole.localX,
      pole.localY,
      pole.fieldRadius * scale,
      pole.fieldRadius * scale * 0.72,
      angle,
      0,
      Math.PI * 2,
    );
    context.stroke();
  }
}

export function drawMagneticField(context, pole, config) {
  if (!pole.active) {
    return;
  }

  const north = pole.polarity === "North";
  const color = north ? "71, 221, 236" : "123, 145, 255";
  const pulse = 0.9 + Math.sin(pole.animationPhase * 1.4) * 0.1;
  const gradient = context.createRadialGradient(
    pole.localX,
    pole.localY,
    pole.fieldRadius * 0.08,
    pole.localX,
    pole.localY,
    pole.fieldRadius,
  );
  gradient.addColorStop(0, `rgba(${color}, 0.68)`);
  gradient.addColorStop(0.58, `rgba(${color}, 0.28)`);
  gradient.addColorStop(1, `rgba(${color}, 0)`);

  context.save();
  context.globalAlpha = pole.fieldOpacity * pulse;
  context.fillStyle = gradient;
  context.beginPath();
  context.ellipse(
    pole.localX,
    pole.localY,
    pole.fieldRadius,
    pole.fieldRadius * 0.72,
    0,
    0,
    Math.PI * 2,
  );
  context.fill();
  drawFieldLines(context, pole, config);
  context.restore();
}
