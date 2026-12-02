import { DEFAULT_SETTINGS } from "./settings.js";

const MUSIC_PRESETS = Object.freeze({
  menu: Object.freeze({
    drones: [55, 82.41, 110],
    motif: [329.63, 392, 493.88, 392, 293.66],
    interval: 4600,
    noteDuration: 3.2,
    noteGain: 0.09,
    droneGain: 0.075,
  }),
  gameplay: Object.freeze({
    drones: [49, 73.42, 98],
    motif: [293.66, 349.23, 392, 349.23, 261.63],
    interval: 3900,
    noteDuration: 2.7,
    noteGain: 0.065,
    droneGain: 0.07,
  }),
  danger: Object.freeze({
    drones: [41.2, 61.74, 82.41],
    motif: [261.63, 277.18, 311.13, 277.18, 233.08],
    interval: 3000,
    noteDuration: 2.4,
    noteGain: 0.075,
    droneGain: 0.085,
  }),
  critical: Object.freeze({
    drones: [38.89, 58.27, 77.78],
    motif: [233.08, 246.94, 277.18, 246.94],
    interval: 2450,
    noteDuration: 2,
    noteGain: 0.085,
    droneGain: 0.09,
  }),
  victory: Object.freeze({
    drones: [130.81, 164.81, 196],
    motif: [392, 493.88, 587.33, 783.99],
    interval: 1250,
    noteDuration: 1.65,
    noteGain: 0.13,
    droneGain: 0.09,
    oneShotDuration: 7.5,
  }),
  gameOver: Object.freeze({
    drones: [36.71, 55, 73.42],
    motif: [220, 207.65, 174.61, 164.81],
    interval: 3100,
    noteDuration: 2.8,
    noteGain: 0.08,
    droneGain: 0.085,
    oneShotDuration: 8,
  }),
});

const SOUND_EFFECTS = Object.freeze({
  button: Object.freeze({
    cooldown: 0.045,
    tones: [{ frequency: 660, endFrequency: 470, duration: 0.06, level: 0.055 }],
  }),
  rigMovement: Object.freeze({
    cooldown: 0.72,
    tones: [{ frequency: 142, endFrequency: 104, duration: 0.12, level: 0.07 }],
  }),
  poleActivation: Object.freeze({
    cooldown: 0.08,
    tones: [{ frequency: 410, endFrequency: 790, duration: 0.16, level: 0.075 }],
  }),
  polarityChange: Object.freeze({
    cooldown: 0.08,
    tones: [
      { frequency: 350, endFrequency: 510, duration: 0.11, level: 0.055 },
      { frequency: 520, endFrequency: 680, duration: 0.1, offset: 0.055, level: 0.045 },
    ],
  }),
  fieldDeactivate: Object.freeze({
    cooldown: 0.1,
    tones: [{ frequency: 560, endFrequency: 230, duration: 0.18, level: 0.07 }],
  }),
  ionSpawn: Object.freeze({
    cooldown: 0.12,
    tones: [{ frequency: 330, endFrequency: 620, duration: 0.19, level: 0.05 }],
  }),
  ionEnterTube: Object.freeze({
    cooldown: 0.35,
    tones: [
      { frequency: 440, endFrequency: 660, duration: 0.24, level: 0.055 },
      { frequency: 659.25, endFrequency: 880, duration: 0.2, offset: 0.035, level: 0.035 },
    ],
  }),
  ionFocused: Object.freeze({
    cooldown: 0.35,
    tones: [
      { frequency: 523.25, endFrequency: 659.25, duration: 0.31, level: 0.065 },
      { frequency: 783.99, endFrequency: 987.77, duration: 0.34, offset: 0.06, level: 0.035 },
    ],
  }),
  ionLost: Object.freeze({
    cooldown: 0.4,
    tones: [{ frequency: 520, endFrequency: 190, duration: 0.24, level: 0.045 }],
  }),
  icebergSpawn: Object.freeze({
    cooldown: 0.45,
    tones: [{ frequency: 175, endFrequency: 118, duration: 0.28, level: 0.06 }],
  }),
  icebergCollision: Object.freeze({
    cooldown: 0.28,
    tones: [
      { frequency: 118, endFrequency: 58, duration: 0.2, level: 0.12, type: "triangle" },
      { frequency: 960, endFrequency: 420, duration: 0.09, offset: 0.01, level: 0.045 },
    ],
  }),
  tubeObstruction: Object.freeze({
    cooldown: 0.5,
    tones: [
      { frequency: 240, endFrequency: 175, duration: 0.23, level: 0.07 },
      { frequency: 340, endFrequency: 240, duration: 0.2, offset: 0.09, level: 0.045 },
    ],
  }),
  pressureWarning: Object.freeze({
    cooldown: 0.8,
    tones: [{ frequency: 520, endFrequency: 420, duration: 0.18, level: 0.055 }],
  }),
  criticalPressure: Object.freeze({
    cooldown: 1.2,
    tones: [
      { frequency: 740, endFrequency: 560, duration: 0.24, level: 0.07 },
      { frequency: 740, endFrequency: 560, duration: 0.24, offset: 0.3, level: 0.07 },
    ],
  }),
  timerWarning: Object.freeze({
    cooldown: 0.85,
    tones: [{ frequency: 880, endFrequency: 690, duration: 0.16, level: 0.06 }],
  }),
  levelComplete: Object.freeze({
    cooldown: 1.5,
    tones: [
      { frequency: 523.25, endFrequency: 523.25, duration: 0.42, level: 0.08 },
      { frequency: 659.25, endFrequency: 659.25, duration: 0.42, offset: 0.12, level: 0.07 },
      { frequency: 783.99, endFrequency: 783.99, duration: 0.55, offset: 0.24, level: 0.075 },
    ],
  }),
  gameOver: Object.freeze({
    cooldown: 2,
    tones: [
      { frequency: 220, endFrequency: 110, duration: 0.75, level: 0.085, type: "triangle" },
      { frequency: 164.81, endFrequency: 82.41, duration: 0.9, offset: 0.16, level: 0.07, type: "triangle" },
    ],
  }),
});

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function normalizeSettings(settings) {
  const normalized = { ...DEFAULT_SETTINGS, ...settings };
  for (const key of ["masterVolume", "musicVolume", "soundEffectsVolume"]) {
    if (!Number.isFinite(normalized[key]) || normalized[key] < 0 || normalized[key] > 100) {
      throw new RangeError(`Audio setting "${key}" must be between 0 and 100.`);
    }
  }
  if (typeof normalized.muted !== "boolean") {
    throw new TypeError('Audio setting "muted" must be a boolean.');
  }
  return Object.freeze(normalized);
}

