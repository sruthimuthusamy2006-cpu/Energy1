import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/data/levels';
import { ELECTRICAL_SYSTEMS } from '../src/data/systems';
import {
  createInitialGameState,
  stepGameState,
  toggleSystemState,
  toggleGeneratorState,
  activateEmergencyReserve,
} from '../src/engine/gameEngine';
import { calculateNetPowerKw, calculateBatteryDeltaKwh } from '../src/utils/calculations';
import { sanitizeSaveData, DEFAULT_SAVE_DATA, loadProgress, saveProgress, resetProgress } from '../src/utils/storage';
import { calculateMissionScore } from '../src/engine/scoringEngine';

/**
 * Deterministic smart policy simulating an attentive Energy Control Officer
 * playing each level so we can verify all 20 levels are genuinely winnable.
 */
function simulateSmartPlay(level) {
  let state = createInitialGameState(level);
  const dt = 0.5;
  const maxSteps = Math.ceil((level.durationSeconds + 5) / dt);

  const ensureSystem = (id, desired) => {
    if (Boolean(state.systems[id]) !== desired) {
      state = toggleSystemState(level, state, id);
    }
  };

  for (let step = 0; step < maxSteps && state.status === 'playing'; step++) {
    // 1. Always cut luxury waste unless we have massive surplus
    ensureSystem('entertainment', false);

    // 2. Determine required systems from level objectives
    const mustBeOn = new Set();
    const mustBeOff = new Set(['entertainment']);
    let maxCapKw = Infinity;

    for (const obj of level.objectives) {
      if (obj.type === 'system_on') mustBeOn.add(obj.systemId);
      if (obj.type === 'system_off') mustBeOff.add(obj.systemId);
      if (obj.type === 'max_consumption') maxCapKw = Math.min(maxCapKw, obj.maxKw);
      if (obj.type === 'comms_progress') mustBeOn.add('comms');
      if (obj.type === 'water_produced') mustBeOn.add('water');
      if (obj.type === 'restoration_core') {
        ['oxygen', 'water', 'fridge', 'medical', 'comms', 'lighting'].forEach((s) => mustBeOn.add(s));
      }
    }

    // Apply explicit off rules
    for (const id of mustBeOff) ensureSystem(id, false);
    // Apply explicit on rules
    for (const id of mustBeOn) ensureSystem(id, true);

    // 3. Survival management
    if (state.survival.oxygen < 62 || mustBeOn.has('oxygen')) ensureSystem('oxygen', true);
    else if (state.survival.oxygen > 84 && !mustBeOn.has('oxygen') && state.batteryPct < 45) ensureSystem('oxygen', false);

    if (state.survival.water < 60 || mustBeOn.has('water')) ensureSystem('water', true);
    else if (state.survival.water > 82 && !mustBeOn.has('water') && state.batteryPct < 50) ensureSystem('water', false);

    if (state.survival.food < 62 || mustBeOn.has('fridge')) ensureSystem('fridge', true);
    else if (!mustBeOn.has('fridge') && state.batteryPct < 38) ensureSystem('fridge', false);

    if (state.survival.health < 72 || mustBeOn.has('medical')) ensureSystem('medical', true);
    else if (!mustBeOn.has('medical') && state.survival.health > 82) ensureSystem('medical', false);

    if (level.env.securityThreatRate > 0 || state.survival.security < 68) {
      ensureSystem('security', true);
    } else if (!mustBeOn.has('security')) {
      ensureSystem('security', false);
    }

    // Climate management
    const tempObj = level.objectives.find((o) => o.type === 'temp_range');
    const targetMin = tempObj ? tempObj.minTemp + 1.5 : 18;
    const targetMax = tempObj ? tempObj.maxTemp - 1.5 : 25;
    if (state.survival.temperature < targetMin) {
      ensureSystem('heating', true);
      ensureSystem('cooling', false);
    } else if (state.survival.temperature > targetMax) {
      ensureSystem('cooling', true);
      ensureSystem('heating', false);
    } else {
      if (!mustBeOn.has('heating')) ensureSystem('heating', false);
      if (!mustBeOn.has('cooling')) ensureSystem('cooling', false);
    }

    // Lighting rule
    if (mustBeOn.has('lighting') || level.env.darknessPenalty) {
      ensureSystem('lighting', true);
    } else {
      ensureSystem('lighting', false);
    }

    // Respect max consumption cap if present (e.g. L2, L13)
    if (Number.isFinite(maxCapKw) && state.totalConsumedKw > maxCapKw) {
      const shedOrder = ['cooling', 'heating', 'medical', 'comms', 'fridge', 'security', 'water', 'lighting'];
      for (const sysId of shedOrder) {
        if (state.totalConsumedKw <= maxCapKw) break;
        if (!mustBeOn.has(sysId) && state.systems[sysId]) {
          ensureSystem(sysId, false);
        }
      }
    }

    // 4. Generator & Emergency Reserve tactics
    const needsGenObjective = level.objectives.some((o) => o.type === 'generator_active');
    const minBatObj = level.objectives.find((o) => o.type === 'min_battery');
    const batGoal = minBatObj ? minBatObj.targetPct : 35;

    if (!level.isRenewableChallenge) {
      if (
        (needsGenObjective && !state.usedGenerator) ||
        (state.batteryPct < Math.max(40, batGoal + 6) && state.netPowerKw < 0 && state.fuelRemaining > 0)
      ) {
        if (!state.generatorOn) state = toggleGeneratorState(level, state);
      } else if (state.generatorOn && state.batteryPct > Math.max(68, batGoal + 18) && state.netPowerKw > 2) {
        state = toggleGeneratorState(level, state);
      }
    }

    if (state.batteryPct < 24 && state.emergencyChargesLeft > 0) {
      state = activateEmergencyReserve(level, state);
    }

    // Step simulation
    state = stepGameState(level, state, dt);
  }

  return state;
}

