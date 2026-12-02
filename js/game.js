import { applyCameraTransform } from "./camera.js";
import { drawIon } from "./ion-renderer.js";
import { drawMagneticDebug } from "./magnetic-debug-renderer.js";
import { drawCollisionDebug } from "./collision-debug-renderer.js";
import { drawPressureDebug } from "./pressure-debug-renderer.js";
import { drawEnergyTube } from "./energy-tube.js";
import { drawIcebergs } from "./icebergs.js";
import {
  drawIcebergImpactParticles,
  drawRouteObstructions,
} from "./route-obstruction.js";
import { drawRig } from "./player.js";

const REDUCED_MOTION = typeof window !== "undefined"
  && typeof window.matchMedia === "function"
  && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const DEFAULT_VISUAL_SETTINGS = Object.freeze({
  particleEffects: true,
  screenShake: true,
});

function polygon(context, points, fillStyle) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index][0], points[index][1]);
  }
  context.closePath();
  context.fillStyle = fillStyle;
  context.fill();
}

function traceFjordChannel(context, width, height) {
  context.beginPath();
  context.moveTo(width * 0.49, height * 0.34);
  context.bezierCurveTo(
    width * 0.56, height * 0.42,
    width * 0.62, height * 0.48,
    width * 0.55, height * 0.58,
  );
  context.bezierCurveTo(
    width * 0.49, height * 0.69,
    width * 0.62, height * 0.79,
    width * 0.79, height,
  );
  context.lineTo(width * 0.22, height);
  context.bezierCurveTo(
    width * 0.36, height * 0.86,
    width * 0.42, height * 0.77,
    width * 0.42, height * 0.68,
  );
  context.bezierCurveTo(
    width * 0.42, height * 0.58,
    width * 0.35, height * 0.49,
    width * 0.49, height * 0.34,
  );
  context.closePath();
}

function drawMountains(context, width, height) {
  const farRange = [
    [0, height * 0.53], [0, height * 0.35], [width * 0.1, height * 0.24],
    [width * 0.19, height * 0.4], [width * 0.3, height * 0.16],
    [width * 0.43, height * 0.43], [width * 0.56, height * 0.2],
    [width * 0.68, height * 0.42], [width * 0.82, height * 0.14],
    [width, height * 0.39], [width, height * 0.55],
  ];
  polygon(context, farRange, "#294a60");

  polygon(context, [
    [width * 0.1, height * 0.24], [width * 0.135, height * 0.32],
    [width * 0.116, height * 0.3], [width * 0.09, height * 0.34],
    [width * 0.073, height * 0.31],
  ], "#c8e1e4");
  polygon(context, [
    [width * 0.3, height * 0.16], [width * 0.36, height * 0.31],
    [width * 0.325, height * 0.27], [width * 0.3, height * 0.35],
    [width * 0.268, height * 0.28],
  ], "#d9eff0");
  polygon(context, [
    [width * 0.56, height * 0.2], [width * 0.62, height * 0.33],
    [width * 0.585, height * 0.3], [width * 0.56, height * 0.36],
    [width * 0.53, height * 0.29],
  ], "#c3dfe4");
  polygon(context, [
    [width * 0.82, height * 0.14], [width * 0.89, height * 0.3],
    [width * 0.85, height * 0.26], [width * 0.82, height * 0.33],
    [width * 0.78, height * 0.25],
  ], "#d9eff0");

  const middleRange = [
    [0, height * 0.55], [0, height * 0.41], [width * 0.13, height * 0.33],
    [width * 0.23, height * 0.49], [width * 0.36, height * 0.31],
    [width * 0.48, height * 0.5], [width * 0.62, height * 0.34],
    [width * 0.76, height * 0.5], [width * 0.91, height * 0.32],
    [width, height * 0.43], [width, height * 0.57],
  ];
  polygon(context, middleRange, "#1c3c50");
  polygon(context, [
    [width * 0.13, height * 0.33], [width * 0.19, height * 0.43],
    [width * 0.155, height * 0.4], [width * 0.13, height * 0.46],
    [width * 0.1, height * 0.4],
  ], "#9fc5d0");
  polygon(context, [
    [width * 0.36, height * 0.31], [width * 0.415, height * 0.42],
    [width * 0.38, height * 0.4], [width * 0.36, height * 0.46],
    [width * 0.33, height * 0.39],
  ], "#b4d2d9");
  polygon(context, [
    [width * 0.91, height * 0.32], [width * 0.96, height * 0.41],
    [width * 0.925, height * 0.39], [width * 0.9, height * 0.44],
    [width * 0.87, height * 0.39],
  ], "#a5c9d2");

  const haze = context.createLinearGradient(0, height * 0.39, 0, height * 0.65);
  haze.addColorStop(0, "rgba(172, 221, 226, 0)");
  haze.addColorStop(0.55, "rgba(143, 196, 205, 0.14)");
  haze.addColorStop(1, "rgba(143, 196, 205, 0)");
  context.fillStyle = haze;
  context.fillRect(0, height * 0.39, width, height * 0.26);
}

