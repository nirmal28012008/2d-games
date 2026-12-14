# Fjordbound

Fjordbound is an HTML5 Canvas puzzle-survival game with a responsive rendering loop, animated frozen-fjord environment, a controllable quadrupole rig, magnetic poles, ions moving through a winding channel, a configurable energy tube, central pressure simulation, mission objectives and timer, redline failure sequence, and drifting iceberg obstacles. Icebergs collide with the rig and ions, obstruct individual tube segments, stall focused ions, and add pressure while the route is blocked. Five campaign levels share the same gameplay systems, with unlocks, replay, restart, and in-page level transitions. A responsive front end provides the main menu, campaign level selection, controls guide, credits, and persistent player settings.

## Project files

- `index.html` provides the menu screens, page shell, title, accessible canvas, and module entry point.
- `style.css` styles the animated fjord menu, responsive game frame, HUD, and dark fjord-inspired page.
- `js/config.js` contains canvas, frame timing, environment, player, magnetic-field, ion-spawning, movement, path, trail, magnetic-interaction, central-pressure, pressure-failure, iceberg-generation, and route-obstruction settings for each planned level.
- `js/camera.js` provides reusable camera creation, movement, zoom, bounds, smoothing, reset, and transform helpers.
- `js/magnetic-fields.js` stores the four independent poles and provides activation, polarity, strength, and field-update functions.
- `js/magnetic-field-renderer.js` draws the active pole fields and animated field lines separately from field-state calculations.
- `js/magnetic-interactions.js` calculates stable polarity-dependent forces from the active poles and records per-ion interaction diagnostics.
- `js/magnetic-debug-renderer.js` displays force vectors, nearest poles, and force magnitudes while magnetic debug mode is enabled.
- `js/energy-tube.js` builds each level's curved tube path, detects ion position relative to the tube, and renders its walls, energy line, and entrance/exit markers.
- `js/collision.js` provides reusable circle, rectangle, segment, tube-wall, world-boundary, and fjord-channel collision queries and stable responses; it also resolves ion pairs and solid iceberg obstacles.
- `js/collision-debug-renderer.js` draws ion and rig hitboxes, iceberg circles, tube collision boundaries, and recent contact points when collision debugging is enabled.
- `js/icebergs.js` creates irregular solid ice floes, schedules and animates them, draws their icy details, and records contacts with the rig, ions, and world bounds.
- `js/route-obstruction.js` detects icebergs intersecting individual tube segments, constrains focused ions before blocked segments, and renders collision effects and route highlights.
- `js/route-hud.js` displays live tube-segment, obstruction, and stalled-ion counts in screen space.
- `js/central-pressure.js` calculates pressure-rate contributions from unfocused and lost ions, magnetic instability, tube congestion, stalled ions, blocked segments, and focusing recovery.
- `js/pressure-failure.js` resolves the selected pressure thresholds and triggers the terminal redline state once.
- `js/pressure-hud.js` presents the live pressure value, percentage, warning state, and animated gauge in screen space.
- `js/missions.js` configures the five mission presets, manages countdown/pause state, tracks unique objective events, evaluates completion, and triggers timeout failure.
- `js/mission-hud.js` renders the active mission, timer warnings, and objective progress in screen space.
- `js/campaign-manager.js` resolves five level configurations and tracks the current, completed, and unlocked campaign levels.
- `js/results.js` calculates cached level-end statistics and aggregates first-completion results for the campaign finale.
- `js/menu.js` connects menu navigation and campaign-driven level cards to the existing campaign manager and gameplay start callback.
- `js/settings.js` validates and persists audio volume/mute, fullscreen, particle, and screen-shake preferences in local storage.
- `js/audio-manager.js` synthesizes original ambient music and sound effects with Web Audio, crossfades game states, applies saved volume settings, and continues silently when Web Audio is unavailable.
- `js/campaign-hud.js` renders campaign progress and the level selection list in screen space.
- `js/pressure-debug-renderer.js` displays the pressure-source breakdown and current pressure in screen space while pressure debugging is enabled.
- `js/ion-focusing.js` gates tube approach on useful magnetic-force alignment, guides entering ions, and maintains focused ions along the centerline.
- `js/focusing-hud.js` displays active, approaching, focused, and lost ion counts with the current focusing success percentage.
- `js/ions.js` creates, spawns, moves, caps, and animates ions along a smooth, bounded path in the shared `state.ions` array, integrating magnetic and tube-guidance acceleration.
- `js/ion-renderer.js` draws the positive and negative ion glows, charge symbols, motion trails, magnetic feedback, and focusing-state cues.
- `js/hud.js` keeps the magnetic status and strength display in screen space, independent of the world camera.
- `js/player.js` handles keyboard movement, channel collision bounds, and the rig, platform, mechanical arms, four poles, body, and indicator lights.
- `js/state.js` creates the initial game state, player rig, snow, decorative floating ice, shared iceberg array, route metrics, and collision-effect state.
- `js/game.js` draws cached screen-stable mountain and sky layers, camera-transformed glaciers, fjord, tube, rig, generated icebergs, route obstruction highlights, collision particles, and active magnetic fields, plus animated water, fog, decorative floating ice, and snow.
- `js/main.js` connects the modules, gates gameplay behind the front end, handles movement and field keys, prepares the high-DPI canvas and active level, updates gameplay systems, and manages campaign transitions, audio events, restart, completion, failure, and results screens.

