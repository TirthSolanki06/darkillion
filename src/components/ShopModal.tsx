'use client';

import { useState } from 'react';
import { DIVER_SKINS } from '@/lib/tiers';
import type { PlayerProfile } from '@/lib/types';
import { KrillAvatar, TokenIcon } from './PixelIcons';

interface ShopModalProps {
  profile: PlayerProfile;
  totalPrompts: number;
  onUpdateCodename: (name: string) => void;
  onBuyOrEquipSkin: (skinId: string) => void;
  onResetSeen: () => void;
  onClose: () => void;
}

export function ShopModal({
  profile,
  totalPrompts,
  onUpdateCodename,
  onBuyOrEquipSkin,
  onResetSeen,
  onClose,
}: ShopModalProps) {
  const [nameInput, setNameInput] = useState(profile.codename);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Abyssal Locker and Profile"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div className="panel-title" style={{ fontSize: 18 }}>
              ABYSSAL LOCKER
            </div>
            <div className="panel-sub">Cosmetics earned strictly by sinking deeper.</div>
          </div>
          <div className="hud-badge">
            <TokenIcon size={15} />
            <span className="hud-value tokens">{profile.tokens.toLocaleString()}</span>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="input-codename">
            Diver Codename
          </label>
          <div className="join-row">
            <input
              id="input-codename"
              type="text"
              className="field-input"
              maxLength={22}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
            />
            <button
              type="button"
              className="btn-arcade btn-arcade-cyan"
              style={{ height: 44, padding: '0 16px', fontSize: 11 }}
              onClick={() => onUpdateCodename(nameInput.trim() || profile.codename)}
            >
              SAVE
            </button>
          </div>
        </div>

        <div className="report-stats-grid">
          <div className="stat-tile">
            <div className="stat-tile-val">{profile.bestDepth.toLocaleString()}m</div>
            <div className="stat-tile-lbl">Best Depth</div>
          </div>
          <div className="stat-tile">
            <div className="stat-tile-val">{profile.totalDives}</div>
            <div className="stat-tile-lbl">Dives</div>
          </div>
          <div className="stat-tile">
            <div className="stat-tile-val" style={{ color: '#ffbe42' }}>
              {profile.abyssalHits}
            </div>
            <div className="stat-tile-lbl">Abyssal</div>
          </div>
          <div className="stat-tile">
            <div className="stat-tile-val" style={{ color: '#42cdd4' }}>
              {profile.seenPromptIds.length}/{totalPrompts}
            </div>
            <div className="stat-tile-lbl">Seen</div>
          </div>
        </div>

        <div className="skin-grid">
          {DIVER_SKINS.map((skin) => {
            const owned = profile.unlockedSkins.includes(skin.id);
            const equipped = profile.skinId === skin.id;
            const canAfford = profile.tokens >= skin.cost;

            return (
              <div
                key={skin.id}
                className={`skin-card ${equipped ? 'equipped' : ''}`}
              >
                <KrillAvatar skinId={skin.id} size={42} />
                <div style={{ fontWeight: 700, fontSize: 13 }}>{skin.name}</div>
                <div className="player-chip-sub" style={{ minHeight: 28 }}>
                  {skin.description}
                </div>
                <button
                  type="button"
                  className={`btn-arcade ${
                    equipped
                      ? 'btn-arcade-cyan'
                      : owned
                        ? 'btn-arcade-secondary'
                        : 'btn-arcade-primary'
                  }`}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 10 }}
                  disabled={!owned && !canAfford}
                  onClick={() => onBuyOrEquipSkin(skin.id)}
                >
                  {equipped
                    ? 'EQUIPPED ✓'
                    : owned
                      ? 'EQUIP'
                      : `${skin.cost.toLocaleString()} TOKENS`}
                </button>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-arcade btn-arcade-secondary"
            style={{ fontSize: 10 }}
            onClick={onResetSeen}
          >
            RESET SEEN PROMPTS ({profile.seenPromptIds.length})
          </button>
          <button
            type="button"
            className="btn-arcade btn-arcade-primary"
            style={{ padding: '9px 20px', fontSize: 11 }}
            onClick={onClose}
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
