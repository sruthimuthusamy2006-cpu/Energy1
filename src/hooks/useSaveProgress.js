import { useState, useCallback, useEffect } from 'react';
import { loadProgress, saveProgress, resetProgress } from '../utils/storage';
import { TOTAL_LEVELS } from '../data/levels';
import { audioController } from '../utils/audio';

/**
 * Computes newly unlocked achievement IDs based on mission completion & cumulative stats.
 */
function evaluateNewAchievements(prevData, level, gameState, scoreResult) {
  const unlocked = new Set(prevData.achievements);

  if (gameState.batteryPct >= 65) {
    unlocked.add('energy_saver');
  }
  if (gameState.survival.health >= 95) {
    unlocked.add('perfect_survival');
  }
  if (level.isRenewableChallenge && !gameState.usedGenerator) {
    unlocked.add('renewable_expert');
  }
  if (level.id >= 4) {
    unlocked.add('emergency_manager');
  }
  if (level.id === TOTAL_LEVELS) {
    unlocked.add('world_rescuer');
  }

  const nextNoLowBattWins =
    gameState.minBatteryPct >= 25
      ? prevData.stats.noLowBatteryWins + 1
      : prevData.stats.noLowBatteryWins;

  if (nextNoLowBattWins >= 3) {
    unlocked.add('battery_guardian');
  }

  // Check 3-star count after updating current level
  const updatedCompleted = {
    ...prevData.completedLevels,
    [level.id]: {
      stars: Math.max(prevData.completedLevels[level.id]?.stars || 0, scoreResult.stars),
    },
  };
  const threeStarCount = Object.values(updatedCompleted).filter((c) => c.stars >= 3).length;
  if (threeStarCount >= 3) {
    unlocked.add('master_controller');
  }

  return {
    achievements: [...unlocked],
    newlyUnlocked: [...unlocked].filter((id) => !prevData.achievements.includes(id)),
    nextNoLowBattWins,
  };
}

export function useSaveProgress() {
  const [saveData, setSaveData] = useState(() => loadProgress());

  useEffect(() => {
    audioController.applySettings(saveData.settings);
  }, [saveData.settings]);

  const recordMissionComplete = useCallback((level, gameState, scoreResult) => {
    let newlyUnlockedList = [];
    setSaveData((prev) => {
      const existing = prev.completedLevels[level.id];
      const { achievements, newlyUnlocked, nextNoLowBattWins } = evaluateNewAchievements(
        prev,
        level,
        gameState,
        scoreResult
      );
      newlyUnlockedList = newlyUnlocked;

      const updated = {
        ...prev,
        unlockedLevel: Math.min(TOTAL_LEVELS, Math.max(prev.unlockedLevel, level.id + 1)),
        lastPlayedLevel: Math.min(TOTAL_LEVELS, level.id + 1),
        completedLevels: {
          ...prev.completedLevels,
          [level.id]: {
            stars: Math.max(existing?.stars || 0, scoreResult.stars),
            highScore: Math.max(existing?.highScore || 0, scoreResult.totalScore),
            bestBattery: Math.max(existing?.bestBattery || 0, Math.round(gameState.batteryPct)),
            completedAt: new Date().toISOString(),
          },
        },
        achievements,
        stats: {
          ...prev.stats,
          noLowBatteryWins: nextNoLowBattWins,
          totalMissionsCompleted: Object.keys({
            ...prev.completedLevels,
            [level.id]: true,
          }).length,
          totalEnergySavedKwh: Math.round(
            prev.stats.totalEnergySavedKwh + Math.max(0, gameState.batteryKwh)
          ),
        },
      };

      return saveProgress(updated);
    });
    return newlyUnlockedList;
  }, []);

  const updateSettings = useCallback((partial) => {
    setSaveData((prev) => {
      const updated = {
        ...prev,
        settings: {
          ...prev.settings,
          ...partial,
        },
      };
      return saveProgress(updated);
    });
  }, []);

  const setLastPlayedLevel = useCallback((levelId) => {
    setSaveData((prev) =>
      saveProgress({
        ...prev,
        lastPlayedLevel: levelId,
      })
    );
  }, []);

  const clearAllProgress = useCallback(() => {
    const fresh = resetProgress();
    setSaveData(fresh);
    return fresh;
  }, []);

  return {
    saveData,
    recordMissionComplete,
    updateSettings,
    setLastPlayedLevel,
    clearAllProgress,
  };
}