## Run locally

Open the project folder in VS Code, install or enable the Live Server extension if needed, then right-click `index.html` and choose **Open with Live Server**. The project uses native JavaScript modules, so it should be served over HTTP rather than opened directly as a `file://` URL.

## Controls

- `W` / `A` / `S` / `D` or Arrow keys: Move the quadrupole rig through the fjord channel.
- `1`–`4`: Activate North-West, North-East, South-West, and South-East magnetic poles (`0` deactivates all poles).
- `Q` / `E` / `R` / `T`: Toggle North-West, North-East, South-West, and South-East pole polarity.
- `Esc`: Pause/resume gameplay (opens the pause overlay with Resume, Restart Level, and Main Menu).
- `I` / `B`: Spawn a test ion or iceberg.
- `M` / `C` / `P`: Toggle magnetic-force, collision, and central-pressure debug overlays.

## Known limitations

- Must be served over HTTP (`index.html` uses native ES modules).
- Audio starts after the first user click or key press due to browser autoplay policies.
- Live browser QA across all five campaign levels should be completed using the checklist in `QA_REPORT.md`.

## Verify the main menu and preferences

1. Load the page and confirm the animated fjord menu appears before gameplay.
2. Visit **LEVEL SELECTION**. Frozen Passage should be unlocked and playable; the other levels should be locked until their prerequisites are completed.
3. Open **HOW TO PLAY**, **SETTINGS**, and **CREDITS**. Use each Back button to return to the main menu.
4. Change a volume slider or effects toggle, reload the page, and confirm the preference remains selected.
5. Toggle fullscreen from Settings; the browser may require the click to come directly from the user.
6. Press **PLAY** to start a new campaign. When campaign progress exists, Play opens the continue prompt; choose the unlocked level to continue or open level selection to replay an accessible passage.
7. Return to the main menu from gameplay. Confirm that the menu and game do not appear at the same time and that campaign progress is still available during the page session.
8. Resize to a narrow viewport and confirm the menu content remains usable without horizontal page overflow. Check the browser Console for errors.

## Verify the environment, camera, rig, magnetic fields, tube, focusing, and ions

