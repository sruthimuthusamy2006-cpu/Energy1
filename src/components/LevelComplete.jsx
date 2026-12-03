import React from 'react';
import { ArrowRight, Award, LayoutGrid, RotateCcw, Star } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import { TOTAL_LEVELS } from '../data/levels';
import { audioController } from '../utils/audio';

export default function LevelComplete({
  level,
  gameState,
  newlyUnlockedAchievements = [],
  onNextLevel,
  onFinalVictory,
  onReplay,
  onLevelSelect,
}) {
  const { scoreResult } = gameState;
  const stars = scoreResult?.stars || 1;
  const breakdown = scoreResult?.breakdown || {};

  const unlockedBadges = ACHIEVEMENTS.filter((a) => newlyUnlockedAchievements.includes(a.id));

  return (
    <div className="modal-backdrop animate-in" role="dialog" aria-modal="true" aria-label="Mission Completed">
      <div className="panel-card modal-card">
        <div className="menu-eyebrow" style={{ color: 'var(--green)' }}>
          Mission Accomplished
        </div>
        <h2 style={{ margin: '4px 0', color: 'var(--cyan)' }}>
          LEVEL {level.id}: {level.title}
        </h2>

        <div className="stars-row" aria-label={`Rated ${stars} out of 3 stars`}>
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              size={34}
              fill={s <= stars ? '#facc15' : 'none'}
              color={s <= stars ? '#facc15' : '#475569'}
            />
          ))}
        </div>
        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
          {stars === 3
            ? 'Excellent Energy Management!'
            : stars === 2
              ? 'Good Energy Management!'
              : 'Mission Completed — Try conserving more battery for 3 stars.'}
        </div>

        <div className="score-breakdown mono">
          <div className="score-line">
            <span>Base Mission Reward</span>
            <span>+{breakdown.baseCompletion}</span>
          </div>
          <div className="score-line">
            <span>Battery Remaining ({gameState.batteryPct.toFixed(0)}%)</span>
            <span>+{breakdown.batteryScore}</span>
          </div>
          <div className="score-line">
            <span>Survivor Health ({gameState.survival.health.toFixed(0)}%)</span>
            <span>+{breakdown.healthScore}</span>
          </div>
          <div className="score-line">
            <span>Energy Conservation</span>
            <span>+{breakdown.energyConservedScore}</span>
          </div>
          <div className="score-line">
            <span>Time &amp; Reserve Efficiency</span>
            <span>+{breakdown.timeEfficiencyScore}</span>
          </div>
          <div className="score-line">
            <span>Objectives Completed</span>
            <span>+{breakdown.objectivesBonus}</span>
          </div>
          <div className="score-line total">
            <span>TOTAL SCORE</span>
            <span>{scoreResult?.totalScore?.toLocaleString()}</span>
          </div>
        </div>

        {unlockedBadges.length > 0 && (
          <div
            style={{
              marginBottom: 14,
              padding: '8px 10px',
              borderRadius: 8,
              background: 'rgba(34, 197, 94, 0.12)',
              border: '1px solid rgba(34, 197, 94, 0.4)',
              fontSize: '0.8rem',
            }}
          >
            <strong style={{ color: '#4ade80', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Award size={15} /> Achievement Unlocked:
            </strong>{' '}
            {unlockedBadges.map((b) => b.title).join(', ')}
          </div>
        )}

        <div className="menu-actions">
          {level.id < TOTAL_LEVELS ? (
            <button
              className="btn btn-primary"
              onClick={() => {
                audioController.playSfx('click');
                onNextLevel();
              }}
            >
              Next Mission (Level {level.id + 1}) <ArrowRight size={17} />
            </button>
          ) : (
            <button
              className="btn btn-success"
              onClick={() => {
                audioController.playSfx('victory');
                onFinalVictory();
              }}
            >
              RESTORE THE GLOBAL GRID <ArrowRight size={17} />
            </button>
          )}

          <div className="menu-actions-row">
            <button
              className="btn btn-secondary"
              onClick={() => {
                audioController.playSfx('click');
                onReplay();
              }}
            >
              <RotateCcw size={16} /> Replay
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => {
                audioController.playSfx('click');
                onLevelSelect();
              }}
            >
              <LayoutGrid size={16} /> Levels
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
