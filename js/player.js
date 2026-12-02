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

function drawPole(context, x, y) {
  context.fillStyle = "rgba(2, 15, 27, 0.48)";
  context.beginPath();
  context.ellipse(x + 2, y + 3, 7, 6, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#132f40";
  context.beginPath();
  context.arc(x, y, 7, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#72c8d1";
  context.lineWidth = 2;
  context.stroke();

  context.fillStyle = "#bfe9e8";
  context.fillRect(x - 2, y - 5, 4, 8);
  context.fillStyle = "#6de0e0";
  context.beginPath();
  context.arc(x, y - 5, 2.5, 0, Math.PI * 2);
  context.fill();
}

export function renderPlayer(context, player) {
  const { width, height } = player;
  const horizontalPole = width * 0.34;
  const verticalPole = height * 0.29;
  const speed = Math.hypot(player.velocity.x, player.velocity.y);

  context.save();
  context.translate(player.x, player.y);
  context.rotate(player.rotation);

  context.fillStyle = "rgba(1, 13, 25, 0.42)";
  context.beginPath();
  context.ellipse(2, 7, width * 0.5, height * 0.35, 0, 0, Math.PI * 2);
  context.fill();

  context.beginPath();
  context.moveTo(-width * 0.48, -height * 0.06);
  context.lineTo(-width * 0.34, -height * 0.38);
  context.lineTo(-width * 0.08, -height * 0.46);
  context.lineTo(width * 0.2, -height * 0.38);
  context.lineTo(width * 0.48, -height * 0.08);
  context.lineTo(width * 0.37, height * 0.28);
  context.lineTo(width * 0.1, height * 0.43);
  context.lineTo(-width * 0.24, height * 0.37);
  context.closePath();
  context.fillStyle = "#8fc7ce";
  context.fill();
  context.strokeStyle = "rgba(224, 246, 239, 0.85)";
  context.lineWidth = 2;
  context.stroke();

  context.beginPath();
  context.moveTo(-width * 0.33, -height * 0.27);
  context.lineTo(-width * 0.07, -height * 0.36);
  context.lineTo(width * 0.2, -height * 0.27);
  context.lineTo(width * 0.35, -height * 0.07);
  context.lineTo(width * 0.17, height * 0.14);
  context.lineTo(-width * 0.16, height * 0.16);
  context.lineTo(-width * 0.38, -height * 0.02);
  context.closePath();
  context.fillStyle = "#d8eeea";
  context.fill();

  context.fillStyle = "rgba(86, 162, 177, 0.48)";
  context.fillRect(-width * 0.36, height * 0.17, width * 0.72, 3);

  for (let row = -1; row <= 1; row += 2) {
    for (let column = -1; column <= 1; column += 2) {
      drawPole(context, column * horizontalPole, row * verticalPole);
    }
  }

  traceRoundRect(
    context,
    -width * 0.25,
    -height * 0.22,
    width * 0.5,
    height * 0.47,
    7,
  );
  context.fillStyle = "#173649";
  context.fill();
  context.strokeStyle = "#5ba8b7";
  context.lineWidth = 2;
  context.stroke();

  context.fillStyle = "#294e61";
  context.fillRect(-width * 0.2, -height * 0.15, width * 0.4, height * 0.12);
  context.fillStyle = "#6ee1df";
  context.beginPath();
  context.arc(0, 0, 5, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#f4ca79";
  context.fillRect(-width * 0.15, height * 0.09, 4, 3);
  context.fillRect(width * 0.12, height * 0.09, 4, 3);

  context.beginPath();
  context.moveTo(-7, -height * 0.2);
  context.lineTo(0, -height * 0.33);
  context.lineTo(7, -height * 0.2);
  context.strokeStyle = "#a9f3ed";
  context.lineWidth = 2;
  context.stroke();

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
