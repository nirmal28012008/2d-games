const MOVEMENT_KEYS = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD",
  "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight",
]);

function clamp(value, minimum, maximum) {
  if (minimum > maximum) {
    return (minimum + maximum) / 2;
  }
  return Math.min(maximum, Math.max(minimum, value));
}

function approach(value, target, maxChange) {
  if (value < target) {
    return Math.min(value + maxChange, target);
  }
  return Math.max(value - maxChange, target);
}

function channelEdgeAt(y, edgeIndex, config) {
  const { canvasHeight, canvasWidth, player } = config;
  const channel = player.playableChannel;
  const normalizedY = y / canvasHeight;

  if (normalizedY <= channel[0][0]) {
    return channel[0][edgeIndex] * canvasWidth;
  }

  for (let index = 1; index < channel.length; index += 1) {
    const upper = channel[index];
    if (normalizedY <= upper[0]) {
      const lower = channel[index - 1];
      const amount = (normalizedY - lower[0]) / (upper[0] - lower[0]);
      return (lower[edgeIndex] + (upper[edgeIndex] - lower[edgeIndex]) * amount)
        * canvasWidth;
    }
  }

  return channel[channel.length - 1][edgeIndex] * canvasWidth;
}

export function updatePlayerCollisionBounds(player) {
  const halfWidth = player.collisionWidth / 2;
  const halfHeight = player.collisionHeight / 2;
  player.collisionBounds.left = player.x - halfWidth;
  player.collisionBounds.top = player.y - halfHeight;
  player.collisionBounds.right = player.x + halfWidth;
  player.collisionBounds.bottom = player.y + halfHeight;
}

export function isPlayerMovementKey(code) {
  return MOVEMENT_KEYS.has(code);
}

export function updatePlayer(player, pressedKeys, deltaTime, config) {
  let inputX = Number(pressedKeys.has("KeyD") || pressedKeys.has("ArrowRight"))
    - Number(pressedKeys.has("KeyA") || pressedKeys.has("ArrowLeft"));
  let inputY = Number(pressedKeys.has("KeyS") || pressedKeys.has("ArrowDown"))
    - Number(pressedKeys.has("KeyW") || pressedKeys.has("ArrowUp"));
  const inputLength = Math.hypot(inputX, inputY);

  if (inputLength > 1) {
    inputX /= inputLength;
    inputY /= inputLength;
  }

  if (inputLength > 0) {
    player.direction.x = inputX;
    player.direction.y = inputY;
    player.rotation = Math.atan2(inputY, inputX) + Math.PI / 2;
  }

  const targetVelocityX = inputX * player.maxSpeed;
  const targetVelocityY = inputY * player.maxSpeed;
  const acceleration = inputLength > 0 ? player.acceleration : player.deceleration;
  const velocityStep = acceleration * deltaTime;
  player.velocity.x = approach(player.velocity.x, targetVelocityX, velocityStep);
  player.velocity.y = approach(player.velocity.y, targetVelocityY, velocityStep);

  const speed = Math.hypot(player.velocity.x, player.velocity.y);
  if (speed > player.maxSpeed) {
    const scale = player.maxSpeed / speed;
    player.velocity.x *= scale;
    player.velocity.y *= scale;
  }

  const halfWidth = player.collisionWidth / 2;
  const halfHeight = player.collisionHeight / 2;
  const channel = config.player.playableChannel;
  const minY = channel[0][0] * config.canvasHeight + halfHeight;
  const maxY = channel[channel.length - 1][0] * config.canvasHeight - halfHeight;
  const requestedY = player.y + player.velocity.y * deltaTime;
  const nextY = clamp(requestedY, minY, maxY);
  if (nextY !== requestedY) {
    player.velocity.y = 0;
  }

  const leftEdge = Math.max(
    channelEdgeAt(nextY - halfHeight, 1, config),
    channelEdgeAt(nextY + halfHeight, 1, config),
  );
  const rightEdge = Math.min(
    channelEdgeAt(nextY - halfHeight, 2, config),
    channelEdgeAt(nextY + halfHeight, 2, config),
  );
  const requestedX = player.x + player.velocity.x * deltaTime;
  const nextX = clamp(
    requestedX,
    leftEdge + halfWidth,
    rightEdge - halfWidth,
  );
  if (nextX !== requestedX) {
    player.velocity.x = 0;
  }

  player.x = nextX;
  player.y = nextY;
  updatePlayerCollisionBounds(player);
}

