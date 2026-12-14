# Fjordbound — Phase 24 QA Report

**Date:** 2026-12-14  
**Scope:** Phase 24 (QA, Bug Fixes, Mission Logic, Balancing Audit) & Phase 25 (Final Polish & Release Readiness)

---

## 1. Testing Environment

- **OS:** Windows
- **Repository Branch:** `main` (Batch 1 commits `e0d9191`, `7e6ac30`)
- **Browser Automation / Runtimes:** `chrome_devtools` MCP server tools are unavailable in this environment, and `node` / `python` runtimes are not installed/accessible.
- **Implication:** Live browser execution, DevTools Console inspection, and interactive playthroughs could **not** be performed in this session. All live browser test items are honestly marked `NOT TESTED` below.

---

## 2. Batch 2 Test Results Table

| Feature | Result | Details |
|---|---|---|
| Main Menu | NOT TESTED | Live browser interaction unavailable; HTML/JS wiring verified statically (`index.html`, `js/menu.js`). |
| Controls | NOT TESTED | Live keyboard testing unavailable; `Q`/`E`/`R`/`T` polarity remapping and `WASD`/Arrow movement verified in `js/main.js` and `js/player.js`. |
| Pause System | NOT TESTED | Live `Esc` and button testing unavailable; `#pause-overlay`, `pauseGameplay()`, `resumeGameplay()`, and timer/audio pause calls verified in `index.html`, `style.css`, and `js/main.js`. |
| Persistence | NOT TESTED | Live browser reload testing unavailable; `localStorage` (`fjordbound.campaign.v1`) read/write/validation verified in `js/campaign-manager.js`. |
| Level 1 | NOT TESTED | `frozenPassage` preset and mission objectives verified in `js/config.js`; live playthrough pending. |
| Level 2 | NOT TESTED | `shiftingCurrents` preset and mission objectives verified in `js/config.js`; live playthrough pending. |
| Level 3 | NOT TESTED | `calvingFrontier` preset and mission objectives verified in `js/config.js`; live playthrough pending. |
| Level 4 | NOT TESTED | `pressureAbyss` preset and mission objectives verified in `js/config.js`; live playthrough pending. |
| Level 5 | NOT TESTED | `theLastIce` preset and mission objectives verified in `js/config.js`; live playthrough pending. |
| Audio | NOT TESTED | Web Audio playback and volume sliders could not be tested without a live browser (`js/audio-manager.js`). |
| Performance | NOT TESTED | FPS, resize behavior, and memory stability could not be measured without a live browser. |

---

## 3. Static Checks Actually Performed

| Check | Method | Result |
|---|---|---|
| ES module import integrity | PowerShell scan of all relative `./` imports across 33 files in `js/*.js` | **PASS** (`IMPORTS_MISSING=0`) |
| Required DOM element IDs | PowerShell check of 14 required IDs in `index.html` (including `pause-overlay`) | **PASS** (`IDS_MISSING=0`) |
| Pause overlay data attributes | PowerShell check for `data-pause-level`, `data-pause-resume`, `data-pause-restart`, `data-pause-menu` | **PASS** (`PAUSE_ATTRS_MISSING=0`) |
| `pressure-limit` failure wiring | PowerShell check of `PRESSURE_LIMIT` in `js/missions.js` + `js/main.js` and `objective.failed` in `js/mission-hud.js` | **PASS** (`PRESSURE_LIMIT_WIRED=True`) |

---

## 4. Bugs Discovered

### Fixed in Batch 1
1. **`KeyW` Control Conflict (`js/main.js`, `js/player.js`, `index.html`, `README.md`)** — `KeyW` triggered both upward movement and NE polarity toggle.
2. **Uncapped Delta-Time in Level Transitions (`js/main.js`)** — `updateLevelTransition()` received raw `elapsedTime` instead of clamped `deltaTime`.
3. **Missing Pause Overlay (`index.html`, `style.css`, `js/main.js`)** — `Esc` paused gameplay without showing a pause modal or Resume / Restart Level / Main Menu buttons.
4. **Non-Persistent Campaign Progress (`js/campaign-manager.js`, `README.md`)** — Campaign unlocks and completions were lost on page refresh.

### Fixed in Batch 3
5. **`pressure-limit` Objective Soft-Lock (`js/missions.js`, `js/mission-hud.js`, `js/main.js`, `style.css`)**
   - **Root Cause:** `createMissionManager()` lacked a `failed` flag on objectives, and `updateMissionProgress()` only checked `isEndConditionSatisfied()` for `pressure-limit` (`maxPressureReached / maxPressure * 100 < target`) without failing the objective or ending the mission when `maxPressureReached` reached `target`. Because `maxPressureReached` is monotonically non-decreasing, the level became unwinnable while the HUD still showed `IN PROGRESS` until the timer expired.
   - **Exact Fix:** Initialized `failed: false` on objectives in `js/missions.js`; when a mandatory `pressure-limit` objective is breached in `updateMissionProgress()`, it now marks `objective.failed = true`, sets `state.gameOver = true`, `state.gameOverReason = "PRESSURE_LIMIT"`, `mission.timerStarted = false`, and `mission.status = "FAILED"`, and returns `false` immediately so victory and duplicate failure triggers cannot fire. Added `PRESSURE_LIMIT` messaging to `FAILURE_MESSAGES` and `clearPressedKeys()` on `gameOver` in `js/main.js`, updated `js/mission-hud.js` to display `FAILED` with `.is-failed`, and styled `.mission-hud__objective.is-failed` in `style.css`.

