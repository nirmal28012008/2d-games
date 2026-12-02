function formatRate(value) {
  return `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(2)}/s`;
}

function drawLine(context, label, value, y, color = "#c8e8f4") {
  context.fillStyle = "#8eaebe";
  context.fillText(label, 30, y);
  context.fillStyle = color;
  context.textAlign = "right";
  context.fillText(value, 286, y);
  context.textAlign = "left";
}

export function drawPressureDebug(context, state, config) {
  const { pressure, maxPressure, pressureBreakdown: breakdown } = state;
  const x = 16;
  const y = config.canvasHeight - 206;
  const width = 300;
  const height = 190;

  context.save();
  context.fillStyle = "rgba(3, 17, 29, 0.88)";
  context.strokeStyle = "rgba(119, 207, 226, 0.58)";
  context.lineWidth = 1;
  context.fillRect(x, y, width, height);
  context.strokeRect(x, y, width, height);

  context.font = "600 11px Segoe UI, sans-serif";
  context.textBaseline = "top";
  context.fillStyle = "#a9f3ff";
  context.fillText("CENTRAL PRESSURE DEBUG", 30, y + 12);

  context.font = "11px Segoe UI, sans-serif";
  drawLine(
    context,
    `Unfocused ions (${breakdown.unfocusedCount})`,
    formatRate(breakdown.unfocusedIons),
    y + 34,
    "#f4ce91",
  );
  drawLine(
    context,
    `Lost ions (${breakdown.lostCount})`,
    formatRate(breakdown.lostIons),
    y + 50,
    "#ff9b9b",
  );
  drawLine(
    context,
    "Magnetic instability",
    formatRate(breakdown.magneticInstability),
    y + 66,
    "#e3b8ff",
  );
  drawLine(
    context,
    "Tube congestion",
    formatRate(breakdown.tubeCongestion),
    y + 82,
    "#90e5dd",
  );
  drawLine(
    context,
    `Stalled ions (${breakdown.stalledIonCount})`,
    formatRate(breakdown.stalledIons),
    y + 114,
    "#ffb56e",
  );
  drawLine(
    context,
    `Blocked segments (${breakdown.obstructedTubeSegments})`,
    formatRate(breakdown.routeObstruction),
    y + 130,
    "#ff8c70",
  );
  drawLine(
    context,
    `Focused recovery (${breakdown.focusedCount})`,
    formatRate(-breakdown.focusingRecovery),
    y + 146,
    "#9febaa",
  );
  drawLine(
    context,
    "Total recovery",
    formatRate(-breakdown.recovery),
    y + 162,
    "#9febaa",
  );

  context.fillStyle = "#f4fbff";
  context.font = "600 12px Segoe UI, sans-serif";
  context.fillText("CURRENT PRESSURE", 30, y + 178);
  context.textAlign = "right";
  context.fillText(`${pressure.toFixed(1)} / ${maxPressure.toFixed(0)}`, 286, y + 178);
  context.restore();
}
