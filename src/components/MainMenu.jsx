import React from 'react';
import {
  Play,
  FastForward,
  LayoutGrid,
  BookOpen,
  Settings as SettingsIcon,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import shelterEmblem from '../assets/images/shelterEmblem.svg';
import { TOTAL_LEVELS } from '../data/levels';
import { audioController } from '../utils/audio';

export default function MainMenu({
  saveData,
  onStartNew,
  onContinue,
  onOpenLevels,
  onOpenInstructions,
  onOpenSettings,
  onToggleSound,
}) {
  const completedCount = Object.keys(saveData.completedLevels).length;
  const totalStars = Object.values(saveData.completedLevels).reduce((sum, l) => sum + l.stars, 0);
  const soundOn = saveData.settings.musicEnabled || saveData.settings.sfxEnabled;
  const hasProgress = completedCount > 0 || saveData.unlockedLevel > 1;

  const handleClick = (fn) => {
    audioController.ensureContext();
    audioController.playSfx('click');
    if (saveData.settings.musicEnabled) {
      audioController.startMusic();
    }
    fn();
  };

  return (
    <main className="main-menu animate-in">
      <div className="menu-grid-bg" />
      <section className="panel-card menu-card">
        <img
          src={shelterEmblem}
          alt="Energy Conservation Emblem"
          className="menu-emblem animate-float"
        />
        <div className="menu-eyebrow">2085 Underground Shelter Command</div>
        <h1 className="menu-title">ENERGY CONSERVATION</h1>
        <p className="menu-subtitle">SURVIVE SMART. SAVE ENERGY. STAY ALIVE.</p>

        <div className="menu-stats-strip">
          <div className="menu-stat-pill">
            <span className="menu-stat-label">Missions</span>
            <span className="menu-stat-value">{completedCount}/{TOTAL_LEVELS}</span>
          </div>
          <div className="menu-stat-pill">
            <span className="menu-stat-label">Stars</span>
            <span className="menu-stat-value">{totalStars}/{TOTAL_LEVELS * 3}</span>
          </div>
          <div className="menu-stat-pill">
            <span className="menu-stat-label">Badges</span>
            <span className="menu-stat-value">{saveData.achievements.length}/7</span>
          </div>
        </div>

        <div className="menu-actions">
          <button className="btn btn-primary" onClick={() => handleClick(onStartNew)}>
            <Play size={18} /> START GAME
          </button>

          {hasProgress && (
            <button className="btn btn-success" onClick={() => handleClick(onContinue)}>
              <FastForward size={18} /> CONTINUE (LEVEL {saveData.lastPlayedLevel})
            </button>
          )}

          <button className="btn btn-secondary" onClick={() => handleClick(onOpenLevels)}>
            <LayoutGrid size={18} /> LEVEL SELECT ({TOTAL_LEVELS} MISSIONS)
          </button>

          <div className="menu-actions-row">
            <button className="btn btn-secondary" onClick={() => handleClick(onOpenInstructions)}>
              <BookOpen size={17} /> HOW TO PLAY
            </button>
            <button className="btn btn-secondary" onClick={() => handleClick(onOpenSettings)}>
              <SettingsIcon size={17} /> SETTINGS
            </button>
          </div>

          <button className="btn btn-secondary" onClick={() => handleClick(onToggleSound)}>
            {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
            SOUND: {soundOn ? 'ON' : 'OFF'}
          </button>
        </div>

        <div
          style={{
            marginTop: 18,
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <Zap size={14} color="var(--cyan)" />
          Offline 2D Strategy Simulation • Progress Auto-Saved
        </div>
      </section>
    </main>
  );
}
