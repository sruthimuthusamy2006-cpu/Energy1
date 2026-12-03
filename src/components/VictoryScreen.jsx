import React, { useEffect, useRef } from 'react';
import { Globe, Home, LayoutGrid, Star, Trophy } from 'lucide-react';
import { TOTAL_LEVELS } from '../data/levels';
import { audioController } from '../utils/audio';

/**
 * Special Campaign Completion Screen with animated planetary power-grid restoration canvas.
 */
export default function VictoryScreen({ saveData, onLevelSelect, onMainMenu }) {
  const canvasRef = useRef(null);

  const totalScore = Object.values(saveData.completedLevels).reduce(
    (sum, item) => sum + (item.highScore || 0),
    0
  );
  const totalStars = Object.values(saveData.completedLevels).reduce(
    (sum, item) => sum + (item.stars || 0),
    0
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let rafId = null;
    let t = 0;

    const nodes = [
      { x: 0.18, y: 0.45 },
      { x: 0.3, y: 0.32 },
      { x: 0.48, y: 0.42 },
      { x: 0.54, y: 0.68 },
      { x: 0.72, y: 0.36 },
      { x: 0.84, y: 0.56 },
    ];

    const render = () => {
      const w = (canvas.width = canvas.clientWidth || 580);
      const h = (canvas.height = canvas.clientHeight || 210);
      t += 0.03;

      ctx.fillStyle = '#040910';
      ctx.fillRect(0, 0, w, h);

      // Stars
      ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
      for (let i = 0; i < 32; i++) {
        const sx = ((i * 97) % 100) * 0.01 * w;
        const sy = ((i * 53) % 100) * 0.01 * h;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }

      // Globe outline
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.39;

      const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.25);
      glow.addColorStop(0, 'rgba(0, 229, 255, 0.28)');
      glow.addColorStop(0.7, 'rgba(34, 197, 94, 0.12)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      // Animated global power links
      for (let i = 0; i < nodes.length - 1; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const ax = cx + (a.x - 0.5) * r * 1.7;
        const ay = cy + (a.y - 0.5) * r * 1.7;
        const bx = cx + (b.x - 0.5) * r * 1.7;
        const by = cy + (b.y - 0.5) * r * 1.7;

        ctx.strokeStyle = 'rgba(34, 197, 94, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        const p = (t * 0.5 + i * 0.2) % 1;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(ax + (bx - ax) * p, ay + (by - ay) * p, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Powered cities
      nodes.forEach((n, idx) => {
        const nx = cx + (n.x - 0.5) * r * 1.7;
        const ny = cy + (n.y - 0.5) * r * 1.7;
        const pulse = 4 + Math.sin(t * 2 + idx) * 2;
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(nx, ny, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(nx, ny, pulse + 4, 0, Math.PI * 2);
        ctx.stroke();
      });

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <main className="victory-screen animate-in">
      <section className="panel-card victory-card">
        <Globe size={44} color="#22c55e" style={{ marginBottom: 8 }} />

        <div className="victory-lines">
          <p style={{ fontSize: '1.65rem', color: 'var(--cyan)' }}>MISSION COMPLETED!</p>
          <p style={{ fontSize: '1.15rem', color: '#4ade80' }}>YOU RESTORED THE POWER.</p>
          <p style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>
            YOU SAVED THE SURVIVORS.
          </p>
          <p style={{ fontSize: '1.15rem', color: '#facc15' }}>THE WORLD HAS POWER AGAIN.</p>
        </div>

        <div className="victory-canvas-box">
          <canvas ref={canvasRef} aria-label="Global Power Grid Restoration Animation" />
        </div>

        <div className="menu-stats-strip" style={{ marginBottom: 20 }}>
          <div className="menu-stat-pill">
            <span className="menu-stat-label">Total Score</span>
            <span className="menu-stat-value">
              <Trophy size={15} style={{ verticalAlign: 'middle' }} /> {totalScore.toLocaleString()}
            </span>
          </div>
          <div className="menu-stat-pill">
            <span className="menu-stat-label">Total Stars</span>
            <span className="menu-stat-value" style={{ color: '#facc15' }}>
              <Star size={15} fill="#facc15" style={{ verticalAlign: 'middle' }} /> {totalStars}/{TOTAL_LEVELS * 3}
            </span>
          </div>
          <div className="menu-stat-pill">
            <span className="menu-stat-label">Achievements</span>
            <span className="menu-stat-value" style={{ color: 'var(--green)' }}>
              {saveData.achievements.length}/7
            </span>
          </div>
        </div>

        <div className="menu-actions-row">
          <button
            className="btn btn-primary"
            onClick={() => {
              audioController.playSfx('click');
              onLevelSelect();
            }}
          >
            <LayoutGrid size={17} /> Replay Missions
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => {
              audioController.playSfx('click');
              onMainMenu();
            }}
          >
            <Home size={17} /> Main Menu
          </button>
        </div>
      </section>
    </main>
  );
}
