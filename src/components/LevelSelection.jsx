import React from 'react';
import { ArrowLeft, Award, Lock, Play, RotateCcw, Star, Trophy } from 'lucide-react';
import { LEVELS, TOTAL_LEVELS } from '../data/levels';
import { ACHIEVEMENTS } from '../data/achievements';
import { audioController } from '../utils/audio';

function getDifficultyBadgeClass(difficulty) {
  return `badge badge-${difficulty.toLowerCase().replace(/\s+/g, '-')}`;
}

export default function LevelSelection({ saveData, onSelectLevel, onBack }) {
  const completedCount = Object.keys(saveData.completedLevels).length;
  const campaignPct = Math.round((completedCount / LEVELS.length) * 100);
  const totalScore = Object.values(saveData.completedLevels).reduce(
    (sum, item) => sum + (item.highScore || 0),
    0
  );
  const totalStars = Object.values(saveData.completedLevels).reduce(
    (sum, item) => sum + (item.stars || 0),
    0
  );

  return (
    <div className="screen-container animate-in">
      <div className="screen-header">
        <button
          className="btn btn-secondary"
          onClick={() => {
            audioController.playSfx('click');
            onBack();
          }}
        >
          <ArrowLeft size={16} /> Main Menu
        </button>
        <h2 className="screen-title">Mission Control // {TOTAL_LEVELS} Levels</h2>
      </div>

      <section className="panel-card campaign-summary-bar">
        <div className="campaign-progress-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
            <span>
              Campaign Completion: <strong>{completedCount} / {TOTAL_LEVELS}</strong>
            </span>
            <span className="mono" style={{ color: 'var(--cyan)' }}>
              {campaignPct}%
            </span>
          </div>
          <div className="campaign-progress-track">
            <div className="campaign-progress-fill" style={{ width: `${campaignPct}%` }} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="mono" style={{ fontSize: '0.9rem' }}>
            <Star size={16} color="#facc15" style={{ verticalAlign: 'text-bottom' }} /> {totalStars}/{TOTAL_LEVELS * 3}
          </div>
          <div className="mono" style={{ fontSize: '0.9rem', color: 'var(--green)' }}>
            <Trophy size={16} style={{ verticalAlign: 'text-bottom' }} /> {totalScore.toLocaleString()} PTS
          </div>
        </div>
      </section>

      <section className="levels-grid">
        {LEVELS.map((lvl) => {
          const isUnlocked = lvl.id <= saveData.unlockedLevel;
          const record = saveData.completedLevels[lvl.id];
          const stars = record?.stars || 0;

          return (
            <article
              key={lvl.id}
              className={`panel-card level-card ${isUnlocked ? 'unlocked' : 'locked'}`}
            >
              <div>
                <div className="level-card-head">
                  <span className="level-num">MISSION {String(lvl.id).padStart(2, '0')}</span>
                  <span className={getDifficultyBadgeClass(lvl.difficulty)}>{lvl.difficulty}</span>
                </div>
                <h3 className="level-card-title" style={{ marginTop: 6 }}>
                  {lvl.title}
                </h3>
                <p className="level-card-story" style={{ marginTop: 6 }}>
                  {lvl.story}
                </p>
              </div>

              <div className="level-card-footer">
                <div>
                  <div className="level-stars">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        size={15}
                        fill={s <= stars ? '#facc15' : 'none'}
                        color={s <= stars ? '#facc15' : '#475569'}
                      />
                    ))}
                  </div>
                  <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    {record ? `Best: ${record.highScore}` : `${lvl.durationSeconds}s shift`}
                  </div>
                </div>

                {isUnlocked ? (
                  <button
                    className={`btn ${record ? 'btn-secondary' : 'btn-primary'}`}
                    style={{ padding: '7px 12px', minHeight: 36, fontSize: '0.78rem' }}
                    onClick={() => {
                      audioController.playSfx('click');
                      onSelectLevel(lvl.id);
                    }}
                  >
                    {record ? <RotateCcw size={14} /> : <Play size={14} />}
                    {record ? 'Replay' : 'Launch'}
                  </button>
                ) : (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: '0.76rem',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <Lock size={14} /> Locked
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </section>

      <section className="panel-card achievements-section">
        <h3 className="panel-heading">
          <span>
            <Award size={16} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
            Achievements ({saveData.achievements.length}/{ACHIEVEMENTS.length})
          </span>
        </h3>
        <div className="achievements-grid">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = saveData.achievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`achievement-card ${unlocked ? 'unlocked' : 'locked'}`}
              >
                <Award size={20} color={unlocked ? ach.color : '#64748b'} style={{ flexShrink: 0 }} />
                <div>
                  <strong style={{ fontSize: '0.84rem', display: 'block' }}>{ach.title}</strong>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                    {ach.description}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