function drawGlaciers(context, width, height) {
  const leftShadow = context.createLinearGradient(0, height * 0.35, width * 0.43, height);
  leftShadow.addColorStop(0, "#7299a6");
  leftShadow.addColorStop(0.42, "#41677b");
  leftShadow.addColorStop(1, "#173449");
  context.fillStyle = leftShadow;
  context.beginPath();
  context.moveTo(0, height * 0.39);
  context.lineTo(width * 0.07, height * 0.34);
  context.lineTo(width * 0.14, height * 0.4);
  context.lineTo(width * 0.2, height * 0.38);
  context.lineTo(width * 0.26, height * 0.47);
  context.bezierCurveTo(width * 0.34, height * 0.53, width * 0.4, height * 0.57, width * 0.43, height * 0.65);
  context.bezierCurveTo(width * 0.44, height * 0.76, width * 0.34, height * 0.88, width * 0.22, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();

  polygon(context, [
    [0, height * 0.4], [width * 0.07, height * 0.35], [width * 0.14, height * 0.41],
    [width * 0.2, height * 0.39], [width * 0.26, height * 0.48],
    [width * 0.18, height * 0.46], [width * 0.14, height * 0.51],
    [width * 0.105, height * 0.46], [width * 0.06, height * 0.48], [0, height * 0.45],
  ], "#d4e9e9");
  polygon(context, [
    [width * 0.04, height * 0.51], [width * 0.15, height * 0.53],
    [width * 0.22, height * 0.61], [width * 0.3, height * 0.64],
    [width * 0.22, height * 0.67], [width * 0.16, height * 0.62],
    [width * 0.1, height * 0.63],
  ], "rgba(197, 224, 229, 0.58)");
  polygon(context, [
    [width * 0.015, height * 0.71], [width * 0.09, height * 0.68],
    [width * 0.17, height * 0.74], [width * 0.26, height * 0.77],
    [width * 0.19, height * 0.8], [width * 0.12, height * 0.77],
    [width * 0.04, height * 0.81],
  ], "rgba(201, 228, 230, 0.45)");

  const rightShadow = context.createLinearGradient(width, height * 0.34, width * 0.58, height);
  rightShadow.addColorStop(0, "#789da8");
  rightShadow.addColorStop(0.44, "#446b7d");
  rightShadow.addColorStop(1, "#173449");
  context.fillStyle = rightShadow;
  context.beginPath();
  context.moveTo(width, height * 0.37);
  context.lineTo(width * 0.93, height * 0.34);
  context.lineTo(width * 0.86, height * 0.42);
  context.lineTo(width * 0.8, height * 0.39);
  context.lineTo(width * 0.74, height * 0.48);
  context.bezierCurveTo(width * 0.68, height * 0.54, width * 0.6, height * 0.59, width * 0.56, height * 0.67);
  context.bezierCurveTo(width * 0.57, height * 0.79, width * 0.68, height * 0.9, width * 0.79, height);
  context.lineTo(width, height);
  context.closePath();
  context.fill();

  polygon(context, [
    [width, height * 0.39], [width * 0.93, height * 0.35], [width * 0.86, height * 0.43],
    [width * 0.8, height * 0.4], [width * 0.74, height * 0.49],
    [width * 0.82, height * 0.47], [width * 0.87, height * 0.52],
    [width * 0.91, height * 0.47], [width * 0.96, height * 0.49], [width, height * 0.44],
  ], "#d9eceb");
  polygon(context, [
    [width * 0.98, height * 0.53], [width * 0.87, height * 0.55],
    [width * 0.79, height * 0.62], [width * 0.7, height * 0.65],
    [width * 0.78, height * 0.68], [width * 0.85, height * 0.63],
    [width * 0.91, height * 0.65],
  ], "rgba(197, 224, 229, 0.58)");
  polygon(context, [
    [width * 0.99, height * 0.72], [width * 0.91, height * 0.69],
    [width * 0.83, height * 0.75], [width * 0.74, height * 0.78],
    [width * 0.81, height * 0.81], [width * 0.89, height * 0.78],
    [width * 0.96, height * 0.82],
  ], "rgba(201, 228, 230, 0.45)");

  polygon(context, [
    [0, height * 0.86], [width * 0.1, height * 0.82], [width * 0.2, height * 0.88],
    [width * 0.29, height], [0, height],
  ], "#183246");
  polygon(context, [
    [width, height * 0.84], [width * 0.9, height * 0.81], [width * 0.8, height * 0.88],
    [width * 0.7, height], [width, height],
  ], "#183246");
  polygon(context, [
    [0, height * 0.84], [width * 0.1, height * 0.82], [width * 0.17, height * 0.87],
    [width * 0.1, height * 0.86], [width * 0.05, height * 0.89],
  ], "#b7d5da");
  polygon(context, [
    [width, height * 0.82], [width * 0.9, height * 0.81], [width * 0.84, height * 0.87],
    [width * 0.91, height * 0.86], [width * 0.96, height * 0.89],
  ], "#b7d5da");
}

function drawWater(context, width, height) {
  traceFjordChannel(context, width, height);
  const water = context.createLinearGradient(0, height * 0.35, 0, height);
  water.addColorStop(0, "#25566a");
  water.addColorStop(0.28, "#123a51");
  water.addColorStop(0.72, "#09283d");
  water.addColorStop(1, "#061d31");
  context.fillStyle = water;
  context.fill();

  context.save();
  traceFjordChannel(context, width, height);
  context.clip();
  const distanceGlow = context.createRadialGradient(
    width * 0.51, height * 0.42, 4,
    width * 0.51, height * 0.42, width * 0.34,
  );
  distanceGlow.addColorStop(0, "rgba(139, 218, 223, 0.29)");
  distanceGlow.addColorStop(1, "rgba(62, 139, 162, 0)");
  context.fillStyle = distanceGlow;
  context.fillRect(0, height * 0.3, width, height * 0.7);
  context.restore();

  context.strokeStyle = "rgba(184, 232, 232, 0.38)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(width * 0.49, height * 0.34);
  context.bezierCurveTo(width * 0.35, height * 0.49, width * 0.44, height * 0.58, width * 0.42, height * 0.68);
  context.bezierCurveTo(width * 0.42, height * 0.77, width * 0.35, height * 0.86, width * 0.22, height);
  context.stroke();
  context.beginPath();
  context.moveTo(width * 0.49, height * 0.34);
  context.bezierCurveTo(width * 0.62, height * 0.48, width * 0.56, height * 0.51, width * 0.55, height * 0.58);
  context.bezierCurveTo(width * 0.49, height * 0.69, width * 0.62, height * 0.79, width * 0.79, height);
  context.stroke();
}

const FLOATING_ICE_POINTS = [
  [-52, 0], [-32, -12], [-11, -9], [9, -17], [34, -9],
  [52, 2], [34, 13], [4, 17], [-28, 12],
];

const FLOATING_ICE_TOP = [
  [-30, -8], [-11, -9], [9, -15], [25, -8], [6, -4], [-17, 0],
];

function drawFloatingIce(context, floe, time) {
  const bob = Math.sin(time * 0.8 + floe.phase) * 2.2;
  context.save();
  context.translate(floe.x, floe.y + bob);
  context.rotate(Math.sin(time * 0.35 + floe.phase) * 0.025);
  context.scale(floe.scale, floe.scale);
  polygon(context, FLOATING_ICE_POINTS, "rgba(1, 13, 26, 0.38)");
  context.translate(0, -5);
  polygon(context, FLOATING_ICE_POINTS, "#8fc6d0");
  polygon(context, FLOATING_ICE_TOP, "#e2f4ef");
  context.restore();
}

function drawWaterHighlights(context, width, height, time, environment) {
  context.save();
  traceFjordChannel(context, width, height);
  context.clip();
  context.lineCap = "round";

  for (let line = 0; line < 7; line += 1) {
    const progress = line / 7;
    const y = height * (0.42 + progress * 0.52);
    const centerX = width * (
      0.49 + progress * 0.045
      + Math.sin(time * environment.waterHighlightSpeed + line * 0.9)
        * (0.008 + progress * 0.008)
    );
    const halfLength = width * (0.025 + progress * 0.055);
    const alpha = environment.waterHighlightOpacity * (line % 2 === 0 ? 1 : 0.86);
    context.strokeStyle = `rgba(${environment.waterHighlightRgb}, ${alpha})`;
    context.lineWidth = 1 + progress * 2.5;
    context.beginPath();
    context.moveTo(centerX - halfLength, y);
    context.quadraticCurveTo(
      centerX, y + Math.sin(time * environment.waterHighlightSpeed * 0.7 + line) * 3,
      centerX + halfLength, y,
    );
    context.stroke();
  }
  context.restore();
}

function drawAtmosphere(context, width, height, time, environment) {
  context.save();
  traceFjordChannel(context, width, height);
  context.clip();

  for (let band = 0; band < 2; band += 1) {
    const centerY = height * (0.49 + band * 0.17);
    const drift = Math.sin(time * 0.12 + band * 2) * environment.fogDriftSpeed;
    const mist = context.createLinearGradient(0, centerY - 38, 0, centerY + 44);
    mist.addColorStop(0, "rgba(167, 218, 222, 0)");
    const alpha = environment.fogOpacity * (band === 0 ? 1 : 0.76);
    mist.addColorStop(0.45, `rgba(${environment.fogRgb}, ${alpha})`);
    mist.addColorStop(1, "rgba(167, 218, 222, 0)");
    context.fillStyle = mist;
    context.beginPath();
    context.moveTo(width * 0.22 + drift, centerY);
    context.bezierCurveTo(
      width * 0.39 + drift, centerY - 38,
      width * 0.62 + drift, centerY + 32,
      width * 0.8 + drift, centerY - 4,
    );
    context.lineTo(width * 0.8 + drift, centerY + 42);
    context.bezierCurveTo(
      width * 0.6 + drift, centerY + 72,
      width * 0.4 + drift, centerY + 2,
      width * 0.22 + drift, centerY + 48,
    );
    context.closePath();
    context.fill();
  }
  context.restore();
}

function drawBackground(context, config, environment) {
  const { canvasWidth: width, canvasHeight: height } = config;

  const sky = context.createLinearGradient(0, 0, 0, height * 0.58);
  sky.addColorStop(0, environment.sky[0]);
  sky.addColorStop(0.62, environment.sky[1]);
  sky.addColorStop(1, environment.sky[2]);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  const aurora = context.createRadialGradient(
    width * 0.52, height * 0.25, 4,
    width * 0.52, height * 0.25, width * 0.52,
  );
  aurora.addColorStop(
    0,
    `rgba(${environment.auroraRgb}, ${environment.auroraOpacity})`,
  );
  aurora.addColorStop(1, `rgba(${environment.auroraRgb}, 0)`);
  context.fillStyle = aurora;
  context.fillRect(0, 0, width, height * 0.6);

  context.fillStyle = "rgba(222, 243, 237, 0.92)";
  context.beginPath();
  context.arc(width * 0.78, height * 0.16, 25, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgba(206, 237, 234, 0.1)";
  context.beginPath();
  context.arc(width * 0.78, height * 0.16, 48, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "rgba(211, 236, 235, 0.55)";
  for (let star = 0; star < 28; star += 1) {
    const x = (star * 233 + 61) % width;
    const y = (star * 97 + 29) % (height * 0.32);
    context.fillRect(x, y, star % 4 === 0 ? 2 : 1, star % 4 === 0 ? 2 : 1);
  }

  drawMountains(context, width, height);
}

export function createBackground(config, level = "frozenPassage") {
  const levelSettings = config.campaign.levels[level];
  if (!levelSettings) {
    throw new RangeError(`Unknown background preset "${level}".`);
  }
  const environment = levelSettings.environment;
  const background = document.createElement("canvas");
  background.width = config.canvasWidth;
  background.height = config.canvasHeight;
  const backgroundContext = background.getContext("2d");

  if (!backgroundContext) {
    throw new Error("The browser could not create the background canvas context.");
  }

  const world = document.createElement("canvas");
  world.width = config.canvasWidth;
  world.height = config.canvasHeight;
  const worldContext = world.getContext("2d");

  if (!worldContext) {
    throw new Error("The browser could not create the world canvas context.");
  }

  drawBackground(backgroundContext, config, environment);
  drawGlaciers(worldContext, config.canvasWidth, config.canvasHeight);
  drawWater(worldContext, config.canvasWidth, config.canvasHeight);
  return { background, world, environment };
}

export function update(state, deltaTime, config) {
  state.environmentTime += deltaTime;

  for (const particle of state.snowParticles) {
    particle.x += particle.driftSpeed * deltaTime;
    particle.y += particle.fallSpeed * deltaTime;

    if (particle.y > config.canvasHeight) {
      particle.y -= config.canvasHeight;
    }
    if (particle.x < 0) {
      particle.x += config.canvasWidth;
    } else if (particle.x >= config.canvasWidth) {
      particle.x -= config.canvasWidth;
    }
  }

  for (const floe of state.floatingIce) {
    floe.x += floe.driftSpeed * deltaTime;
    floe.y += floe.flowSpeed * deltaTime;

    if (floe.y > config.canvasHeight + 24) {
      floe.x = floe.startX;
      floe.y = floe.startY;
    }
  }
}

export function render(
  context,
  state,
  config,
  scene,
  camera,
  magneticConfig = config.magneticInteraction.levels.frozenPassage,
  energyTube,
  failureSettings = config.pressureFailure.levels.frozenPassage,
  visualSettings = DEFAULT_VISUAL_SETTINGS,
) {
  const { canvasWidth: width, canvasHeight: height } = config;
  context.clearRect(0, 0, width, height);
  context.save();

  const failureElapsed = state.failureSequenceElapsed;
  let failureFlicker = 0;
  const pressureRatio = state.maxPressure > 0
    ? state.pressure / state.maxPressure
    : 0;
  if (state.gameOver && !REDUCED_MOTION && visualSettings.screenShake) {
    if (failureElapsed < failureSettings.failureShakeDuration) {
      const shakeProgress = 1 - failureElapsed / failureSettings.failureShakeDuration;
      const shake = failureSettings.screenShakeAmplitude * shakeProgress;
      context.translate(
        Math.sin(failureElapsed * 79) * shake,
        Math.cos(failureElapsed * 63) * shake * 0.65,
      );
    }
    if (failureElapsed < failureSettings.failureFlashDuration) {
      failureFlicker = 1 - failureElapsed / failureSettings.failureFlashDuration;
    }
  } else if (
    !state.gameOver
    && pressureRatio >= 0.9
    && !REDUCED_MOTION
    && visualSettings.screenShake
  ) {
    const shakeProgress = Math.min(1, (pressureRatio - 0.9) / 0.1);
    const amplitude = shakeProgress * 1.15;
    context.translate(
      Math.sin(state.environmentTime * 34) * amplitude,
      Math.cos(state.environmentTime * 29) * amplitude * 0.65,
    );
  }

  context.drawImage(scene.background, 0, 0, width, height);

  context.save();
  applyCameraTransform(context, camera);
  context.drawImage(scene.world, 0, 0, width, height);
  drawWaterHighlights(
    context,
    width,
    height,
    state.environmentTime,
    scene.environment,
  );
  drawAtmosphere(
    context,
    width,
    height,
    state.environmentTime,
    scene.environment,
  );
  drawIcebergs(
    context,
    state.icebergs,
    state.environmentTime,
    visualSettings.particleEffects,
  );
  if (energyTube) {
    let focusedIonCount = 0;
    for (const ion of state.ions) {
      if (ion.active && ion.focusState === "FOCUSED") {
        focusedIonCount += 1;
      }
    }
    drawEnergyTube(
      context,
      energyTube,
      state.environmentTime,
      focusedIonCount,
    );
    drawRouteObstructions(context, energyTube, state.environmentTime);
  }
  for (const ion of state.ions) {
    drawIon(context, ion, visualSettings.particleEffects);
  }
  if (visualSettings.particleEffects) {
    drawIcebergImpactParticles(context, state.impactParticles);
  }
  for (const floe of state.floatingIce) {
    drawFloatingIce(context, floe, state.environmentTime);
  }
  const rigTime = state.environmentTime + failureElapsed * 20;
  drawRig(
    context,
    state.player,
    rigTime,
    config.magneticFields,
    failureFlicker,
  );
  if (state.magneticDebugMode) {
    drawMagneticDebug(context, state.ions, magneticConfig);
  }
  if (state.collisionDebugMode && energyTube) {
    drawCollisionDebug(context, state, energyTube);
  }
  context.restore();

  // Snow stays screen-relative; the DOM HUD is outside the camera transform.
  if (visualSettings.particleEffects) {
    context.fillStyle = "rgba(224, 245, 243, 0.72)";
    context.beginPath();
    for (const particle of state.snowParticles) {
      context.moveTo(particle.x + particle.radius, particle.y);
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    }
    context.fill();
  }
  if (state.pressureDebugMode) {
    drawPressureDebug(context, state, config);
  }

  if (state.gameOver && failureElapsed < failureSettings.failureFlashDuration) {
    const flashProgress = 1 - failureElapsed / failureSettings.failureFlashDuration;
    const flashPulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(failureElapsed * 52));
    context.fillStyle = `rgba(205, 24, 43, ${flashProgress * flashPulse * 0.2})`;
    context.fillRect(0, 0, width, height);
  }
  context.restore();
}
