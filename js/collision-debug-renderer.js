function drawTubeCollisionBounds(context, tube) {
  context.beginPath();
  for (let index = 0; index < tube.points.length; index += 1) {
    const previous = tube.points[Math.max(0, index - 1)];
    const next = tube.points[Math.min(tube.points.length - 1, index + 1)];
    const tangentX = next.x - previous.x;
    const tangentY = next.y - previous.y;
    const length = Math.hypot(tangentX, tangentY) || 1;
    const offsetX = -tangentY / length * tube.width / 2;
    const offsetY = tangentX / length * tube.width / 2;
    const point = tube.points[index];

    if (index === 0) {
      context.moveTo(point.x + offsetX, point.y + offsetY);
    } else {
      context.lineTo(point.x + offsetX, point.y + offsetY);
    }
  }
  for (let index = tube.points.length - 1; index >= 0; index -= 1) {
    const previous = tube.points[Math.max(0, index - 1)];
    const next = tube.points[Math.min(tube.points.length - 1, index + 1)];
    const tangentX = next.x - previous.x;
    const tangentY = next.y - previous.y;
    const length = Math.hypot(tangentX, tangentY) || 1;
    const offsetX = tangentY / length * tube.width / 2;
    const offsetY = -tangentX / length * tube.width / 2;
    const point = tube.points[index];
    context.lineTo(point.x + offsetX, point.y + offsetY);
  }
  context.closePath();
  context.stroke();

  context.beginPath();
  context.moveTo(tube.points[0].x, tube.points[0].y);
  for (let index = 1; index < tube.points.length; index += 1) {
    context.lineTo(tube.points[index].x, tube.points[index].y);
  }
  context.strokeStyle = "rgba(255, 242, 151, 0.8)";
  context.setLineDash([3, 5]);
  context.stroke();
  context.setLineDash([]);
}

function drawContact(context, x, y, color) {
  context.beginPath();
  context.arc(x, y, 4, 0, Math.PI * 2);
  context.strokeStyle = color;
  context.lineWidth = 1.5;
  context.stroke();
  context.beginPath();
  context.moveTo(x - 6, y);
  context.lineTo(x + 6, y);
  context.moveTo(x, y - 6);
  context.lineTo(x, y + 6);
  context.stroke();
}

export function drawCollisionDebug(context, state, tube) {
  context.save();
  context.lineWidth = 1;
  context.strokeStyle = "rgba(255, 84, 146, 0.82)";
  context.fillStyle = "rgba(255, 84, 146, 0.08)";
  drawTubeCollisionBounds(context, tube);

  for (const ion of state.ions) {
    if (!ion.active) {
      continue;
    }
    context.beginPath();
    context.arc(ion.x, ion.y, ion.radius, 0, Math.PI * 2);
    context.strokeStyle = "#ffb8d2";
    context.stroke();
    if (ion.collisionFlash > 0) {
      drawContact(context, ion.collisionPointX, ion.collisionPointY, "#fff39b");
    }
  }

  const bounds = state.player.collisionBounds;
  context.strokeStyle = "#ffc777";
  context.lineWidth = 1.5;
  context.strokeRect(
    bounds.left,
    bounds.top,
    bounds.right - bounds.left,
    bounds.bottom - bounds.top,
  );
  if (state.player.collisionFlash > 0) {
    drawContact(
      context,
      state.player.collisionPointX,
      state.player.collisionPointY,
      "#ffc777",
    );
  }

  for (const iceberg of state.icebergs) {
    if (!iceberg.active) {
      continue;
    }

    const shape = iceberg.collisionShape;
    const hasContact = iceberg.contacts.rig
      || iceberg.contacts.ionCount > 0
      || iceberg.contacts.worldBoundary;
    context.beginPath();
    context.arc(shape.x, shape.y, shape.radius, 0, Math.PI * 2);
    context.strokeStyle = hasContact ? "#fff39b" : "rgba(133, 232, 241, 0.82)";
    context.setLineDash([4, 3]);
    context.stroke();
    context.setLineDash([]);

    if (hasContact) {
      drawContact(context, shape.x, shape.y, "#fff39b");
    }
  }

  context.restore();
}
