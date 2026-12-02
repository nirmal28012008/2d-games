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

function drawMountains(context, width, height) {
  polygon(context, [
    [0, height * 0.52], [width * 0.12, height * 0.25],
    [width * 0.24, height * 0.46], [width * 0.39, height * 0.19],
    [width * 0.55, height * 0.49], [width * 0.72, height * 0.22],
    [width * 0.9, height * 0.48], [width, height * 0.3],
    [width, height * 0.74], [0, height * 0.74],
  ], "#183749");

  polygon(context, [
    [width * 0.12, height * 0.25], [width * 0.17, height * 0.35],
    [width * 0.145, height * 0.33], [width * 0.13, height * 0.38],
    [width * 0.105, height * 0.31],
  ], "#b7d9df");
  polygon(context, [
    [width * 0.39, height * 0.19], [width * 0.45, height * 0.34],
    [width * 0.415, height * 0.31], [width * 0.39, height * 0.39],
    [width * 0.36, height * 0.29],
  ], "#c5e3e7");
  polygon(context, [
    [width * 0.72, height * 0.22], [width * 0.78, height * 0.36],
    [width * 0.745, height * 0.32], [width * 0.72, height * 0.4],
    [width * 0.69, height * 0.31],
  ], "#b7d9df");
}

function drawFloe(context, x, y, scale) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  polygon(context, [
    [-105, 0], [-62, -17], [-18, -12], [20, -25],
    [77, -13], [112, 4], [71, 20], [3, 25], [-58, 17],
  ], "#a8d7dc");
  polygon(context, [
    [-62, -12], [-18, -8], [20, -20], [50, -11],
    [15, -4], [-34, 1],
  ], "#e0f5f3");
  context.restore();
}

function drawBackground(context, config) {
  const { canvasWidth: width, canvasHeight: height, title } = config;

  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#102e40");
  sky.addColorStop(0.52, "#214c5e");
  sky.addColorStop(1, "#071c2a");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  const glow = context.createRadialGradient(
    width * 0.53, height * 0.34, 8,
    width * 0.53, height * 0.34, width * 0.48,
  );
  glow.addColorStop(0, "rgba(120, 195, 199, 0.2)");
  glow.addColorStop(1, "rgba(120, 195, 199, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height * 0.74);

  context.fillStyle = "#d9f1ed";
  context.beginPath();
  context.arc(width * 0.78, height * 0.19, 34, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgba(217, 241, 237, 0.12)";
  context.beginPath();
  context.arc(width * 0.78, height * 0.19, 58, 0, Math.PI * 2);
  context.fill();

  drawMountains(context, width, height);

  const water = context.createLinearGradient(0, height * 0.55, 0, height);
  water.addColorStop(0, "#123a4a");
  water.addColorStop(1, "#081c2b");
  context.fillStyle = water;
  context.fillRect(0, height * 0.55, width, height * 0.45);

  context.strokeStyle = "rgba(166, 220, 223, 0.16)";
  context.lineWidth = 2;
  for (let line = 0; line < 9; line += 1) {
    const y = height * (0.63 + line * 0.037);
    context.beginPath();
    context.moveTo(width * (0.18 + (line % 3) * 0.09), y);
    context.lineTo(width * (0.66 + (line % 4) * 0.055), y);
    context.stroke();
  }

  drawFloe(context, width * 0.27, height * 0.78, 0.82);
  drawFloe(context, width * 0.72, height * 0.88, 1.08);

  context.fillStyle = "rgba(5, 20, 31, 0.28)";
  context.fillRect(0, 0, width, height);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "rgba(235, 249, 249, 0.9)";
  context.font = "500 22px 'Segoe UI', sans-serif";
  context.letterSpacing = "5px";
  context.fillText(title.toUpperCase(), width / 2, height * 0.44);
  context.fillStyle = "rgba(200, 226, 231, 0.78)";
  context.font = "16px 'Segoe UI', sans-serif";
  context.letterSpacing = "1px";
  context.fillText("A QUIET MOMENT BEFORE THE EXPEDITION", width / 2, height * 0.49);
  context.letterSpacing = "0px";
}

export function createBackground(config) {
  const background = document.createElement("canvas");
  background.width = config.canvasWidth;
  background.height = config.canvasHeight;
  const context = background.getContext("2d");

  if (!context) {
    throw new Error("The browser could not create the background canvas context.");
  }

  drawBackground(context, config);
  return background;
}

export function update(state, deltaTime, config) {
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
}

export function render(context, state, config, background) {
  const { canvasWidth: width, canvasHeight: height } = config;
  context.clearRect(0, 0, width, height);
  context.drawImage(background, 0, 0, width, height);

  context.fillStyle = "rgba(224, 245, 243, 0.72)";
  context.beginPath();
  for (const particle of state.snowParticles) {
    context.moveTo(particle.x + particle.radius, particle.y);
    context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
  }
  context.fill();
}
