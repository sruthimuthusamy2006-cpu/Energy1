import React from 'react';
import { ArrowLeft, Play, ShieldAlert, SunMedium, Zap } from 'lucide-react';
import { audioController } from '../utils/audio';

export default function StoryScreen({ onProceed, onBack }) {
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
          <ArrowLeft size={16} /> Back to Menu
        </button>
        <h2 className="screen-title">Mission Briefing // 2085</h2>
      </div>

      <section className="panel-card story-card">
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, marginTop: 0 }}>
          Welcome, <strong style={{ color: 'var(--cyan)' }}>Energy Control Officer</strong>. Below
          is the emergency briefing from Shelter Sub-Level 4 Command:
        </p>

        <div className="story-timeline">
          <div className="story-beat">
            <span className="story-beat-year">2085</span>
            <div>
              <strong>The Global Grid Collapse</strong>
              <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                A catastrophic worldwide energy crisis fractured continental transmission grids.
                Cities went dark overnight, forcing survivors into deep subterranean shelters.
              </p>
            </div>
          </div>

          <div className="story-beat">
            <span className="story-beat-year">SHELTER</span>
            <div>
              <strong>Limited Battery &amp; Critical Life Support</strong>
              <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Sub-Level 4 houses 10 power-hungry electrical systems—from Oxygen Scrubbers and
                Water Purifiers to non-essential Recreation Lounges—all drawing from a finite
                battery bank.
              </p>
            </div>
          </div>

          <div className="story-beat">
            <span className="story-beat-year">GOAL</span>
            <div>
              <strong>5 Missions to Restore Earth&apos;s Power</strong>
              <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Harness Solar Panels, Wind Turbines, Backup Generators, and Emergency Reserves.
                Keep survivors alive through 5 escalating crises until you charge the Restoration
                Core and bring the main power grid back online.
              </p>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 12,
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', gap: 14, color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <SunMedium size={16} color="var(--orange)" /> Renewables
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <ShieldAlert size={16} color="var(--cyan)" /> Life Support
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Zap size={16} color="var(--green)" /> Grid Restoration
            </span>
          </div>

          <button
            className="btn btn-primary"
            onClick={() => {
              audioController.playSfx('powerOn');
              onProceed();
            }}
          >
            <Play size={18} /> DEPLOY TO LEVEL 1
          </button>
        </div>
      </section>
    </div>
  );
}
