/**
 * LocalStorage persistence for ENERGY CONSERVATION.
 * Safely validates and restores progress even if stored data is corrupted.
 */

import { TOTAL_LEVELS } from '../data/levels';

export const STORAGE_KEY = 'energy_conservation_save_v1';

export const DEFAULT_SAVE_DATA = {
  version: 1,
  unlockedLevel: 1,
  completedLevels: {}, // { [levelId]: { stars: 1-3, highScore: number, bestBattery: number, completedAt: string } }
  achievements: [], // string[] of achievement IDs
  stats: {
    noLowBatteryWins: 0,
    totalMissionsCompleted: 0,
    totalEnergySavedKwh: 0,
  },
  settings: {
    musicEnabled: true,
    sfxEnabled: true,
    musicVolume: 0.4,
    sfxVolume: 0.65,
    difficultyAssist: false,
    reducedMotion: false,
  },
  lastPlayedLevel: 1,
};

export function sanitizeSaveData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return structuredClone(DEFAULT_SAVE_DATA);
  }

  const unlockedLevel =
    Number.isInteger(raw.unlockedLevel) && raw.unlockedLevel >= 1 && raw.unlockedLevel <= TOTAL_LEVELS
      ? raw.unlockedLevel
      : raw.unlockedLevel > TOTAL_LEVELS
        ? TOTAL_LEVELS
        : 1;

  const completedLevels = {};
  if (raw.completedLevels && typeof raw.completedLevels === 'object' && !Array.isArray(raw.completedLevels)) {
    for (const [key, entry] of Object.entries(raw.completedLevels)) {
      const id = Number(key);
      if (Number.isInteger(id) && id >= 1 && id <= TOTAL_LEVELS && entry && typeof entry === 'object') {
        completedLevels[id] = {
          stars: Number.isInteger(entry.stars) ? Math.max(1, Math.min(3, entry.stars)) : 1,
          highScore: Number.isFinite(entry.highScore) && entry.highScore >= 0 ? Math.round(entry.highScore) : 0,
          bestBattery:
            Number.isFinite(entry.bestBattery) && entry.bestBattery >= 0 && entry.bestBattery <= 100
              ? Math.round(entry.bestBattery)
              : 0,
          completedAt: typeof entry.completedAt === 'string' ? entry.completedAt : new Date().toISOString(),
        };
      }
    }
  }

  const achievements = Array.isArray(raw.achievements)
    ? [...new Set(raw.achievements.filter((id) => typeof id === 'string'))]
    : [];

  const rawStats = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const stats = {
    noLowBatteryWins:
      Number.isFinite(rawStats.noLowBatteryWins) && rawStats.noLowBatteryWins >= 0
        ? Math.floor(rawStats.noLowBatteryWins)
        : 0,
    totalMissionsCompleted:
      Number.isFinite(rawStats.totalMissionsCompleted) && rawStats.totalMissionsCompleted >= 0
        ? Math.floor(rawStats.totalMissionsCompleted)
        : Object.keys(completedLevels).length,
    totalEnergySavedKwh:
      Number.isFinite(rawStats.totalEnergySavedKwh) && rawStats.totalEnergySavedKwh >= 0
        ? Number(rawStats.totalEnergySavedKwh)
        : 0,
  };

  const rawSettings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const settings = {
    musicEnabled: typeof rawSettings.musicEnabled === 'boolean' ? rawSettings.musicEnabled : true,
    sfxEnabled: typeof rawSettings.sfxEnabled === 'boolean' ? rawSettings.sfxEnabled : true,
    musicVolume:
      Number.isFinite(rawSettings.musicVolume) && rawSettings.musicVolume >= 0 && rawSettings.musicVolume <= 1
        ? rawSettings.musicVolume
        : 0.4,
    sfxVolume:
      Number.isFinite(rawSettings.sfxVolume) && rawSettings.sfxVolume >= 0 && rawSettings.sfxVolume <= 1
        ? rawSettings.sfxVolume
        : 0.65,
    difficultyAssist: typeof rawSettings.difficultyAssist === 'boolean' ? rawSettings.difficultyAssist : false,
    reducedMotion: typeof rawSettings.reducedMotion === 'boolean' ? rawSettings.reducedMotion : false,
  };

  const lastPlayedLevel =
    Number.isInteger(raw.lastPlayedLevel) && raw.lastPlayedLevel >= 1 && raw.lastPlayedLevel <= TOTAL_LEVELS
      ? raw.lastPlayedLevel
      : unlockedLevel;

  return {
    version: 1,
    unlockedLevel: Math.max(unlockedLevel, Math.min(TOTAL_LEVELS, Object.keys(completedLevels).length + 1)),
    completedLevels,
    achievements,
    stats,
    settings,
    lastPlayedLevel,
  };
}

export function loadProgress(storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!storage) return structuredClone(DEFAULT_SAVE_DATA);
  try {
    const serialized = storage.getItem(STORAGE_KEY);
    if (!serialized) return structuredClone(DEFAULT_SAVE_DATA);
    const parsed = JSON.parse(serialized);
    return sanitizeSaveData(parsed);
  } catch {
    return structuredClone(DEFAULT_SAVE_DATA);
  }
}

export function saveProgress(data, storage = typeof window !== 'undefined' ? window.localStorage : null) {
  const sanitized = sanitizeSaveData(data);
  if (!storage) return sanitized;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return sanitized;
}

export function resetProgress(storage = typeof window !== 'undefined' ? window.localStorage : null) {
  const fresh = structuredClone(DEFAULT_SAVE_DATA);
  if (!storage) return fresh;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore
  }
  return fresh;
}
