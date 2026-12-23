'use client';

import { TIERS, TIER_ORDER } from '@/lib/tiers';
import type { ScoreResult } from '@/lib/types';
import { TierPixelIcon, TokenIcon } from './PixelIcons';

interface RevealCardProps {
  result: ScoreResult | null;
  passed: boolean;
  isLast: boolean;
  onNext: () => void;
}

export function RevealCard({ result, passed, isLast, onNext }: RevealCardProps) {
  if (!result || !result.accepted || !result.tier) {
    return (
      <section className="reveal-screen" aria-label="Prompt missed">
        <div className="reveal-icon-aura">
          <div
            className="reveal-icon-glow"
            style={{ background: 'rgba(107, 143, 174, 0.25)' }}
          />
          <TierPixelIcon tier="VANILLA" size={64} />
        </div>
        <div className="reveal-tier-label" style={{ color: '#8ea3b8' }}>
          {passed ? 'PASSED' : 'SURFACE MISS'}
        </div>
        <div className="reveal-depth-row" style={{ color: '#8ea3b8' }}>
          +0m
        </div>
        <div className="reveal-flavor">
          {result?.reason || 'The clock hit zero before a valid English answer landed.'}
        </div>
        <button
          id="btn-next-prompt"
          type="button"
          className="btn-arcade btn-arcade-primary reveal-next-btn"
          onClick={onNext}
        >
          {isLast ? 'VIEW AUTOPSY ▸' : 'NEXT ▸'}
        </button>
      </section>
    );
  }

  const tierMeta = TIERS[result.tier];

  return (
    <section className="reveal-screen" aria-label={`Tier ${tierMeta.label}`}>
      <div className="reveal-icon-aura">
        <div className="reveal-icon-glow" style={{ background: tierMeta.glow }} />
        <TierPixelIcon tier={result.tier} size={76} />
      </div>

      <div className="reveal-tier-label" style={{ color: tierMeta.color }}>
        {tierMeta.label}
      </div>

      <div className="rarity-bar-row">
        <span>LIGHT</span>
        <div className="rarity-segments">
          {TIER_ORDER.map((id, idx) => {
            const lit = idx < tierMeta.segment;
            return (
              <span
                key={id}
                className="rarity-seg"
                style={
                  lit
                    ? {
                        background: TIERS[id].color,
                        borderColor: TIERS[id].color,
                        boxShadow: `0 0 8px ${TIERS[id].glow}`,
                      }
                    : undefined
                }
              />
            );
          })}
        </div>
        <span>ABYSS</span>
      </div>

      <div className="reveal-answer">“{result.displayAnswer}”</div>

      {result.wasTranslated && (
        <div className="translation-pill">
          <span>{result.languageLabel || 'Translated'}:</span>
          <span>“{result.rawInput}”</span>
          <span>→</span>
          <strong>“{result.displayAnswer}”</strong>
        </div>
      )}

      <div className="reveal-depth-row" style={{ color: tierMeta.color }}>
        <span>+{result.depth.toLocaleString()}m</span>
        <TokenIcon size={16} />
      </div>

      <div className="reveal-metrics">
        <span>
          DARKNESS <strong>{result.darkness}%</strong>
        </span>
        <span>·</span>
        <span>
          RELEVANCE <strong>{result.relevance}%</strong>
        </span>
      </div>

      <p className="reveal-flavor">{result.flavor}</p>

      <button
        id="btn-next-prompt"
        type="button"
        className="btn-arcade btn-arcade-primary reveal-next-btn"
        onClick={onNext}
      >
        {isLast ? 'VIEW AUTOPSY ▸' : 'NEXT ▸'}
      </button>
    </section>
  );
}
