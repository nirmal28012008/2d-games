function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function catmullRom(p0, p1, p2, p3, amount, axis) {
  const amountSquared = amount * amount;
  const amountCubed = amountSquared * amount;
  return 0.5 * (
    2 * p1[axis]
    + (-p0[axis] + p2[axis]) * amount
    + (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * amountSquared
    + (-p0[axis] + 3 * p1[axis] - 3 * p2[axis] + p3[axis]) * amountCubed
  );
}

export function createEnergyTube(config, level, canvasWidth, canvasHeight) {
  const preset = config.energyTube.levels[level];
  if (!preset) {
    throw new RangeError(`Unknown energy-tube preset "${level}".`);
  }
  if (preset.waypoints.length < 2) {
    throw new RangeError(`Energy-tube preset "${level}" needs at least two waypoints.`);
  }
  if (preset.width <= 0 || preset.entranceExitProximity < 0) {
    throw new RangeError(`Energy-tube preset "${level}" has invalid dimensions.`);
  }

  const waypoints = preset.waypoints.map(({ x, y }) => {
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) {
      throw new RangeError(`Energy-tube preset "${level}" has an invalid waypoint.`);
    }
    return { x: x * canvasWidth, y: y * canvasHeight };
  });
  const points = [];

  for (let segment = 0; segment < waypoints.length - 1; segment += 1) {
    const p0 = waypoints[Math.max(0, segment - 1)];
    const p1 = waypoints[segment];
    const p2 = waypoints[segment + 1];
    const p3 = waypoints[Math.min(waypoints.length - 1, segment + 2)];

    for (let sample = 0; sample < config.energyTube.pathSamplesPerSegment; sample += 1) {
      const amount = sample / config.energyTube.pathSamplesPerSegment;
      points.push({
        x: catmullRom(p0, p1, p2, p3, amount, "x"),
        y: catmullRom(p0, p1, p2, p3, amount, "y"),
        distance: 0,
      });
    }
  }
  points.push({ ...waypoints[waypoints.length - 1], distance: 0 });

  let length = 0;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    length += Math.hypot(current.x - previous.x, current.y - previous.y);
    current.distance = length;
  }
  if (length <= 0) {
    throw new RangeError(`Energy-tube preset "${level}" must have a non-zero path length.`);
  }

  return {
    level,
    width: preset.width,
    entranceExitProximity: preset.entranceExitProximity,
    animationSpeed: preset.animationSpeed,
    points,
    length,
    entrance: points[0],
    exit: points[points.length - 1],
  };
}

export function detectIonTubeState(ion, tube) {
  let closestDistanceSquared = Infinity;
  let closestPathDistance = 0;

  for (let index = 1; index < tube.points.length; index += 1) {
    const start = tube.points[index - 1];
    const end = tube.points[index];
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const segmentLengthSquared = deltaX * deltaX + deltaY * deltaY;
    const amount = segmentLengthSquared > 0
      ? clamp(
        ((ion.x - start.x) * deltaX + (ion.y - start.y) * deltaY) / segmentLengthSquared,
        0,
        1,
      )
      : 0;
    const offsetX = ion.x - (start.x + deltaX * amount);
    const offsetY = ion.y - (start.y + deltaY * amount);
    const distanceSquared = offsetX * offsetX + offsetY * offsetY;

    if (distanceSquared < closestDistanceSquared) {
      closestDistanceSquared = distanceSquared;
      closestPathDistance = start.distance + Math.sqrt(segmentLengthSquared) * amount;
    }
  }

  const distanceToEntrance = Math.hypot(ion.x - tube.entrance.x, ion.y - tube.entrance.y);
  const distanceToExit = Math.hypot(ion.x - tube.exit.x, ion.y - tube.exit.y);
  const nearestDistance = Math.sqrt(closestDistanceSquared);
  let status = "outside";

  if (distanceToEntrance <= tube.entranceExitProximity) {
    status = "nearEntrance";
  } else if (distanceToExit <= tube.entranceExitProximity) {
    status = "nearExit";
  } else if (nearestDistance <= tube.width / 2) {
    status = "inside";
  }

  ion.tubeState = status;
  ion.tubeDistance = nearestDistance;
  ion.tubePathProgress = closestPathDistance / tube.length;
  return status;
}

export function updateIonTubeDetection(ions, tube) {
  for (const ion of ions) {
    if (ion.active) {
      detectIonTubeState(ion, tube);
    } else {
      ion.tubeState = "outside";
      ion.tubeDistance = Infinity;
      ion.tubePathProgress = 0;
    }
  }
}

function traceTubePath(context, tube) {
  context.beginPath();
  context.moveTo(tube.points[0].x, tube.points[0].y);
  for (let index = 1; index < tube.points.length; index += 1) {
    context.lineTo(tube.points[index].x, tube.points[index].y);
  }
}

function drawTubeOuterWalls(context, tube) {
  traceTubePath(context, tube);
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = "rgba(2, 14, 28, 0.74)";
  context.lineWidth = tube.width + 12;
  context.stroke();

  traceTubePath(context, tube);
  context.strokeStyle = "rgba(35, 122, 150, 0.76)";
  context.lineWidth = tube.width + 5;
  context.shadowColor = "#36d9ef";
  context.shadowBlur = 17;
  context.stroke();
  context.shadowBlur = 0;

  traceTubePath(context, tube);
  context.strokeStyle = "rgba(155, 248, 255, 0.72)";
  context.lineWidth = 2;
  context.stroke();
}

function drawTubeInnerPath(context, tube, time) {
  traceTubePath(context, tube);
  context.strokeStyle = "rgba(8, 41, 63, 0.5)";
  context.lineWidth = tube.width + 1;
  context.stroke();

  traceTubePath(context, tube);
  context.strokeStyle = "rgba(36, 161, 188, 0.25)";
  context.lineWidth = Math.max(8, tube.width - 5);
  context.stroke();

  traceTubePath(context, tube);
  context.setLineDash([6, 14]);
  context.lineDashOffset = -time * tube.animationSpeed;
  context.strokeStyle = "rgba(202, 255, 255, 0.8)";
  context.lineWidth = 1.5;
  context.shadowColor = "#7bfaff";
  context.shadowBlur = 5;
  context.stroke();
  context.setLineDash([]);
  context.lineDashOffset = 0;
  context.shadowBlur = 0;
}

function drawTubeMarker(context, point, label, direction, tube) {
  context.save();
  context.translate(point.x, point.y);
  context.strokeStyle = "rgba(137, 246, 255, 0.88)";
  context.fillStyle = "rgba(5, 28, 46, 0.88)";
  context.lineWidth = 2;
  context.shadowColor = "#50e8ff";
  context.shadowBlur = 10;
  context.beginPath();
  context.arc(0, 0, tube.width * 0.42, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.shadowBlur = 0;

  context.fillStyle = "#d9ffff";
  context.beginPath();
  context.arc(0, 0, 3, 0, Math.PI * 2);
  context.fill();
  context.font = "bold 10px Segoe UI, sans-serif";
  context.textAlign = "center";
  context.textBaseline = direction < 0 ? "top" : "bottom";
  context.fillStyle = "#eaffff";
  context.fillText(label, 0, direction * (tube.width * 0.65));
  context.restore();
}

export function drawEnergyTube(context, tube, time) {
  context.save();
  drawTubeOuterWalls(context, tube);
  drawTubeInnerPath(context, tube, time);
  drawTubeMarker(context, tube.entrance, "ENTRANCE", -1, tube);
  drawTubeMarker(context, tube.exit, "EXIT", 1, tube);
  context.restore();
}
