function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function clampAxis(position, minimum, maximum, halfView) {
  if (maximum - minimum <= halfView * 2) {
    return (minimum + maximum) / 2;
  }
  return clamp(position, minimum + halfView, maximum - halfView);
}

function clampCameraPosition(camera, x, y, zoom) {
  const halfWidth = camera.viewportWidth / (2 * zoom);
  const halfHeight = camera.viewportHeight / (2 * zoom);
  camera.targetX = clampAxis(x, camera.bounds.left, camera.bounds.right, halfWidth);
  camera.targetY = clampAxis(y, camera.bounds.top, camera.bounds.bottom, halfHeight);
}

function requireFinite(value, name) {
  if (!Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
}

export function createCamera(
  config,
  level = "frozenPassage",
  viewportWidth,
  viewportHeight,
) {
  const preset = config.levels[level];
  if (!preset) {
    throw new RangeError(`Unknown camera preset "${level}".`);
  }

  const camera = {
    x: preset.startX,
    y: preset.startY,
    targetX: preset.startX,
    targetY: preset.startY,
    zoom: preset.zoom,
    targetZoom: preset.zoom,
    offset: { x: preset.offsetX, y: preset.offsetY },
    bounds: preset.bounds,
    viewportWidth: viewportWidth === undefined
      ? preset.bounds.right - preset.bounds.left
      : viewportWidth,
    viewportHeight: viewportHeight === undefined
      ? preset.bounds.bottom - preset.bounds.top
      : viewportHeight,
    smoothing: config.smoothing,
    minZoom: config.minZoom,
    maxZoom: config.maxZoom,
    startX: preset.startX,
    startY: preset.startY,
    startZoom: preset.zoom,
  };

  clampCameraPosition(camera, camera.x, camera.y, camera.zoom);
  camera.x = camera.targetX;
  camera.y = camera.targetY;
  return camera;
}

export function setCameraPosition(camera, x, y) {
  requireFinite(x, "Camera x position");
  requireFinite(y, "Camera y position");
  clampCameraPosition(camera, x, y, camera.targetZoom);
}

export function moveCamera(camera, deltaX, deltaY) {
  requireFinite(deltaX, "Camera horizontal movement");
  requireFinite(deltaY, "Camera vertical movement");
  setCameraPosition(camera, camera.targetX + deltaX, camera.targetY + deltaY);
}

export function setCameraZoom(camera, zoom) {
  requireFinite(zoom, "Camera zoom");
  camera.targetZoom = clamp(zoom, camera.minZoom, camera.maxZoom);
  clampCameraPosition(camera, camera.targetX, camera.targetY, camera.targetZoom);
}

export function zoomCamera(camera, zoomDelta) {
  requireFinite(zoomDelta, "Camera zoom change");
  setCameraZoom(camera, camera.targetZoom + zoomDelta);
}

export function resetCamera(camera) {
  camera.zoom = camera.startZoom;
  camera.targetZoom = camera.startZoom;
  clampCameraPosition(camera, camera.startX, camera.startY, camera.zoom);
  camera.x = camera.targetX;
  camera.y = camera.targetY;
}

export function updateCamera(camera, deltaTime) {
  requireFinite(deltaTime, "Camera delta time");
  if (deltaTime < 0) {
    throw new RangeError("Camera delta time cannot be negative.");
  }

  const interpolation = 1 - Math.exp(-camera.smoothing * deltaTime);
  camera.x += (camera.targetX - camera.x) * interpolation;
  camera.y += (camera.targetY - camera.y) * interpolation;
  camera.zoom += (camera.targetZoom - camera.zoom) * interpolation;
  camera.x = clampAxis(
    camera.x,
    camera.bounds.left,
    camera.bounds.right,
    camera.viewportWidth / (2 * camera.zoom),
  );
  camera.y = clampAxis(
    camera.y,
    camera.bounds.top,
    camera.bounds.bottom,
    camera.viewportHeight / (2 * camera.zoom),
  );
  camera.targetX = clampAxis(
    camera.targetX,
    camera.bounds.left,
    camera.bounds.right,
    camera.viewportWidth / (2 * camera.targetZoom),
  );
  camera.targetY = clampAxis(
    camera.targetY,
    camera.bounds.top,
    camera.bounds.bottom,
    camera.viewportHeight / (2 * camera.targetZoom),
  );
}

export function applyCameraTransform(context, camera) {
  context.translate(camera.offset.x, camera.offset.y);
  context.scale(camera.zoom, camera.zoom);
  context.translate(-camera.x, -camera.y);
}
