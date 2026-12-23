'use client';

import { useState } from 'react';
import { getDiveRank, TIER_EMOJI, TIERS } from '@/lib/tiers';
import type { DiveRecordEntry, PromptAutopsy } from '@/lib/types';

interface AutopsyReportProps {
  entries: DiveRecordEntry[];
  autopsies: PromptAutopsy[];
  onDiveAgain: () => void;
  onPlayFriends: () => void;
  onMenu: () => void;
  loading?: boolean;
}

export function AutopsyReport({
  entries,
  autopsies,
  onDiveAgain,
  onPlayFriends,
  onMenu,
  loading = false,
}: AutopsyReportProps) {
  const [expandedId, setExpandedId] = useState<string | null>(
    entries[0]?.prompt.id ?? null
  );
  const [copied, setCopied] = useState(false);

  const totalPoints = entries.reduce((sum, e) => sum + (e.result?.points ?? 0), 0);
  const totalDepth = totalPoints * 10;
  const maxDepth = entries.length * 1000;
  const rank = getDiveRank(totalDepth);
  const abyssalCount = entries.filter((e) => e.result?.tier === 'ABYSSAL').length;
  const translatedCount = entries.filter((e) => e.result?.wasTranslated).length;

  const darkestEntry = [...entries]
    .filter((e) => e.result?.accepted)
    .sort((a, b) => (b.result?.darkness ?? 0) - (a.result?.darkness ?? 0))[0];

  const handleShare = async () => {
    const grid = entries
      .map((e) => (e.result?.tier ? TIER_EMOJI[e.result.tier] : '⬛'))
      .join('');
    const text = `DARKILLION · ${totalDepth.toLocaleString()}m / ${maxDepth.toLocaleString()}m\n${rank.title}\n${grid}\nCan you sink deeper?`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard block
    }
  };

  const autopsyMap = new Map<string, PromptAutopsy>();
  for (const a of autopsies) autopsyMap.set(a.id, a);

  return (
    <div className="overlay-scroll">
      <div className="panel-card">
        <div className="report-hero">
          <span className="hud-label">THE AUTOPSY · STANDARD DIVE</span>
          <div className="report-depth">{totalDepth.toLocaleString()}m</div>
          <div className="report-rank">{rank.title}</div>
          <p className="panel-sub">{rank.note}</p>
        </div>

        <div className="report-stats-grid">
          <div className="stat-tile">
            <div className="stat-tile-val">
              {totalPoints}/{entries.length * 100}
            </div>
            <div className="stat-tile-lbl">Points</div>
          </div>
          <div className="stat-tile">
            <div className="stat-tile-val" style={{ color: '#ffbe42' }}>
              {abyssalCount}
            </div>
            <div className="stat-tile-lbl">Abyssal</div>
          </div>
          <div className="stat-tile">
            <div className="stat-tile-val" style={{ color: '#42cdd4' }}>
              +{totalDepth.toLocaleString()}
            </div>
            <div className="stat-tile-lbl">Tokens</div>
          </div>
          <div className="stat-tile">
            <div className="stat-tile-val" style={{ color: '#f03e5e' }}>
              {darkestEntry?.result ? `${darkestEntry.result.darkness}%` : '—'}
            </div>
            <div className="stat-tile-lbl">Peak Dark</div>
          </div>
        </div>

        {translatedCount > 0 && (
          <div className="translation-pill" style={{ alignSelf: 'center' }}>
            {translatedCount} multilingual answer{translatedCount > 1 ? 's' : ''} translated to English
          </div>
        )}

        <div className="report-actions">
          <button
            id="btn-dive-again"
            type="button"
            className="btn-arcade btn-arcade-primary"
            onClick={onDiveAgain}
            disabled={loading}
          >
            {loading ? 'DEALING...' : '▼ DIVE AGAIN ▼'}
          </button>
          <button
            id="btn-share-result"
            type="button"
            className="btn-arcade btn-arcade-cyan"
            onClick={handleShare}
          >
            {copied ? 'COPIED ✓' : 'SHARE'}
          </button>
          <button
            type="button"
            className="btn-arcade btn-arcade-secondary"
            onClick={onPlayFriends}
          >
            FRIENDS
          </button>
          <button
            type="button"
            className="btn-arcade btn-arcade-secondary"
            onClick={onMenu}
          >
            MENU
          </button>
        </div>

        <div className="autopsy-list">
          <div className="hud-label" style={{ paddingLeft: 4 }}>
            PROMPT AUTOPSY — CLICK ANY ROW TO INSPECT NORMAL → ABYSSAL EXAMPLES
          </div>
          {entries.map((entry, idx) => {
            const tierMeta = entry.result?.tier ? TIERS[entry.result.tier] : null;
            const autopsy = autopsyMap.get(entry.prompt.id);
            const isOpen = expandedId === entry.prompt.id;

            return (
              <div key={entry.prompt.id} className="autopsy-item">
                <button
                  type="button"
                  className="autopsy-row-btn"
                  onClick={() => setExpandedId(isOpen ? null : entry.prompt.id)}
                >
                  <div className="autopsy-row-left">
                    <span
                      className="tier-chip"
                      style={{
                        color: tierMeta?.color ?? '#8091a6',
                        background: tierMeta?.dimBg ?? 'rgba(70,87,107,0.2)',
                        border: `1px solid ${tierMeta?.color ?? '#46576b'}`,
                      }}
                    >
                      {tierMeta ? tierMeta.label : entry.passed ? 'PASS' : 'MISS'}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="autopsy-prompt">
                        {idx + 1}. {entry.prompt.text}
                      </div>
                      <div className="autopsy-your-ans">
                        {entry.result?.accepted
                          ? `You: “${entry.result.displayAnswer}”${
                              entry.result.wasTranslated
                                ? ` (from “${entry.result.rawInput}”)`
                                : ''
                            } · Dark ${entry.result.darkness}% · Rel ${entry.result.relevance}%`
                          : entry.passed
                            ? 'Passed'
                            : entry.result?.reason || 'No valid answer in time'}
                      </div>
                    </div>
                  </div>
                  <span
                    className="autopsy-depth"
                    style={{ color: tierMeta?.color ?? '#66798f' }}
                  >
                    +{entry.result?.depth ?? 0}m {isOpen ? '▾' : '▸'}
                  </span>
                </button>

                {isOpen && autopsy && (
                  <div className="autopsy-drawer">
                    {autopsy.examples.map((ex, i) => {
                      const em = TIERS[ex.tier];
                      return (
                        <div key={`${ex.text}-${i}`} className="example-chip">
                          <div className="example-chip-top">
                            <span style={{ color: em.color }}>{em.label}</span>
                            <span style={{ color: '#66798f' }}>+{em.depth}m</span>
                          </div>
                          <div className="example-chip-word">{ex.text}</div>
                          {ex.quip && (
                            <div className="example-chip-quip">{ex.quip}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
