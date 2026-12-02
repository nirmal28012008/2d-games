# Fjordbound

Fjordbound is a single-screen HTML5 Canvas puzzle-survival game project. Phase 1 establishes the responsive canvas, its visual foundation, and a modular Vanilla JavaScript structure. Gameplay is intentionally not implemented yet.

## Project files

- `index.html` provides the page shell, title, accessible canvas, and module entry point.
- `style.css` styles the responsive game frame and dark fjord-inspired page.
- `js/config.js` contains the canvas dimensions and basic display settings.
- `js/state.js` creates the initial game state, including score, pressure, timer, and entity collections.
- `js/game.js` draws the static fjord scene; it contains no gameplay mechanics.
- `js/main.js` connects the modules, prepares the high-DPI canvas, and renders the initial scene.

## Run locally

Open the project folder in VS Code, install or enable the Live Server extension if needed, then right-click `index.html` and choose **Open with Live Server**. The project uses native JavaScript modules, so it should be served over HTTP rather than opened directly as a `file://` URL.

## Verify Phase 1

1. Confirm the page shows the Fjordbound title and a wide, moonlit fjord canvas.
2. Resize the browser and confirm the canvas scales to the available width while preserving its 16:9 shape.
3. Open the browser developer tools Console and confirm there are no errors.
4. Confirm no game has started and no gameplay controls or mechanics are present.
