'use client';

import { SoundIcon, TokenIcon } from './PixelIcons';

interface StartScreenProps {
  tokens: number;
  bestDepth: number;
  totalPrompts: number;
  unseenCount: number;
  categoryCount: number;
  soundEnabled: boolean;
  loading: boolean;
  onToggleSound: () => void;
  onOpenLocker: () => void;
  onStartSolo: () => void;
  onOpenMultiplayer: () => void;
}

export function StartScreen({
  tokens,
  bestDepth,
  totalPrompts,
  unseenCount,
  categoryCount,
  soundEnabled,
  loading,
  onToggleSound,
  onOpenLocker,
  onStartSolo,
  onOpenMultiplayer,
}: StartScreenProps) {
  return (
    <>
      <div className="hud-top">
        <div className="hud-badge">
          <TokenIcon size={16} />
          <span className="hud-value tokens">{tokens.toLocaleString()}</span>
          <span className="hud-divider" />
          <button
            id="btn-open-locker"
            type="button"
            className="hud-shop-btn"
            onClick={onOpenLocker}
          >
            LOCKER
          </button>
        </div>

        <div className="hud-actions">
          <button
            id="btn-sound-toggle"
            type="button"
            className={`hud-icon-btn ${soundEnabled ? '' : 'muted'}`}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            onClick={onToggleSound}
          >
            <SoundIcon enabled={soundEnabled} />
          </button>
        </div>
      </div>

      <section className="start-screen" aria-label="Darkillion Start">
        <div className="hero-lockup">
          <h1 className="hero-title">DARKILLION</h1>
          <div className="hero-subtitle">THE DARK DIVE</div>
          <div className="hero-mode-line">
            Standard Mode · 7 Prompts · 25s Each
          </div>
        </div>

        <div className="start-stack">
          <button
            id="btn-begin-descent"
            type="button"
            className="btn-arcade btn-arcade-primary"
            onClick={onStartSolo}
            disabled={loading}
          >
            {loading ? 'DESCENDING...' : '▼ BEGIN DESCENT ▼'}
          </button>

          <button
            id="btn-play-friends"
            type="button"
            className="btn-arcade btn-arcade-secondary"
            onClick={onOpenMultiplayer}
          >
            PLAY WITH FRIENDS · ROOM CODE
          </button>
        </div>

        <div className="start-meta-row">
          <span>
            <strong>{totalPrompts}</strong> Questions
          </span>
          <span className="dot-sep">▪</span>
          <span>
            <strong>{categoryCount}</strong> Categories
          </span>
          <span className="dot-sep">▪</span>
          <span>
            <strong>{unseenCount}</strong> Unseen
          </span>
          <span className="dot-sep">▪</span>
          <span>EN · હિં · ગુ</span>
          {bestDepth > 0 && (
            <>
              <span className="dot-sep">▪</span>
              <span>Best {bestDepth.toLocaleString()}m</span>
            </>
          )}
        </div>
      </section>

      <div className="stage-watermark">No repeats · Dark & relevant answers win</div>
    </>
  );
}