1. Start the page with Live Server and confirm the canvas shows the layered, snow-covered fjord and winding water channel.
2. Use W/A/S/D or the arrow keys to move the rig. Diagonal speed is normalized, the rig accelerates and coasts to a stop, and it remains within the water route.
3. Press `1`-`4` to activate the matching pole; active fields can be combined. Press `0` to deactivate all fields.
4. Press `Q`/`E`/`R`/`T` to switch the matching pole polarity without conflicting with `W`/`A`/`S`/`D` movement.
5. Confirm the HUD updates polarity, activation state, and strength; active field visuals follow the moving rig. `setPoleStrength()` in `js/magnetic-fields.js` supports future strength tuning.
6. Press `I` to spawn a test ion; automatic ions spawn every two seconds up to the configured per-level limit. Positive and negative ions alternate at the default balanced distribution and follow the winding fjord path.
7. Activate poles and observe both ion types: North attracts negative ions and repels positive ions; South attracts positive ions and repels negative ions. Magnetic steering is capped and damped, and path-following still guides ions through the channel.
8. Press `M` to toggle force debugging. Arrows show net force direction; each ion's label shows its nearest active pole, force magnitude, and distance. Press `M` again to hide the diagnostics.
9. Confirm the glowing energy tube winds through the fjord, with visible entrance and exit markers. Magnetic pole configurations that direct a force towards the tube can bring ions into an approach state; poorly aligned configurations do not provide capture assistance.
10. Inspect the ion-focus HUD for active, approaching, focused, and lost counts and the focused share of active ions. Focused ions follow the tube and stay within its interior; approaching, entering, focused, and lost ions use distinct visual indicators.
11. Watch for moving water highlights, fog, floating ice, and snowfall while moving.
12. Wait for the Frozen Passage iceberg spawner, or press `B` to request a test iceberg. Each planned level has its own iceberg size, density, and interval settings.
13. Confirm generated icebergs drift and rotate slowly, show varied polygon silhouettes and icy surface details, and avoid overlapping the rig, ions, or other icebergs at spawn time.
14. Press `C` to show ion circles, rig bounds, tube collision boundaries, iceberg collision circles, and detected contacts; press `C` again to hide them. `M` continues to toggle magnetic-force debug independently.
15. Observe ions touching each other and the tube: pairs should separate gently, focused ions stay within the tube, and ions without a valid approach remain outside the tube wall. Decorative floating ice and snow do not collide; generated icebergs are solid obstacles.
16. Move the rig against the fjord edges and an iceberg; it should remain inside the water route and be deflected by the iceberg rather than pass through it. Ions colliding with icebergs should bounce or deflect and show a brief impact effect.
17. Press `B` to spawn icebergs until one intersects the glowing tube. Confirm only the intersected route segments are highlighted and the route HUD reports `PARTIALLY BLOCKED` or `BLOCKED`; unobstructed segments remain usable.
18. Focus an ion toward a blocked segment. It should slow before the obstruction and become `STALLED` if it reaches the stop point, without being counted as `LOST`. Clear or move the obstruction and confirm the route status and stalled-ion count update.
19. Toggle `P` to view pressure diagnostics. Stalled ions and obstructed segments should contribute configurable pressure, and those contributions should return to zero when the route clears.
20. Resize the browser and confirm the canvas preserves its 16:9 shape and both HUDs remain readable.
21. Confirm the pressure HUD displays the current and maximum pressure, percentage, fill level, and the correct stable, caution, danger, or critical warning. Pressure failure begins only at the redline.
22. Check that the secondary HUD reflects active/focused/lost ions and each pole's active polarity. On narrow screens, HUD panels move below the 16:9 canvas to preserve visibility.
23. At 70%, confirm the danger state; at 90%, confirm the critical warning and red screen-edge glow. Lower pressure below 90% to verify the critical warning clears.
24. At 100%, verify the one-shot redline sequence, brief shake and machine-light flicker, then the persistent failure message. Player controls and ion updates stop, while the scene continues rendering.
25. Open the browser developer tools Console and confirm there are no errors.

## Verify audio and effects