### Fixed in Phase 25 (Performance & Polish)
6. **Per-Frame DOM Churn on Game Over (`js/main.js`)**
   - `updateFailureOverlay()` previously formatted score and updated 10 DOM nodes on every `requestAnimationFrame` while `gameState.gameOver` was true. Added `failureOverlayPopulated` so failure statistics are written once per failure, and focused `failureRestartButton` when the overlay becomes visible.
7. **Release Documentation (`README.md`, `QA_REPORT.md`)**
   - Added Controls, Known Limitations, and updated persistence/QA details for release.
### Other Mission Logic & Difficulty Audit Findings (Batch 3)
- **Mission Logic Across Levels 1–5:** Verified all objective types (`count`, `deadline`, `pressure-limit`, `route-usable`) and metrics (`focusedIons`, `tubeNavigations`, `icebergObstructions`, `clearedTubeSections`) across all 5 levels in `js/config.js` against `js/missions.js`. No other impossible or contradictory objective states were found.
- **Difficulty & Pacing Progression (Provisional Static Audit — Not Playtested):**
  - *Level 1 (`frozenPassage`, Beginner, 180s):* 10 focused ions, <70% pressure, small icebergs only (`13–15s`), generous `captureRadius: 175`. Well-suited as a tutorial.
  - *Level 2 (`shiftingCurrents`, Easy–Medium, 200s):* 20 focused ions, <75% pressure, 1 full tube navigation, medium/occasional large icebergs (`10–13s`), `captureRadius: 150`.
  - *Level 3 (`calvingFrontier`, Medium, 210s):* 25 focused ions, 1 iceberg obstruction, <80% pressure, `captureRadius: 125`, `8–11s` icebergs.
  - *Level 4 (`pressureAbyss`, Hard, 240s):* 30 focused ions, <95% pressure (intentionally above 90% critical warning), clear 2 obstructed sections, maintain usable route, `captureRadius: 105`.
  - *Level 5 (`theLastIce`, Expert, 270s):* 40 focused ions, <90% pressure, maintain usable route, `captureRadius: 90`, `tube.width: 30`, `1.25s` ion spawn interval. Steep Expert jump; left unchanged pending live playtesting so no unverified balance changes are introduced.

---

## 5. Fixes Applied (Batch 1)

- **Polarity Remapping:** Updated `POLARITY_KEYS` in `js/main.js` to `KeyQ` (NW), `KeyE` (NE), `KeyR` (SW), and `KeyT` (SE); updated `index.html` and `README.md`.
- **Delta-Time Clamping:** Updated `gameLoop()` in `js/main.js` to pass clamped `deltaTime` to `updateLevelTransition(deltaTime)`.
- **Pause Overlay:** Added `#pause-overlay` in `index.html`, styled it in `style.css`, and wired `pauseGameplay()` / `resumeGameplay()` in `js/main.js` without duplicate listeners.
- **Campaign Persistence:** Added validated `localStorage` persistence (`fjordbound.campaign.v1`) in `js/campaign-manager.js` and updated `README.md`.

---

## 6. Manual Browser Testing Instructions

1. Open the project folder in VS Code and launch `index.html` with **Live Server** (HTTP, not `file://`).
2. Open **Browser DevTools → Console** and confirm zero errors on load.
3. Verify **Main Menu** navigation: `PLAY`, `LEVEL SELECTION` (Level 1 unlocked, 2–5 locked), `HOW TO PLAY` (shows `Q`, `E`, `R`, `T`), `SETTINGS` (volume/toggles persist on reload), `CREDITS`.
4. Start **Level 1** and test **Controls**: `WASD` / Arrows move without changing polarity; `Q`/`E`/`R`/`T` toggle NW/NE/SW/SE polarity; `1`–`4` activate poles; `0` deactivates all; `I` spawns ion; `B` spawns iceberg; `M`/`C`/`P` toggle debug overlays.
5. Test **Pause System**: Press `Esc` to open `#pause-overlay` (verify timer, ions, and music pause); test **RESUME**, **RESTART LEVEL**, and **MAIN MENU**.
6. Test **Persistence**: Complete Level 1, refresh the browser, and confirm Level 1 remains completed and Level 2 remains unlocked while Settings remain intact. Also test corrupting `localStorage["fjordbound.campaign.v1"]` in DevTools Application tab and refreshing to confirm safe fallback.
7. Play through **Levels 1–5** (`Frozen Passage`, `Shifting Currents`, `Calving Frontier`, `Pressure Abyss`, `The Last Ice`) and verify victory, failure (`PRESSURE` and `TIMEOUT`), audio, 16:9 responsiveness, and campaign finale results.

---

## 7. Remaining Phase 24 Tasks

- Execute the live browser QA checklist above (including verifying `PRESSURE_LIMIT` failure overlay and `FAILED` objective state) and record actual `PASS`/`FAIL` results.
- Tune difficulty and pacing across Levels 1–5 in `js/config.js` based on live playtesting.
- Keep **Phase 25** paused until Phase 24 is signed off.