describe('Energy Conservation Core Simulation', () => {
  it('defines 10 electrical systems and 5 unique levels completable under 5 minutes', () => {
    expect(ELECTRICAL_SYSTEMS).toHaveLength(10);
    expect(LEVELS).toHaveLength(5);
    const ids = new Set(LEVELS.map((l) => l.id));
    expect(ids.size).toBe(5);
    const totalDuration = LEVELS.reduce((sum, l) => sum + l.durationSeconds, 0);
    expect(totalDuration).toBeLessThanOrEqual(300);
  });

  it('calculates net power and kWh battery delta accurately', () => {
    expect(calculateNetPowerKw(10.5, 7.2)).toBe(3.3);
    expect(calculateNetPowerKw(5.0, 9.5)).toBe(-4.5);
    expect(calculateBatteryDeltaKwh(5, 1, 0.2)).toBeCloseTo(1.0, 5);
  });

  it('safely sanitizes corrupted or invalid save data', () => {
    expect(sanitizeSaveData(null)).toEqual(DEFAULT_SAVE_DATA);
    expect(sanitizeSaveData('corrupted')).toEqual(DEFAULT_SAVE_DATA);
    const partial = sanitizeSaveData({
      unlockedLevel: 99,
      completedLevels: { 1: { stars: 9, highScore: -50 }, badKey: {} },
      achievements: [123, 'energy_saver', 'energy_saver'],
    });
    expect(partial.unlockedLevel).toBe(5);
    expect(partial.completedLevels[1].stars).toBe(3);
    expect(partial.completedLevels[1].highScore).toBe(0);
    expect(partial.achievements).toEqual(['energy_saver']);
  });

  it.each(LEVELS)('Level $id ($title) is deterministically completable', (level) => {
    const finalState = simulateSmartPlay(level);
    if (finalState.status !== 'completed') {
      throw new Error(
        `Level ${level.id} failed (${finalState.status}): ${finalState.failureReason} | bat=${finalState.batteryPct}% | o2=${finalState.survival.oxygen}% | h2o=${finalState.survival.water}% | hp=${finalState.survival.health}% | comms=${finalState.commsProgress}% | core=${finalState.restorationProgress}%`
      );
    }
    expect(finalState.status).toBe('completed');
    expect(finalState.scoreResult.stars).toBeGreaterThanOrEqual(1);
    expect(finalState.scoreResult.totalScore).toBeGreaterThan(500);
  });

  it('handles generator fuel consumption, emergency reserves, and blackout failure', () => {
    const lvl = LEVELS[0];
    let state = createInitialGameState(lvl);
    const startPct = state.batteryPct;

    state = activateEmergencyReserve(lvl, state);
    expect(state.batteryPct).toBeGreaterThan(startPct);
    expect(state.emergencyChargesLeft).toBe(0);

    state = toggleGeneratorState(lvl, state);
    expect(state.generatorOn).toBe(true);
    const fuelBefore = state.fuelRemaining;
    state = stepGameState(lvl, state, 0.5);
    expect(state.fuelRemaining).toBeLessThan(fuelBefore);

    // Force blackout failure
    state = { ...state, batteryKwh: 0.01, batteryPct: 0.01, systems: { ...state.systems, comms: true, heating: true, cooling: true, oxygen: true, medical: true } };
    if (state.generatorOn) state = toggleGeneratorState(lvl, state);
    for (let i = 0; i < 10 && state.status === 'playing'; i++) {
      state = stepGameState(lvl, state, 0.5);
    }
    expect(state.status).toBe('failed');
    expect(state.failureReason).toMatch(/POWER BLACKOUT/i);
  });

  it('awards 1-3 stars proportionally to remaining battery and survivor health', () => {
    const lvl = LEVELS[0];
    const baseState = createInitialGameState(lvl);
    const objs = lvl.objectives.map((o) => ({ ...o, completed: true }));

    const lowRes = calculateMissionScore(
      lvl,
      { ...baseState, batteryPct: 20, survival: { ...baseState.survival, health: 55 }, remainingTime: 0, elapsedTime: 45, energyScoreAccumulator: 0 },
      objs
    );
    expect(lowRes.stars).toBe(1);

    const highRes = calculateMissionScore(
      lvl,
      { ...baseState, batteryPct: 78, survival: { ...baseState.survival, health: 96 }, remainingTime: 10, elapsedTime: 35, energyScoreAccumulator: 35 },
      objs
    );
    expect(highRes.stars).toBe(3);
  });

  it('persists, restores, and resets progress via storage interface', () => {
    const mem = new Map();
    const mockStorage = {
      getItem: (k) => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => mem.set(k, v),
    };

    const saved = saveProgress(
      {
        ...DEFAULT_SAVE_DATA,
        unlockedLevel: 4,
        completedLevels: { 1: { stars: 3, highScore: 1850, bestBattery: 74 } },
        achievements: ['energy_saver'],
      },
      mockStorage
    );
    expect(saved.unlockedLevel).toBe(4);

    const loaded = loadProgress(mockStorage);
    expect(loaded.completedLevels[1].highScore).toBe(1850);
    expect(loaded.achievements).toEqual(['energy_saver']);

    const wiped = resetProgress(mockStorage);
    expect(wiped.unlockedLevel).toBe(1);
    expect(loadProgress(mockStorage).completedLevels).toEqual({});
  });
});
