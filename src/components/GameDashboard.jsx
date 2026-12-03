import React, { useEffect, useState, useCallback } from 'react';
import { Battery, Clock, Pause, Play } from 'lucide-react';
import { useGameState } from '../hooks/useGameState';
import { TOTAL_LEVELS } from '../data/levels';
import { formatTimeMMSS, getStatusSeverity } from '../utils/calculations';
import { audioController } from '../utils/audio';
import EnergyPanel from './EnergyPanel';
import EnergySources from './EnergySources';
import ShelterCanvas from './ShelterCanvas';
import SystemControls from './SystemControls';
import SurvivalPanel from './SurvivalPanel';
import MissionObjectives from './MissionObjectives';
import AlertSystem from './AlertSystem';
import PauseMenu from './PauseMenu';
import LevelComplete from './LevelComplete';
import GameOver from './GameOver';

export default function GameDashboard({
  levelId,
  saveData,
  onMissionComplete,
  onToggleSound,
  onOpenSettings,
  onNextLevel,
  onFinalVictory,
  onLevelSelect,
  onMainMenu,
}) {
  const [newlyUnlocked, setNewlyUnlocked] = useState([]);

  const handleComplete = useCallback(
    (lvl, gs, scoreRes) => {
      const unlocked = onMissionComplete(lvl, gs, scoreRes);
      setNewlyUnlocked(unlocked || []);
    },
    [onMissionComplete]
  );

  const {
    level,
    gameState,
    startLevel,
    toggleSystem,
    toggleGenerator,
    useEmergencyReserve,
    togglePause,
  } = useGameState(levelId, saveData.settings, handleComplete);

  // Keyboard shortcuts: Spacebar (Pause/Resume) & Escape (Pause Menu)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.code === 'Space' || e.key === 'Escape') {
        if (gameState.status === 'playing' || gameState.status === 'paused') {
          e.preventDefault();
          togglePause();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState.status, togglePause]);

  const battSev = getStatusSeverity(gameState.batteryPct, { warning: 35, critical: 20 });
  const timeSev = gameState.remainingTime <= 10 ? 'critical' : gameState.remainingTime <= 20 ? 'warning' : 'normal';
  const diffClass = `badge badge-${level.difficulty.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <div className="dashboard-shell animate-in">
      {/* TOP BAR */}
      <header className="panel-card dash-topbar">
        <div className="dash-mission-meta">
          <span className="dash-level-pill">
            LVL {String(level.id).padStart(2, '0')}/{String(TOTAL_LEVELS).padStart(2, '0')}
          </span>
          <h1 className="dash-mission-title">{level.title}</h1>
          <span className={diffClass}>{level.difficulty}</span>
        </div>

        <div className={`dash-top-metric ${battSev !== 'normal' ? battSev : ''}`}>
          <Battery size={17} color={battSev === 'critical' ? '#ef4444' : battSev === 'warning' ? '#f59e0b' : '#22c55e'} />
          <span>{gameState.batteryPct.toFixed(1)}%</span>
        </div>

        <div className={`dash-top-metric ${timeSev !== 'normal' ? timeSev : ''}`}>
          <Clock size={17} color="var(--cyan)" />
          <span>{formatTimeMMSS(gameState.remainingTime)}</span>
        </div>

        <button
          className="btn btn-secondary"
          style={{ minHeight: 40, padding: '6px 14px' }}
          onClick={() => {
            audioController.playSfx('click');
            togglePause();
          }}
        >
          {gameState.status === 'paused' ? <Play size={16} /> : <Pause size={16} />}
          {gameState.status === 'paused' ? 'Resume' : 'Pause'}
        </button>
      </header>

      {/* MAIN 3-COLUMN CONTROL ROOM */}
      <main className="dash-main-grid">
        {/* LEFT: ENERGY SOURCES & BATTERY */}
        <div className="dash-col">
          <EnergyPanel gameState={gameState} />
          <EnergySources
            level={level}
            gameState={gameState}
            onToggleGenerator={toggleGenerator}
            onUseEmergencyReserve={useEmergencyReserve}
          />
        </div>

        {/* CENTER: 2D SHELTER VIEW + 10 ELECTRICAL SYSTEMS */}
        <div className="dash-col">
          <ShelterCanvas
            level={level}
            gameState={gameState}
            reducedMotion={saveData.settings.reducedMotion}
          />
          <SystemControls gameState={gameState} onToggleSystem={toggleSystem} />
        </div>

        {/* RIGHT: SURVIVAL METRICS */}
        <div className="dash-col">
          <SurvivalPanel level={level} gameState={gameState} />
        </div>
      </main>

      {/* BOTTOM: OBJECTIVES & ALERTS */}
      <footer className="dash-bottom-grid">
        <MissionObjectives level={level} gameState={gameState} />
        <AlertSystem gameState={gameState} />
      </footer>

      {/* MODALS */}
      {gameState.status === 'paused' && (
        <PauseMenu
          level={level}
          settings={saveData.settings}
          onResume={togglePause}
          onRestart={() => {
            setNewlyUnlocked([]);
            startLevel(level.id);
          }}
          onToggleSound={onToggleSound}
          onOpenSettings={onOpenSettings}
          onLevelSelect={onLevelSelect}
          onMainMenu={onMainMenu}
        />
      )}

      {gameState.status === 'completed' && (
        <LevelComplete
          level={level}
          gameState={gameState}
          newlyUnlockedAchievements={newlyUnlocked}
          onNextLevel={() => {
            setNewlyUnlocked([]);
            onNextLevel(level.id + 1);
          }}
          onFinalVictory={onFinalVictory}
          onReplay={() => {
            setNewlyUnlocked([]);
            startLevel(level.id);
          }}
          onLevelSelect={onLevelSelect}
        />
      )}

      {gameState.status === 'failed' && (
        <GameOver
          level={level}
          gameState={gameState}
          onRetry={() => {
            setNewlyUnlocked([]);
            startLevel(level.id);
          }}
          onLevelSelect={onLevelSelect}
          onMainMenu={onMainMenu}
        />
      )}
    </div>
  );
}
