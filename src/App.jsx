import React, { useState, useCallback } from 'react';
import { TOTAL_LEVELS } from './data/levels';
import { useSaveProgress } from './hooks/useSaveProgress';
import MainMenu from './components/MainMenu';
import StoryScreen from './components/StoryScreen';
import Instructions from './components/Instructions';
import LevelSelection from './components/LevelSelection';
import GameDashboard from './components/GameDashboard';
import Settings from './components/Settings';
import VictoryScreen from './components/VictoryScreen';

export default function App() {
  const {
    saveData,
    recordMissionComplete,
    updateSettings,
    setLastPlayedLevel,
    clearAllProgress,
  } = useSaveProgress();

  const [screen, setScreen] = useState('menu'); // menu | story | instructions | levels | game | settings | victory
  const [returnScreen, setReturnScreen] = useState('menu');
  const [activeLevelId, setActiveLevelId] = useState(saveData.lastPlayedLevel || 1);

  const openLevel = useCallback(
    (id) => {
      setActiveLevelId(id);
      setLastPlayedLevel(id);
      setScreen('game');
    },
    [setLastPlayedLevel]
  );

  const toggleSound = useCallback(() => {
    const currentlyOn = saveData.settings.musicEnabled || saveData.settings.sfxEnabled;
    updateSettings({
      musicEnabled: !currentlyOn,
      sfxEnabled: !currentlyOn,
    });
  }, [saveData.settings, updateSettings]);

  const openSettingsFrom = useCallback((origin) => {
    setReturnScreen(origin);
    setScreen('settings');
  }, []);

  return (
    <div className={saveData.settings.reducedMotion ? 'reduced-motion' : ''}>
      {screen === 'menu' && (
        <MainMenu
          saveData={saveData}
          onStartNew={() => setScreen('story')}
          onContinue={() => openLevel(saveData.lastPlayedLevel || saveData.unlockedLevel || 1)}
          onOpenLevels={() => setScreen('levels')}
          onOpenInstructions={() => setScreen('instructions')}
          onOpenSettings={() => openSettingsFrom('menu')}
          onToggleSound={toggleSound}
        />
      )}

      {screen === 'story' && (
        <StoryScreen
          onProceed={() => openLevel(1)}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'instructions' && (
        <Instructions
          onBack={() => setScreen('menu')}
          onStartPlaying={() => openLevel(saveData.unlockedLevel || 1)}
        />
      )}

      {screen === 'levels' && (
        <LevelSelection
          saveData={saveData}
          onSelectLevel={(id) => openLevel(id)}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'settings' && (
        <Settings
          saveData={saveData}
          onUpdateSettings={updateSettings}
          onResetProgress={clearAllProgress}
          onBack={() => setScreen(returnScreen)}
        />
      )}

      {screen === 'game' && (
        <GameDashboard
          levelId={activeLevelId}
          saveData={saveData}
          onMissionComplete={recordMissionComplete}
          onToggleSound={toggleSound}
          onOpenSettings={() => openSettingsFrom('game')}
          onNextLevel={(nextId) => openLevel(Math.min(TOTAL_LEVELS, nextId))}
          onFinalVictory={() => setScreen('victory')}
          onLevelSelect={() => setScreen('levels')}
          onMainMenu={() => setScreen('menu')}
        />
      )}

      {screen === 'victory' && (
        <VictoryScreen
          saveData={saveData}
          onLevelSelect={() => setScreen('levels')}
          onMainMenu={() => setScreen('menu')}
        />
      )}
    </div>
  );
}
