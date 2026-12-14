# Fjordbound — Phase 24 QA Report

**Date:** 2026-12-14  
**Scope:** Phase 24 Batch 1 (Priority Bug Fixes) & Batch 2 (QA Audit & Verification)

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

---

## 4. Bugs Discovered

### Fixed in Batch 1
1. **`KeyW` Control Conflict (`js/main.js`, `js/player.js`, `index.html`, `README.md`)** — `KeyW` triggered both upward movement and NE polarity toggle.
2. **Uncapped Delta-Time in Level Transitions (`js/main.js`)** — `updateLevelTransition()` received raw `elapsedTime` instead of clamped `deltaTime`.
3. **Missing Pause Overlay (`index.html`, `style.css`, `js/main.js`)** — `Esc` paused gameplay without showing a pause modal or Resume / Restart Level / Main Menu buttons.
4. **Non-Persistent Campaign Progress (`js/campaign-manager.js`, `README.md`)** — Campaign unlocks and completions were lost on page refresh.

### Discovered in Batch 2 Code Audit (Unfixed / Pending Live Verification)
5. **`pressure-limit` Objective Soft-Lock UX (`js/missions.js`, `js/mission-hud.js`)** — Once `maxPressureReached` reaches or exceeds a level's `pressure-limit` target (e.g., 70% on Level 1), `isEndConditionSatisfied()` returns `false` permanently for that attempt, yet `mission-hud.js` continues showing `IN PROGRESS` instead of `FAILED` / `BREACHED` (and the level does not fail until the timer expires).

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

- Execute the live browser QA checklist above and record actual `PASS`/`FAIL` results.
- Decide and fix the `pressure-limit` objective breach UX in `js/missions.js` / `js/mission-hud.js`.
- Tune difficulty and pacing across Levels 1–5 in `js/config.js` based on live playtesting.
- Keep **Phase 25** paused until Phase 24 is signed off.