1. Click or press a key once to unlock browser audio. The Settings screen reports whether procedural audio is ready or the browser is continuing silently.
2. Verify menu ambience, then start a level and confirm gameplay music replaces it. Pause and resume with `Esc`; return to the menu and confirm the music changes again.
3. Use the Settings sliders and mute toggle. Confirm music and effects respond independently and settings remain saved after a reload.
4. In gameplay, activate poles, change polarity, move the rig, and spawn ions (`I`) and icebergs (`B`). Confirm each produces a restrained sound.
5. Focus or lose ions, collide with icebergs, create a tube obstruction, and cross pressure and timer warning thresholds. Check that events do not produce a sound on every frame.
6. Raise pressure into danger and critical ranges, then complete or fail a mission. Confirm music changes smoothly and the existing redline failure sequence remains intact.
7. Disable particle effects and screen shake in Settings. Confirm collision particles and iceberg flakes disappear and pressure shake is disabled; the critical visual warning remains readable.
8. The music and effects are generated procedurally; the project does not require external audio files.

## Verify the mission timer and objectives

1. Start the page with Live Server. The Frozen Passage mission HUD should show the `03:00` timer, Beginner difficulty, and its configured objectives.
2. Move the rig or interact with the simulation. The timer should start counting down on the first gameplay update; it should remain stopped while the page is paused with `Esc`.
3. Resume with `Esc` and confirm the countdown continues. At 60, 30, and 10 seconds, the HUD should show each warning once.
4. Focus ions and observe the objective counts. Focused-ion and obstruction progress should persist after the associated entity is removed; route-clearing progress should count a segment once.
5. To verify timeout and the failure overlay quickly, temporarily reduce the selected mission's `duration` in `js/config.js` and reload. The timer should stop at zero, gameplay should freeze, and the overlay should report `TIME EXPIRED`.
6. To test another mission preset, open **CAMPAIGN** and select an unlocked level; each level supplies its own duration, difficulty, and objectives.
7. Confirm a pressure redline still uses the existing failure sequence and displays `PRESSURE REDLINE BREACH`. Completing the mandatory objectives stops the simulation and timer, marks the level complete, and opens the campaign completion panel.

## Verify the five-level campaign

1. Start the page and open **CAMPAIGN**. Frozen Passage should be unlocked; the other four levels should be disabled.
2. Select an unlocked level and confirm its name, difficulty, tube layout, rig setup, ion settings, iceberg settings, pressure tuning, and mission configuration load without refreshing the page.
3. Use **RESTART LEVEL** and confirm the level-specific simulation resets while unlocked and completed campaign progress remains intact.
4. Complete each level's mandatory mission objectives before time expires. The completion panel should offer the next level and unlock it; completing The Last Ice should mark the campaign complete.
5. Fail a mission and confirm no further level unlocks. Previously completed levels remain replayable.
6. Confirm the campaign progress HUD and level list remain fixed to the screen during camera movement and that the browser Console has no errors.

## Verify level results and campaign completion

1. Complete a level's mandatory objectives and confirm the victory panel reports the score, remaining time, ion totals, pressure peak, obstruction totals, and mission completion percentage.
2. Continue to the next unlocked level, replay a completed level, and verify campaign unlocks are unchanged.
3. Fail by pressure redline or timer expiry and confirm the failure panel displays the matching reason and final run statistics. Failure must not unlock a level.
4. Complete all five levels in one campaign run. The Level 5 victory panel should offer **VIEW CAMPAIGN RESULTS**; the finale reports the actual first-completion score, ion totals, elapsed time, success rate, and best-performing level.
5. From the campaign results screen, choose **REPLAY CAMPAIGN** and confirm the campaign restarts at Level 1 with fresh progress. **RETURN TO MAIN MENU** should return without refreshing the page.
6. Confirm score rewards are applied once per focused/lost ion and once per level completion; replaying a completed level must not add another campaign result.

Scoring values are configured in `js/config.js`. Objective-specific rewards remain part of the existing mission configuration. Campaign results are retained in memory for the active page session and use each level's first successful completion.

Campaign progress is persisted in `localStorage` across page reloads for the active browser profile.
