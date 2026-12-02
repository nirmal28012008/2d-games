# Fjordbound

Fjordbound is a single-screen HTML5 Canvas puzzle-survival game project with a responsive rendering loop, animated frozen-fjord environment, and controllable quadrupole rig. Puzzle, ion, pressure, and level-progression mechanics are intentionally not implemented yet.

## Project files

- `index.html` provides the page shell, title, accessible canvas, and module entry point.
- `style.css` styles the responsive game frame and dark fjord-inspired page.
- `js/config.js` contains canvas, frame timing, snowfall, and environment animation settings.
- `js/camera.js` provides reusable camera creation, movement, zoom, bounds, smoothing, reset, and transform helpers.
- `js/player.js` handles keyboard movement, channel collision bounds, and the rig, platform, mechanical arms, four poles, body, and indicator lights.
- `js/state.js` creates the initial game state, player rig, snow, and floating ice.
- `js/game.js` draws cached screen-stable mountain and sky layers, camera-transformed glaciers, fjord, and player, plus animated water, fog, floating ice, and snow.
- `js/main.js` connects the modules, handles movement keys, prepares the high-DPI canvas and level camera, and runs the animation loop.

## Run locally

Open the project folder in VS Code, install or enable the Live Server extension if needed, then right-click `index.html` and choose **Open with Live Server**. The project uses native JavaScript modules, so it should be served over HTTP rather than opened directly as a `file://` URL.

## Verify the environment, camera, and controls

1. Start the page with Live Server and confirm the canvas shows the layered, snow-covered fjord and winding water channel.
2. Confirm the detailed quadrupole rig and its four pole units are visible in the channel; use W/A/S/D or the arrow keys to move it. Diagonal speed is normalized, the rig accelerates and coasts to a stop, and it remains within the water route.
3. Watch for moving water highlights, fog, floating ice, and snowfall while moving.
4. Resize the browser and confirm the canvas scales to the available width while preserving its 16:9 shape.
5. Open the browser developer tools Console and confirm there are no errors. The camera API is ready for future follow behavior, which is not enabled yet.
6. Magnetic fields, ions, pressure calculations, iceberg mechanics, and level progression are not implemented yet.
