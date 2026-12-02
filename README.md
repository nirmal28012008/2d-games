# Fjordbound

Fjordbound is a single-screen HTML5 Canvas puzzle-survival game project. The project has a responsive rendering loop and an animated frozen-fjord environment. Gameplay mechanics are intentionally not implemented yet.

## Project files

- `index.html` provides the page shell, title, accessible canvas, and module entry point.
- `style.css` styles the responsive game frame and dark fjord-inspired page.
- `js/config.js` contains canvas, frame timing, snowfall, and environment animation settings.
- `js/state.js` creates the initial game state and the environment's snow and floating ice.
- `js/game.js` draws the cached mountain, glacier, and fjord layers, then renders animated water highlights, fog, floating ice, and snow.
- `js/main.js` connects the modules, prepares the high-DPI canvas, and runs the animation loop.

## Run locally

Open the project folder in VS Code, install or enable the Live Server extension if needed, then right-click `index.html` and choose **Open with Live Server**. The project uses native JavaScript modules, so it should be served over HTTP rather than opened directly as a `file://` URL.

## Verify the environment

1. Start the page with Live Server and confirm the canvas shows the layered, snow-covered fjord and winding water channel.
2. Watch for moving water highlights, fog, floating ice, and snowfall.
3. Resize the browser and confirm the canvas scales to the available width while preserving its 16:9 shape.
4. Open the browser developer tools Console and confirm there are no errors. No gameplay mechanics are implemented yet.