export function createAudioManager({
  settings = DEFAULT_SETTINGS,
  AudioContextConstructor = null,
  onStatus = () => {},
} = {}) {
  let audioContext = null;
  let masterBus = null;
  let musicBus = null;
  let effectsBus = null;
  let activeTrack = null;
  let pendingMusic = null;
  let unlockPromise = null;
  let destroyed = false;
  let currentPressureBand = "stable";
  let warningTimes = new Set();
  let status = "Audio will start after your first interaction.";
  const tracks = new Set();
  const lastSoundTimes = new Map();
  let currentSettings = normalizeSettings(settings);

  function reportStatus(message) {
    if (status === message) {
      return;
    }
    status = message;
    onStatus(message);
  }

  function setGain(gainNode, value, timeConstant = 0.08) {
    if (!audioContext || !gainNode) {
      return;
    }
    try {
      const now = audioContext.currentTime;
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setTargetAtTime(value, now, timeConstant);
    } catch (error) {
      reportStatus(`An audio volume could not be changed: ${error.message}.`);
    }
  }

  function applyVolumeSettings() {
    if (!audioContext) {
      return;
    }
    setGain(masterBus, currentSettings.muted ? 0 : currentSettings.masterVolume / 100);
    setGain(musicBus, currentSettings.musicVolume / 100);
    setGain(effectsBus, currentSettings.soundEffectsVolume / 100);
    reportStatus(currentSettings.muted
      ? "Audio is muted."
      : "Procedural audio is ready.");
  }

  function ensureAudioContext() {
    if (destroyed) {
      reportStatus("Audio is stopped for this page session.");
      return false;
    }
    if (audioContext) {
      return true;
    }

    const ContextConstructor = AudioContextConstructor
      || (typeof globalThis !== "undefined"
        ? globalThis.AudioContext || globalThis.webkitAudioContext
        : null);
    if (typeof ContextConstructor !== "function") {
      reportStatus("Web Audio is unavailable in this browser; continuing silently.");
      return false;
    }

    try {
      audioContext = new ContextConstructor();
      masterBus = audioContext.createGain();
      musicBus = audioContext.createGain();
      effectsBus = audioContext.createGain();
      musicBus.connect(masterBus);
      effectsBus.connect(masterBus);
      masterBus.connect(audioContext.destination);
      applyVolumeSettings();
      return true;
    } catch (error) {
      audioContext = null;
      masterBus = null;
      musicBus = null;
      effectsBus = null;
      reportStatus(`Audio is unavailable: ${error.message}. Continuing silently.`);
      return false;
    }
  }

  function disconnectNode(node) {
    if (!node) {
      return;
    }
    try {
      node.disconnect();
    } catch (error) {
      reportStatus(`An audio node could not be disconnected: ${error.message}.`);
    }
  }

  function stopNode(node) {
    if (!node) {
      return;
    }
    try {
      node.stop();
    } catch (error) {
      reportStatus(`An audio node could not be stopped: ${error.message}.`);
    }
    disconnectNode(node);
  }

  function disposeTrack(track) {
    if (track.disposed) {
      return;
    }
    track.disposed = true;
    clearTimeout(track.sequenceTimer);
    clearTimeout(track.cleanupTimer);
    clearTimeout(track.oneShotTimer);
    for (const voice of track.voices) {
      stopNode(voice);
    }
    for (const gain of track.voiceGains) {
      disconnectNode(gain);
    }
    for (const oscillator of track.transientOscillators) {
      stopNode(oscillator);
    }
    for (const gain of track.transientGains) {
      disconnectNode(gain);
    }
    track.voices.length = 0;
    track.voiceGains.length = 0;
    track.transientOscillators.clear();
    track.transientGains.clear();
    disconnectNode(track.gain);
    tracks.delete(track);
    if (activeTrack === track) {
      activeTrack = null;
    }
  }

  function fadeTrack(track, duration) {
    if (!track || track.disposed || track.stopping) {
      return;
    }
    track.stopping = true;
    clearTimeout(track.sequenceTimer);
    if (audioContext && audioContext.state !== "closed") {
      try {
        const now = audioContext.currentTime;
        track.gain.gain.cancelScheduledValues(now);
        track.gain.gain.setTargetAtTime(0, now, Math.max(0.015, duration / 4));
      } catch (error) {
        reportStatus(`Music could not fade out: ${error.message}.`);
      }
    }
    track.cleanupTimer = setTimeout(
      () => disposeTrack(track),
      Math.max(0, duration * 1000) + 80,
    );
  }

  function scheduleMotifNote(track) {
    if (track.stopping || track.paused || track.disposed || !audioContext) {
      return;
    }
    const preset = MUSIC_PRESETS[track.name];
    const frequency = preset.motif[track.noteIndex % preset.motif.length];
    track.noteIndex += 1;
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const duration = preset.noteDuration;
    const start = now + 0.025;
    const end = start + duration;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.linearRampToValueAtTime(frequency * 0.997, end);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(preset.noteGain, start + 0.62);
    gain.gain.linearRampToValueAtTime(0.0001, end);
    oscillator.connect(gain);
    gain.connect(track.gain);
    track.transientOscillators.add(oscillator);
    track.transientGains.add(gain);
    oscillator.addEventListener("ended", () => {
      track.transientOscillators.delete(oscillator);
      track.transientGains.delete(gain);
      disconnectNode(oscillator);
      disconnectNode(gain);
    }, { once: true });
    oscillator.start(start);
    oscillator.stop(end + 0.04);

    track.sequenceTimer = setTimeout(
      () => {
        try {
          scheduleMotifNote(track);
        } catch (error) {
          reportStatus(`Music could not continue: ${error.message}.`);
          stopMusic(0);
        }
      },
      preset.interval,
    );
  }

  function startMusicTrack(name) {
    if (!audioContext || audioContext.state !== "running") {
      pendingMusic = name;
      return false;
    }
    if (activeTrack && activeTrack.name === name && !activeTrack.stopping) {
      if (activeTrack.paused) {
        resumeMusic();
      }
      return true;
    }

    for (const track of tracks) {
      if (track !== activeTrack) {
        disposeTrack(track);
      }
    }
    const previousTrack = activeTrack;
    const preset = MUSIC_PRESETS[name];
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.connect(musicBus);
    const track = {
      name,
      gain,
      voices: [],
      voiceGains: [],
      transientOscillators: new Set(),
      transientGains: new Set(),
      sequenceTimer: 0,
      cleanupTimer: 0,
      oneShotTimer: 0,
      noteIndex: 0,
      paused: false,
      stopping: false,
      disposed: false,
    };
    tracks.add(track);
    activeTrack = track;

    for (let index = 0; index < preset.drones.length; index += 1) {
      const oscillator = audioContext.createOscillator();
      const voiceGain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = preset.drones[index];
      oscillator.detune.value = index % 2 === 0 ? -3 : 3;
      voiceGain.gain.value = preset.droneGain / preset.drones.length;
      oscillator.connect(voiceGain);
      voiceGain.connect(track.gain);
      oscillator.start();
      track.voices.push(oscillator);
      track.voiceGains.push(voiceGain);
    }

    const now = audioContext.currentTime;
    track.gain.gain.setTargetAtTime(1, now, 0.28);
    if (previousTrack) {
      fadeTrack(previousTrack, 0.7);
    }
    scheduleMotifNote(track);

    if (preset.oneShotDuration) {
      track.oneShotTimer = setTimeout(() => {
        if (activeTrack === track) {
          stopMusic(1.2);
        }
      }, preset.oneShotDuration * 1000);
    }
    return true;
  }

  async function unlock() {
    if (!ensureAudioContext()) {
      return false;
    }
    if (unlockPromise) {
      return unlockPromise;
    }

    unlockPromise = (async () => {
      try {
        if (audioContext.state !== "running") {
          await audioContext.resume();
        }
        applyVolumeSettings();
        if (pendingMusic) {
          const nextMusic = pendingMusic;
          pendingMusic = null;
          startMusicTrack(nextMusic);
        } else if (activeTrack && activeTrack.paused) {
          resumeMusic();
        }
        return audioContext.state === "running";
      } catch (error) {
        reportStatus(`Audio could not start: ${error.message}. Continuing silently.`);
        return false;
      } finally {
        unlockPromise = null;
      }
    })();
    return unlockPromise;
  }

  function playMusic(name) {
    if (!Object.prototype.hasOwnProperty.call(MUSIC_PRESETS, name)) {
      throw new RangeError(`Unknown Fjordbound music state "${name}".`);
    }
    pendingMusic = name;
    if (!audioContext || audioContext.state !== "running") {
      return false;
    }
    pendingMusic = null;
    try {
      return startMusicTrack(name);
    } catch (error) {
      reportStatus(`Music could not play: ${error.message}. Continuing silently.`);
      return false;
    }
  }

  function pauseMusic() {
    if (!activeTrack || activeTrack.paused || activeTrack.stopping) {
      return false;
    }
    activeTrack.paused = true;
    clearTimeout(activeTrack.sequenceTimer);
    if (audioContext && audioContext.state === "running") {
      setGain(activeTrack.gain, 0, 0.06);
    }
    return true;
  }

  function resumeMusic() {
    if (!activeTrack || !activeTrack.paused || activeTrack.stopping) {
      return false;
    }
    if (!audioContext || audioContext.state !== "running") {
      pendingMusic = activeTrack.name;
      void unlock();
      return false;
    }
    activeTrack.paused = false;
    setGain(activeTrack.gain, 1, 0.12);
    scheduleMotifNote(activeTrack);
    return true;
  }

  function stopMusic(fadeDuration = 0.45) {
    pendingMusic = null;
    if (!activeTrack) {
      return false;
    }
    const track = activeTrack;
    activeTrack = null;
    fadeTrack(track, fadeDuration);
    return true;
  }

  function playSfx(name, { cooldownKey = name } = {}) {
    const sound = SOUND_EFFECTS[name];
    if (!sound) {
      throw new RangeError(`Unknown Fjordbound sound effect "${name}".`);
    }
    if (
      currentSettings.muted
      || currentSettings.masterVolume === 0
      || currentSettings.soundEffectsVolume === 0
      || !audioContext
      || (audioContext.state !== "running" && !unlockPromise)
    ) {
      return false;
    }

    const now = audioContext.currentTime;
    const previousTime = lastSoundTimes.get(cooldownKey);
    if (previousTime !== undefined && now - previousTime < sound.cooldown) {
      return false;
    }
    lastSoundTimes.set(cooldownKey, now);

    try {
      for (const tone of sound.tones) {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const start = now + (tone.offset || 0);
        const end = start + tone.duration;
        oscillator.type = tone.type || "sine";
        oscillator.frequency.setValueAtTime(tone.frequency, start);
        if (tone.endFrequency > 0) {
          oscillator.frequency.exponentialRampToValueAtTime(tone.endFrequency, end);
        }
        gain.gain.setValueAtTime(Math.max(0.0001, tone.level), start);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        oscillator.connect(gain);
        gain.connect(effectsBus);
        oscillator.addEventListener("ended", () => {
          disconnectNode(oscillator);
          disconnectNode(gain);
        }, { once: true });
        oscillator.start(start);
        oscillator.stop(end + 0.025);
      }
      return true;
    } catch (error) {
      reportStatus(`An audio effect could not play: ${error.message}.`);
      return false;
    }
  }

  function setSettings(nextSettings) {
    currentSettings = normalizeSettings({ ...currentSettings, ...nextSettings });
    applyVolumeSettings();
    if (!audioContext) {
      reportStatus(currentSettings.muted
        ? "Audio is muted."
        : "Audio will start after your first interaction.");
    }
    return currentSettings;
  }

  function setMuted(muted) {
    if (typeof muted !== "boolean") {
      throw new TypeError("Audio mute state must be a boolean.");
    }
    return setSettings({ muted });
  }

  function updatePressure(percentage) {
    if (!Number.isFinite(percentage)) {
      throw new TypeError("Audio pressure feedback requires a finite percentage.");
    }
    const nextBand = percentage >= 90
      ? "critical"
      : percentage >= 70
        ? "danger"
        : percentage >= 40
          ? "warning"
          : "stable";
    if (nextBand === currentPressureBand) {
      return false;
    }

    currentPressureBand = nextBand;
    if (nextBand === "critical") {
      playSfx("criticalPressure", { cooldownKey: "pressure-critical" });
      playMusic("critical");
    } else if (nextBand === "danger") {
      playSfx("pressureWarning", { cooldownKey: "pressure-danger" });
      playMusic("danger");
    } else if (nextBand === "stable" || nextBand === "warning") {
      if (nextBand === "warning") {
        playSfx("pressureWarning", { cooldownKey: "pressure-warning" });
      }
      if (activeTrack?.name === "danger" || activeTrack?.name === "critical") {
        playMusic("gameplay");
      }
    }
    return true;
  }

  function handleTimerWarnings(warnings) {
    if (!Array.isArray(warnings)) {
      throw new TypeError("Timer audio warnings must be supplied as an array.");
    }
    for (const threshold of warnings) {
      if (!Number.isFinite(threshold) || warningTimes.has(threshold)) {
        continue;
      }
      warningTimes.add(threshold);
      playSfx("timerWarning", { cooldownKey: `timer-${threshold}` });
    }
  }

  function resetLevelSignals() {
    currentPressureBand = "stable";
    warningTimes = new Set();
  }

  function destroy() {
    if (destroyed) {
      return;
    }
    destroyed = true;
    pendingMusic = null;
    for (const track of tracks) {
      clearTimeout(track.sequenceTimer);
      clearTimeout(track.cleanupTimer);
      clearTimeout(track.oneShotTimer);
      disposeTrack(track);
    }
    activeTrack = null;
    lastSoundTimes.clear();
    if (audioContext && audioContext.state !== "closed") {
      const closingContext = audioContext;
      audioContext = null;
      void closingContext.close().catch((error) => {
        reportStatus(`Audio could not be closed cleanly: ${error.message}.`);
      });
    }
    reportStatus("Audio is stopped for this page session.");
  }

  return {
    unlock,
    playMusic,
    pauseMusic,
    resumeMusic,
    stopMusic,
    playSfx,
    setSettings,
    setMuted,
    updatePressure,
    handleTimerWarnings,
    resetLevelSignals,
    destroy,
    getStatus() {
      return status;
    },
    getSnapshot() {
      return Object.freeze({
        status,
        contextState: audioContext ? audioContext.state : "not-created",
        currentMusic: activeTrack ? activeTrack.name : pendingMusic,
        activeTrackCount: tracks.size,
        muted: currentSettings.muted,
        masterVolume: currentSettings.masterVolume,
        musicVolume: currentSettings.musicVolume,
        soundEffectsVolume: currentSettings.soundEffectsVolume,
      });
    },
  };
}
