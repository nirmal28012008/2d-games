# Fjordbound

Fjordbound is a single-screen HTML5 Canvas puzzle-survival game project with a responsive rendering loop, animated frozen-fjord environment, a controllable quadrupole rig, magnetic poles, ions moving through a winding channel, a configurable winding energy tube, central pressure simulation, an animated pressure HUD, and a one-shot redline failure sequence. Magnetic fields can help focus ions into and along the tube. Iceberg spawning and level progression are intentionally not implemented yet.

## Project files

- `index.html` provides the page shell, title, accessible canvas, and module entry point.
- `style.css` styles the responsive game frame and dark fjord-inspired page.
- `js/config.js` contains canvas, frame timing, environment, player, magnetic-field, ion-spawning, movement, path, trail, magnetic-interaction, central-pressure, and pressure-failure settings for each planned level.
- `js/camera.js` provides reusable camera creation, movement, zoom, bounds, smoothing, reset, and transform helpers.
- `js/magnetic-fields.js` stores the four independent poles and provides activation, polarity, strength, and field-update functions.
- `js/magnetic-field-renderer.js` draws the active pole fields and animated field lines separately from field-state calculations.
- `js/magnetic-interactions.js` calculates stable polarity-dependent forces from the active poles and records per-ion interaction diagnostics.
- `js/magnetic-debug-renderer.js` displays force vectors, nearest poles, and force magnitudes while magnetic debug mode is enabled.
- `js/energy-tube.js` builds each level's curved tube path, detects ion position relative to the tube, and renders its walls, energy line, and entrance/exit markers.
- `js/collision.js` provides reusable circle, rectangle, segment, tube-wall, world-boundary, and fjord-channel collision queries and stable responses; it also resolves ion pairs and explicitly configured solid obstacles.
- `js/collision-debug-renderer.js` draws ion and rig hitboxes, tube collision boundaries, and recent contact points when collision debugging is enabled.
- `js/central-pressure.js` calculates pressure-rate contributions from unfocused and lost ions, magnetic instability, tube congestion, and focusing recovery.
- `js/pressure-failure.js` resolves the selected pressure thresholds and triggers the terminal redline state once.
- `js/pressure-hud.js` presents the live pressure value, percentage, warning state, and animated gauge in screen space.
- `js/pressure-debug-renderer.js` displays the pressure-source breakdown and current pressure in screen space while pressure debugging is enabled.
- `js/ion-focusing.js` gates tube approach on useful magnetic-force alignment, guides entering ions, and maintains focused ions along the centerline.
- `js/focusing-hud.js` displays active, approaching, focused, and lost ion counts with the current focusing success percentage.
- `js/ions.js` creates, spawns, moves, caps, and animates ions along a smooth, bounded path in the shared `state.ions` array, integrating magnetic and tube-guidance acceleration.
- `js/ion-renderer.js` draws the positive and negative ion glows, charge symbols, motion trails, magnetic feedback, and focusing-state cues.
- `js/hud.js` keeps the magnetic status and strength display in screen space, independent of the world camera.
- `js/player.js` handles keyboard movement, channel collision bounds, and the rig, platform, mechanical arms, four poles, body, and indicator lights.
- `js/state.js` creates the initial game state, player rig, snow, and floating ice.
- `js/game.js` draws cached screen-stable mountain and sky layers, camera-transformed glaciers, fjord, tube, rig, and active magnetic fields, plus animated water, fog, floating ice, and snow.
- `js/main.js` connects the modules, handles movement and field keys, prepares the high-DPI canvas, level camera and tube, updates focusing and pressure systems, freezes gameplay after a redline breach, and keeps rendering the failure sequence.

## Run locally

Open the project folder in VS Code, install or enable the Live Server extension if needed, then right-click `index.html` and choose **Open with Live Server**. The project uses native JavaScript modules, so it should be served over HTTP rather than opened directly as a `file://` URL.

## Verify the environment, camera, rig, magnetic fields, tube, focusing, and ions

1. Start the page with Live Server and confirm the canvas shows the layered, snow-covered fjord and winding water channel.
2. Use W/A/S/D or the arrow keys to move the rig. Diagonal speed is normalized, the rig accelerates and coasts to a stop, and it remains within the water route.
3. Press `1`-`4` to activate the matching pole; active fields can be combined. Press `0` to deactivate all fields.
4. Press `Q`/`W`/`E`/`R` to switch the matching pole polarity. `W` also retains its existing move-forward behavior.
5. Confirm the HUD updates polarity, activation state, and strength; active field visuals follow the moving rig. `setPoleStrength()` in `js/magnetic-fields.js` supports future strength tuning.
6. Press `I` to spawn a test ion; automatic ions spawn every two seconds up to the configured per-level limit. Positive and negative ions alternate at the default balanced distribution and follow the winding fjord path.
7. Activate poles and observe both ion types: North attracts negative ions and repels positive ions; South attracts positive ions and repels negative ions. Magnetic steering is capped and damped, and path-following still guides ions through the channel.
8. Press `M` to toggle force debugging. Arrows show net force direction; each ion's label shows its nearest active pole, force magnitude, and distance. Press `M` again to hide the diagnostics.
9. Confirm the glowing energy tube winds through the fjord, with visible entrance and exit markers. Magnetic pole configurations that direct a force towards the tube can bring ions into an approach state; poorly aligned configurations do not provide capture assistance.
10. Inspect the ion-focus HUD for active, approaching, focused, and lost counts and the focused share of active ions. Focused ions follow the tube and stay within its interior; approaching, entering, focused, and lost ions use distinct visual indicators.
11. Watch for moving water highlights, fog, floating ice, and snowfall while moving.
12. Press `C` to show ion circles, rig bounds, tube collision boundaries, and recent contact points; press `C` again to hide them. `M` continues to toggle magnetic-force debug independently.
13. Observe ions touching each other and the tube: pairs should separate gently, focused ions stay within the tube, and ions without a valid approach remain outside the tube wall. Floating ice and snow are decorative and do not collide.
14. Move the rig against the fjord edges and confirm it stays inside the water route. Future solid obstacles can opt in through an iceberg `collisionShape` such as `{ type: "circle", x, y, radius }` or `{ type: "rectangle", x, y, width, height }`; no iceberg is spawned in this phase.
15. Resize the browser and confirm the canvas scales to the available width while preserving its 16:9 shape.
16. Press `P` to toggle pressure diagnostics. The panel reports source/recovery rates and current pressure; pressure is clamped between zero and the configured maximum.
17. Check that unfocused/lost ions and unstable or congested tube traffic raise pressure gradually, while focused ions and stable conditions let it recover. The pressure calculation has presets for all five planned levels.
18. Confirm the pressure HUD displays the current and maximum pressure, percentage, fill level, and the correct stable, caution, danger, or critical warning. Pressure failure begins only at the redline.
19. Check that the secondary HUD reflects active/focused/lost ions and each pole's active polarity. On narrow screens, HUD panels move below the 16:9 canvas to preserve visibility.
20. At 70%, confirm the danger state; at 90%, confirm the critical warning and red screen-edge glow. Lower pressure below 90% to verify the critical warning clears.
21. At 100%, verify the one-shot redline sequence, brief shake and machine-light flicker, then the persistent failure message. Player controls and ion updates stop, while the scene continues rendering.
22. No audio engine is present. A future audio module can subscribe to the `fjordbound:pressure-critical` window event; it fires once when pressure enters the critical range.
23. Open the browser developer tools Console and confirm there are no errors. Iceberg spawning and level-progression mechanics are not implemented yet.
