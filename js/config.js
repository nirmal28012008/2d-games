const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 720;

const cameraBounds = Object.freeze({
  left: 0,
  top: 0,
  right: CANVAS_WIDTH,
  bottom: CANVAS_HEIGHT,
});

function createLevelCameraPreset() {
  return Object.freeze({
    startX: CANVAS_WIDTH / 2,
    startY: CANVAS_HEIGHT / 2,
    zoom: 1,
    offsetX: CANVAS_WIDTH / 2,
    offsetY: CANVAS_HEIGHT / 2,
    bounds: cameraBounds,
  });
}

export const GAME_CONFIG = Object.freeze({
  canvasWidth: CANVAS_WIDTH,
  canvasHeight: CANVAS_HEIGHT,
  maxDevicePixelRatio: 2,
  maxDeltaTime: 0.05,
  snowParticleCount: 34,
  snowFallSpeed: 28,
  snowDriftSpeed: 8,
  waterHighlightSpeed: 0.8,
  fogDriftSpeed: 13,
  floatingIceSpeed: 5,
  camera: Object.freeze({
    smoothing: 8,
    minZoom: 0.8,
    maxZoom: 2.4,
    levels: Object.freeze({
      frozenPassage: createLevelCameraPreset(),
      shiftingCurrents: createLevelCameraPreset(),
      calvingFrontier: createLevelCameraPreset(),
      pressureAbyss: createLevelCameraPreset(),
      theLastIce: createLevelCameraPreset(),
    }),
  }),
  title: "Fjordbound",
});
