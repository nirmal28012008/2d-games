# Fjordbound — Phase 24 QA Report

**Date:** 2026-12-14  
**Scope:** Phase 24 Batch 1 (Priority Bug Fixes & Initial Verification)

---

## 1. Bugs Discovered

1. **`KeyW` Control Conflict (`js/main.js`, `js/player.js`, `index.html`, `README.md`)**
   - `KeyW` was bound to upward rig movement in `js/player.js` and simultaneously bound to toggling North-East pole polarity in `js/main.js`. Moving upward unintentionally flipped the North-East pole polarity on every press.
2. **Uncapped Delta-Time in Level Transitions (`js/main.js`)**
   - `gameLoop()` passed raw `elapsedTime` instead of clamped `deltaTime` to `updateLevelTransition()`, allowing large frame gaps (e.g., tab switching) to skip transition phases abruptly.
3. **Missing Pause Overlay (`index.html`, `style.css`, `js/main.js`)**
   - Pressing `Escape` paused the simulation, timer, and music, but only updated the mission HUD status text (`PAUSED`) without displaying a dedicated pause screen or Resume / Restart Level / Main Menu controls.
4. **Non-Persistent Campaign Progress (`js/campaign-manager.js`, `README.md`)**
   - Unlocked levels, completed levels, and first-completion campaign results were stored only in memory and lost on browser refresh, unlike player settings in `js/settings.js`.

---

## 2. Bugs Fixed

1. **Resolved `KeyW` Conflict (`Q` / `E` / `R` / `T` Polarity Mapping)**
   - Updated `POLARITY_KEYS` in `js/main.js` to `KeyQ` (NW), `KeyE` (NE), `KeyR` (SW), and `KeyT` (SE), preserving `WASD` + Arrow keys for movement.
   - Updated the How to Play manual and Field HUD control labels in `index.html`, plus the verification instructions in `README.md`.
2. **Clamped Level Transition Delta-Time**
   - Updated `gameLoop()` in `js/main.js` to pass clamped `deltaTime` to `updateLevelTransition(deltaTime)` and added a finite, non-negative guard inside `updateLevelTransition()`.
3. **Added Dedicated Pause Overlay**
   - Added `#pause-overlay` with `RESUME`, `RESTART LEVEL`, and `MAIN MENU` buttons in `index.html`.
   - Styled `.pause-overlay` and `.pause-overlay__panel` in `style.css` to match existing overlays and `prefers-reduced-motion` rules.
   - Wired `pauseGameplay()`, `resumeGameplay()`, `showPauseOverlay()`, and `hidePauseOverlay()` in `js/main.js` with single-registration button listeners, keeping simulation and timer frozen while paused and hiding the overlay on level load, restart, transition, or return to main menu.
4. **Added `localStorage` Campaign Persistence**
   - Updated `createCampaignManager(config, storage)` in `js/campaign-manager.js` to persist `currentLevelId`, `unlockedLevels`, `completedLevels`, and `completedLevelResults` under `fjordbound.campaign.v1`.
   - Added validation for missing, malformed, or out-of-range saved data so invalid entries fall back safely without breaking campaign state.
   - Updated `README.md` to reflect `localStorage` persistence.

---

## 3. Files Modified & Created

- **Modified:** `js/main.js` (remapped polarity keys to `Q`/`E`/`R`/`T`, clamped `updateLevelTransition(deltaTime)`, wired `#pause-overlay` controls).
- **Modified:** `index.html` (updated How to Play and Field HUD polarity labels, added `#pause-overlay` modal).
- **Modified:** `style.css` (styled `.pause-overlay` and `.pause-overlay__panel` matching existing modals).
- **Modified:** `js/campaign-manager.js` (added validated `localStorage` persistence under `fjordbound.campaign.v1`).
- **Modified:** `README.md` (updated polarity controls and campaign persistence notes).
- **Created:** `QA_REPORT.md` (this report).

---

## 4. Checks Actually Performed & Results

| Check | Method | Result |
| --- | --- | --- |
| ES module import integrity | PowerShell scan of all relative `./` imports across 33 files in `js/*.js` | **Passed** (`ALL_IMPORTS_VALID (33 modules checked)`) |
| Required DOM element IDs | PowerShell check of 14 required IDs in `index.html` (including `pause-overlay`) | **Passed** (`ALL_HTML_IDS_PRESENT (14 checked)`) |

---

## 5. Tests Not Performed

The following runtime tests **could not be executed** in this environment because `chrome_devtools` browser automation tools and local `node`/`python` runtimes are unavailable:
- Live browser launch and DevTools Console error inspection.
- Interactive verification of Main Menu, Level Selection, Settings, Credits, and How to Play.
- Live gameplay playthroughs across all 5 levels (`frozenPassage`, `shiftingCurrents`, `calvingFrontier`, `pressureAbyss`, `theLastIce`).
- Runtime verification of `Q`/`E`/`R`/`T` polarity controls, `WASD` movement, `Esc` pause overlay, `localStorage` persistence across page reload, victory/game-over overlays, audio playback, and level transitions.

---

## 6. Remaining Phase 24 Tasks

- **Live Browser QA:** Serve the project via VS Code Live Server (or another local HTTP server) and run the full DevTools Console + playthrough checklist across all 5 levels.
- **Difficulty & Pacing Balancing:** After live playtesting, tune ion spawn intervals, capture radii, pressure rise/recovery rates, iceberg frequencies, and mission timers in `js/config.js` as needed.
- **Phase 25 Readiness:** Do **not** begin Phase 25 until live browser QA and difficulty balancing are completed and recorded in this report.
