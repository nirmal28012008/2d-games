const SETTINGS_STORAGE_KEY = "fjordbound.settings.v1";

export const DEFAULT_SETTINGS = Object.freeze({
  masterVolume: 75,
  musicVolume: 45,
  soundEffectsVolume: 80,
  muted: false,
  fullscreen: false,
  particleEffects: true,
  screenShake: true,
});

const VOLUME_KEYS = Object.freeze([
  "masterVolume",
  "musicVolume",
  "soundEffectsVolume",
]);
const BOOLEAN_KEYS = Object.freeze([
  "muted",
  "fullscreen",
  "particleEffects",
  "screenShake",
]);
const SETTING_KEYS = Object.freeze([...VOLUME_KEYS, ...BOOLEAN_KEYS]);

function isValidSetting(key, value) {
  if (VOLUME_KEYS.includes(key)) {
    return Number.isFinite(value) && value >= 0 && value <= 100;
  }
  return BOOLEAN_KEYS.includes(key) && typeof value === "boolean";
}

function normalizeSettings(savedSettings) {
  if (
    !savedSettings
    || typeof savedSettings !== "object"
    || Array.isArray(savedSettings)
  ) {
    return {
      settings: { ...DEFAULT_SETTINGS },
      warning: "Saved settings are invalid; defaults are active.",
    };
  }

  const settings = { ...DEFAULT_SETTINGS };
  const invalidKeys = [];
  for (const key of SETTING_KEYS) {
    if (!(key in savedSettings)) {
      continue;
    }
    if (isValidSetting(key, savedSettings[key])) {
      settings[key] = savedSettings[key];
    } else {
      invalidKeys.push(key);
    }
  }

  return {
    settings,
    warning: invalidKeys.length > 0
      ? `Invalid saved preferences (${invalidKeys.join(", ")}); defaults are used for those settings.`
      : "",
  };
}

export function createSettingsStore(storage) {
  let settings = Object.freeze({ ...DEFAULT_SETTINGS });
  let storageReference = storage;
  let statusMessage = "";

  if (storageReference === undefined) {
    try {
      storageReference = window.localStorage;
    } catch (error) {
      storageReference = null;
      statusMessage = `Settings storage is unavailable: ${error.message}`;
    }
  }

  if (storageReference) {
    try {
      const saved = storageReference.getItem(SETTINGS_STORAGE_KEY);
      if (saved !== null) {
        let parsed;
        try {
          parsed = JSON.parse(saved);
        } catch (error) {
          statusMessage = `Saved settings could not be parsed: ${error.message}`;
        }
        if (parsed !== undefined) {
          const normalized = normalizeSettings(parsed);
          settings = Object.freeze(normalized.settings);
          statusMessage = normalized.warning;
        }
      }
    } catch (error) {
      statusMessage = `Saved settings could not be read: ${error.message}`;
    }
  }

  function update(key, value) {
    if (!SETTING_KEYS.includes(key) || !isValidSetting(key, value)) {
      throw new TypeError(`Invalid Fjordbound setting "${key}".`);
    }
    settings = Object.freeze({ ...settings, [key]: value });

    if (!storageReference) {
      if (!statusMessage) {
        statusMessage = "Settings are active for this session but cannot be saved.";
      }
      return settings;
    }

    try {
      storageReference.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      statusMessage = "";
    } catch (error) {
      statusMessage = `Settings are active for this session but could not be saved: ${error.message}`;
    }
    return settings;
  }

  return {
    getSettings() {
      return settings;
    },
    getStatusMessage() {
      return statusMessage;
    },
    update,
  };
}