const POLE_LAYOUT = Object.freeze([
  Object.freeze({ x: -1, y: -1 }),
  Object.freeze({ x: 1, y: -1 }),
  Object.freeze({ x: -1, y: 1 }),
  Object.freeze({ x: 1, y: 1 }),
]);

function traceRoundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}

function drawRigPlatform(context, player) {
  const { width, height } = player;
  const ice = context.createLinearGradient(0, -height * 0.5, 0, height * 0.5);
  ice.addColorStop(0, "#e1f3ee");
  ice.addColorStop(0.52, "#92c7d0");
  ice.addColorStop(1, "#426d82");

  context.fillStyle = "rgba(1, 13, 25, 0.5)";
  context.beginPath();
  context.ellipse(2, 6, width * 0.5, height * 0.39, 0, 0, Math.PI * 2);
  context.fill();

  context.beginPath();
  context.moveTo(-width * 0.49, -height * 0.08);
  context.lineTo(-width * 0.37, -height * 0.4);
  context.lineTo(-width * 0.12, -height * 0.49);
  context.lineTo(width * 0.17, -height * 0.43);
  context.lineTo(width * 0.49, -height * 0.12);
  context.lineTo(width * 0.4, height * 0.24);
  context.lineTo(width * 0.15, height * 0.44);
  context.lineTo(-width * 0.19, height * 0.42);
  context.lineTo(-width * 0.47, height * 0.17);
  context.closePath();
  context.fillStyle = ice;
  context.fill();
  context.strokeStyle = "rgba(233, 250, 245, 0.9)";
  context.lineWidth = 2;
  context.stroke();

  context.beginPath();
  context.moveTo(-width * 0.38, -height * 0.05);
  context.lineTo(-width * 0.26, -height * 0.27);
  context.lineTo(-width * 0.07, -height * 0.31);
  context.lineTo(-width * 0.2, -height * 0.17);
  context.lineTo(-width * 0.29, height * 0.02);
  context.closePath();
  context.fillStyle = "rgba(239, 251, 244, 0.62)";
  context.fill();

  context.strokeStyle = "rgba(30, 86, 108, 0.48)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(width * 0.29, -height * 0.27);
  context.lineTo(width * 0.2, -height * 0.1);
  context.lineTo(width * 0.31, height * 0.02);
  context.stroke();
  context.beginPath();
  context.moveTo(-width * 0.23, height * 0.31);
  context.lineTo(-width * 0.06, height * 0.24);
  context.lineTo(width * 0.03, height * 0.34);
  context.stroke();
}

function drawMechanicalArms(context, player) {
  const armX = player.width * 0.35;
  const armY = player.height * 0.3;
  const bodyX = player.width * 0.21;
  const bodyY = player.height * 0.2;

  context.lineCap = "round";
  for (const pole of POLE_LAYOUT) {
    const startX = pole.x * bodyX;
    const startY = pole.y * bodyY;
    const endX = pole.x * armX;
    const endY = pole.y * armY;

    context.strokeStyle = "#18384b";
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(startX, startY);
    context.lineTo(endX, endY);
    context.stroke();

    context.strokeStyle = "#77aebb";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(startX, startY);
    context.lineTo(endX, endY);
    context.stroke();

    context.fillStyle = "#d0e9e7";
    context.beginPath();
    context.arc(
      startX + (endX - startX) * 0.58,
      startY + (endY - startY) * 0.58,
      2,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
}

function drawPole(context, x, y, index, time) {
  const pulse = 0.7 + 0.3 * Math.sin(time * 3 + index * 1.4);
  context.fillStyle = "rgba(2, 15, 27, 0.55)";
  context.beginPath();
  context.ellipse(x + 1, y + 3, 7, 6, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#152f43";
  context.beginPath();
  context.arc(x, y, 7, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#8abdc6";
  context.lineWidth = 1.5;
  context.stroke();

  context.fillStyle = "#294e62";
  context.fillRect(x - 2.5, y - 6, 5, 9);
  context.strokeStyle = "#c5e8e7";
  context.lineWidth = 1;
  context.beginPath();
  context.arc(x, y - 4, 4.5, 0, Math.PI * 2);
  context.stroke();

  context.save();
  context.globalAlpha = pulse;
  context.shadowColor = "#62e9ed";
  context.shadowBlur = 6;
  context.fillStyle = "#68e5e8";
  context.beginPath();
  context.arc(x, y - 4, 2.4, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawRigBody(context, player) {
  const { width, height } = player;
  traceRoundRect(
    context,
    -width * 0.235,
    -height * 0.24,
    width * 0.47,
    height * 0.5,
    8,
  );
  const housing = context.createLinearGradient(0, -height * 0.24, 0, height * 0.26);
  housing.addColorStop(0, "#315d70");
  housing.addColorStop(0.45, "#19394e");
  housing.addColorStop(1, "#10283b");
  context.fillStyle = housing;
  context.fill();
  context.strokeStyle = "#8bbdc5";
  context.lineWidth = 1.5;
  context.stroke();

  traceRoundRect(
    context,
    -width * 0.17,
    -height * 0.17,
    width * 0.34,
    height * 0.19,
    4,
  );
  context.fillStyle = "#102a3c";
  context.fill();
  context.strokeStyle = "rgba(106, 184, 197, 0.8)";
  context.lineWidth = 1;
  context.stroke();

  context.fillStyle = "#9ec8ca";
  for (let vent = 0; vent < 3; vent += 1) {
    context.fillRect(-width * 0.12 + vent * 7, height * 0.1, 4, 2);
  }
  context.strokeStyle = "#d3e6e2";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(-width * 0.2, -height * 0.07);
  context.lineTo(-width * 0.15, -height * 0.02);
  context.moveTo(width * 0.2, -height * 0.07);
  context.lineTo(width * 0.15, -height * 0.02);
  context.stroke();

  context.beginPath();
  context.moveTo(-7, -height * 0.18);
  context.lineTo(0, -height * 0.31);
  context.lineTo(7, -height * 0.18);
  context.closePath();
  context.fillStyle = "#bddddc";
  context.fill();
  context.strokeStyle = "#f0fbf4";
  context.lineWidth = 1;
  context.stroke();
}

function drawRigLights(context, player, time) {
  const { width, height } = player;
  const pulse = 0.72 + 0.28 * Math.sin(time * 4.2);

  context.save();
  context.globalAlpha = pulse;
  context.shadowColor = "#52e0e8";
  context.shadowBlur = 7;
  context.fillStyle = "#76f1ed";
  context.beginPath();
  context.arc(0, height * 0.01, 3.5, 0, Math.PI * 2);
  context.fill();

  context.shadowBlur = 4;
  context.fillStyle = "#5cd8e4";
  for (let side = -1; side <= 1; side += 2) {
    context.beginPath();
    context.arc(side * width * 0.16, -height * 0.04, 2, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  context.fillStyle = "#f4ca79";
  context.fillRect(-width * 0.13, height * 0.17, 3, 2.5);
  context.fillRect(width * 0.1, height * 0.17, 3, 2.5);
}

export function drawRig(context, player, time = 0) {
  const { width, height } = player;
  const horizontalPole = width * 0.36;
  const verticalPole = height * 0.31;
  const bob = Math.sin(time * 1.8) * 1.25;
  const speed = Math.hypot(player.velocity.x, player.velocity.y);

  context.save();
  context.translate(player.x, player.y + bob);
  context.rotate(player.rotation + Math.sin(time * 0.9) * 0.008);

  drawRigPlatform(context, player);
  drawMechanicalArms(context, player);
  for (let index = 0; index < POLE_LAYOUT.length; index += 1) {
    const pole = POLE_LAYOUT[index];
    drawPole(
      context,
      pole.x * horizontalPole,
      pole.y * verticalPole,
      index,
      time,
    );
  }
  drawRigBody(context, player);
  drawRigLights(context, player, time);

  if (speed > 1) {
    context.globalAlpha = Math.min(speed / player.maxSpeed, 1) * 0.75;
    context.strokeStyle = "#8ce8e7";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-width * 0.12, height * 0.42);
    context.lineTo(-width * 0.12, height * 0.55);
    context.moveTo(width * 0.12, height * 0.42);
    context.lineTo(width * 0.12, height * 0.55);
    context.stroke();
  }
  context.restore();
}
