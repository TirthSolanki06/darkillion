'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  playClick,
  playDescent,
  playDiveStart,
  playRefusal,
  playSonarPing,
  playTick,
  playTierReveal,
  setSoundEnabled,
} from '@/lib/audio';
import { defaultProfile, loadProfile, saveProfile } from '@/lib/storage';
import {
  DIVER_SKINS,
  STANDARD_PROMPT_COUNT,
  STANDARD_READ_SECONDS,
  STANDARD_TIMER_SECONDS,
  TIER_ORDER,
  TIERS,
} from '@/lib/tiers';
import type {
  DiveRecordEntry,
  PlayerProfile,
  PromptAutopsy,
  PublicPrompt,
  PublicRoomView,
  ScoreResult,
} from '@/lib/types';
import { AbyssCanvas } from './AbyssCanvas';
import { ActivePrompt } from './ActivePrompt';
import { AutopsyReport } from './AutopsyReport';
import { DepthRuler } from './DepthRuler';
import { MultiplayerLobby } from './MultiplayerLobby';
import { MultiplayerRoom } from './MultiplayerRoom';
import { KrillAvatar, SoundIcon } from './PixelIcons';
import { RevealCard } from './RevealCard';
import { ShopModal } from './ShopModal';
import { StartScreen } from './StartScreen';

type AppScreen =
  | 'start'
  | 'solo-reading'
  | 'solo-active'
  | 'solo-diving'
  | 'solo-reveal'
  | 'solo-report'
  | 'mp-lobby'
  | 'mp-room';

interface GameClientProps {
  totalPrompts: number;
  categoryCount: number;
  scoringMode: 'ai-gemini' | 'ai-openai' | 'hybrid';
  roomStore: 'redis' | 'local';
}

export function GameClient({
  totalPrompts,
  categoryCount,
  scoringMode,
  roomStore,
}: GameClientProps) {
  const [profile, setProfile] = useState<PlayerProfile>(() => defaultProfile());
  const [hydrated, setHydrated] = useState(false);

  const [screen, setScreen] = useState<AppScreen>('start');
  const [shopOpen, setShopOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Solo state
  const [prompts, setPrompts] = useState<PublicPrompt[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [entries, setEntries] = useState<DiveRecordEntry[]>([]);
  const [autopsies, setAutopsies] = useState<PromptAutopsy[]>([]);
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [refusalMsg, setRefusalMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [readRem, setReadRem] = useState(STANDARD_READ_SECONDS);
  const [timeRem, setTimeRem] = useState(STANDARD_TIMER_SECONDS);
  const [lastResult, setLastResult] = useState<ScoreResult | null>(null);
  const [lastPassed, setLastPassed] = useState(false);
  const [visualDepth, setVisualDepth] = useState(0);
  const [isDivingAnim, setIsDivingAnim] = useState(false);
  const [accentGlow, setAccentGlow] = useState<string | null>(null);

  // Multiplayer state
  const [activeRoom, setActiveRoom] = useState<PublicRoomView | null>(null);
  const [initialJoinCode, setInitialJoinCode] = useState('');

  const phaseStartRef = useRef<number>(0);
  const lastTickRef = useRef<number>(-1);
  const autoSentRef = useRef<boolean>(false);

  // Load client profile from localStorage + check URL ?room=XXXXXX invite link
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const loaded = loadProfile();
      setProfile(loaded);
      setSoundEnabled(loaded.soundEnabled);
      setHydrated(true);

      const params = new URLSearchParams(window.location.search);
      const roomCode = params.get('room')?.replace(/\D/g, '').slice(0, 6);
      if (roomCode && roomCode.length === 6) {
        setInitialJoinCode(roomCode);
        setScreen('mp-lobby');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const updateProfile = useCallback((updater: (prev: PlayerProfile) => PlayerProfile) => {
    setProfile((prev) => {
      const next = updater(prev);
      saveProfile(next);
      return next;
    });
  }, []);

  const recordSeenPrompts = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      updateProfile((prev) => {
        const merged = Array.from(new Set([...prev.seenPromptIds, ...ids]));
        return { ...prev, seenPromptIds: merged };
      });
    },
    [updateProfile]
  );

  const handleToggleSound = () => {
    updateProfile((prev) => {
      const nextVal = !prev.soundEnabled;
      setSoundEnabled(nextVal);
      if (nextVal) playClick();
      return { ...prev, soundEnabled: nextVal };
    });
  };

  // Start Solo Standard Dive (7 non-repeating prompts)
  const startSoloDive = async () => {
    playDiveStart();
    setLoading(true);
    setRefusalMsg(null);
    setAnswer('');
    setLastResult(null);
    setLastPassed(false);
    setAccentGlow(null);
    setVisualDepth(0);
    setEntries([]);
    setAutopsies([]);
    setCurrentIdx(0);

    try {
      const res = await fetch('/api/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          excludeIds: profile.seenPromptIds,
          count: STANDARD_PROMPT_COUNT,
        }),
      });
      const data = (await res.json()) as {
        prompts?: PublicPrompt[];
        recycled?: boolean;
      };
      if (!data.prompts || data.prompts.length === 0) {
        return;
      }
      setPrompts(data.prompts);
      if (data.recycled) {
        updateProfile((prev) => ({
          ...prev,
          seenPromptIds: data.prompts!.map((p) => p.id),
        }));
      } else {
        recordSeenPrompts(data.prompts.map((p) => p.id));
      }
      phaseStartRef.current = Date.now();
      autoSentRef.current = false;
      lastTickRef.current = -1;
      setReadRem(STANDARD_READ_SECONDS);
      setTimeRem(STANDARD_TIMER_SECONDS);
      setScreen('solo-reading');
      playSonarPing();
    } finally {
      setLoading(false);
    }
  };

  // Solo 3s read-in timer
  useEffect(() => {
    if (screen !== 'solo-reading') return;
    const id = setInterval(() => {
      const elapsed = (Date.now() - phaseStartRef.current) / 1000;
      const rem = Math.max(0, STANDARD_READ_SECONDS - elapsed);
      setReadRem(rem);
      if (rem <= 0) {
        phaseStartRef.current = Date.now();
        setTimeRem(STANDARD_TIMER_SECONDS);
        lastTickRef.current = -1;
        setScreen('solo-active');
      }
    }, 60);
    return () => clearInterval(id);
  }, [screen]);

  const finishPromptAndDive = useCallback(
    (result: ScoreResult | null, passed: boolean, elapsedMs: number) => {
      const prompt = prompts[currentIdx];
      if (!prompt) return;

      setEntries((prev) => [
        ...prev,
        { prompt, result, passed, elapsedMs },
      ]);
      setLastResult(result);
      setLastPassed(passed);

      const gainedDepth = result?.accepted ? result.depth : 0;
      const prevDepth = entries.reduce((sum, e) => sum + (e.result?.depth ?? 0), 0);
      const nextTotalDepth = prevDepth + gainedDepth;

      if (result?.accepted && result.tier) {
        const tierColor = TIERS[result.tier].color;
        setIsDivingAnim(true);
        setVisualDepth(nextTotalDepth);
        setAccentGlow(tierColor);
        setScreen('solo-diving');
        playDescent(gainedDepth);

        updateProfile((prev) => ({
          ...prev,
          tokens: prev.tokens + gainedDepth,
          totalPromptsAnswered: prev.totalPromptsAnswered + 1,
          abyssalHits: prev.abyssalHits + (result.tier === 'ABYSSAL' ? 1 : 0),
          translationsUsed: prev.translationsUsed + (result.wasTranslated ? 1 : 0),
        }));

        const diveMs = Math.min(1100, Math.max(550, 450 + gainedDepth * 0.55));
        setTimeout(() => {
          setIsDivingAnim(false);
          setScreen('solo-reveal');
          playTierReveal(result.tier!);
        }, diveMs);
      } else {
        setAccentGlow(null);
        setScreen('solo-reveal');
        playRefusal();
      }
    },
    [prompts, currentIdx, entries, updateProfile]
  );

  const submitSoloAnswer = useCallback(
    async (text: string, isPass = false, isTimeoutAuto = false) => {
      const prompt = prompts[currentIdx];
      if (!prompt || submitting) return;
      const elapsedMs = Math.min(
        STANDARD_TIMER_SECONDS * 1000,
        Math.max(0, Date.now() - phaseStartRef.current)
      );

      if (isPass || !text.trim()) {
        if (isPass || isTimeoutAuto) {
          finishPromptAndDive(null, isPass, elapsedMs);
        }
        return;
      }

      setSubmitting(true);
      setRefusalMsg(null);
      try {
        const res = await fetch('/api/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ promptId: prompt.id, answer: text }),
        });
        const verdict = (await res.json()) as ScoreResult;

        if (verdict.accepted) {
          setAnswer('');
          finishPromptAndDive(verdict, false, elapsedMs);
        } else if (isTimeoutAuto) {
          finishPromptAndDive(verdict, false, STANDARD_TIMER_SECONDS * 1000);
        } else {
          setRefusalMsg(verdict.reason || 'Answer refused. Try another word.');
          setShakeKey((k) => k + 1);
          playRefusal();
        }
      } catch {
        if (isTimeoutAuto) {
          finishPromptAndDive(null, false, STANDARD_TIMER_SECONDS * 1000);
        } else {
          setRefusalMsg('Scoring connection glitch. Try again.');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [prompts, currentIdx, submitting, finishPromptAndDive]
  );

  // Solo 25s active timer
  useEffect(() => {
    if (screen !== 'solo-active') return;
    const id = setInterval(() => {
      const elapsed = (Date.now() - phaseStartRef.current) / 1000;
      const rem = Math.max(0, STANDARD_TIMER_SECONDS - elapsed);
      setTimeRem(rem);
      const sec = Math.ceil(rem);
      if (sec > 0 && sec <= 10 && sec !== lastTickRef.current) {
        lastTickRef.current = sec;
        playTick(sec <= 5);
      }
      if (rem <= 0 && !autoSentRef.current) {
        autoSentRef.current = true;
        void submitSoloAnswer(answer.trim(), !answer.trim(), true);
      }
    }, 80);
    return () => clearInterval(id);
  }, [screen, answer, submitSoloAnswer]);

  // Enter shortcut on Reveal card to jump to next prompt smoothly
  const handleSoloNext = useCallback(async () => {
    playClick();
    setAccentGlow(null);
    setRefusalMsg(null);
    setAnswer('');

    if (currentIdx + 1 >= prompts.length) {
      const totalDepth = entries.reduce((sum, e) => sum + (e.result?.depth ?? 0), 0);
      updateProfile((prev) => ({
        ...prev,
        totalDives: prev.totalDives + 1,
        bestDepth: Math.max(prev.bestDepth, totalDepth),
      }));
      // Fetch Autopsy answer examples for post-dive review
      try {
        const res = await fetch('/api/prompts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ autopsyIds: prompts.map((p) => p.id) }),
        });
        const data = (await res.json()) as { autopsies?: PromptAutopsy[] };
        setAutopsies(data.autopsies ?? []);
      } catch {
        setAutopsies([]);
      }
      setScreen('solo-report');
      return;
    }

    setCurrentIdx((i) => i + 1);
    phaseStartRef.current = Date.now();
    autoSentRef.current = false;
    lastTickRef.current = -1;
    setReadRem(STANDARD_READ_SECONDS);
    setTimeRem(STANDARD_TIMER_SECONDS);
    setScreen('solo-reading');
    playSonarPing();
  }, [currentIdx, prompts, entries, updateProfile]);

  useEffect(() => {
    if (screen !== 'solo-reveal') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        void handleSoloNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, handleSoloNext]);

  const handleBuyOrEquipSkin = (skinId: string) => {
    const skin = DIVER_SKINS.find((s) => s.id === skinId);
    if (!skin) return;
    playClick();
    updateProfile((prev) => {
      if (prev.unlockedSkins.includes(skinId)) {
        return { ...prev, skinId };
      }
      if (prev.tokens < skin.cost) return prev;
      return {
        ...prev,
        tokens: prev.tokens - skin.cost,
        skinId,
        unlockedSkins: [...prev.unlockedSkins, skinId],
      };
    });
  };

  const handleQuitSolo = () => {
    playClick();
    setVisualDepth(0);
    setAccentGlow(null);
    setIsDivingAnim(false);
    setScreen('start');
  };

  const unseenCount = Math.max(0, totalPrompts - profile.seenPromptIds.length);
  const currentSoloPrompt = prompts[currentIdx];
  const currentSoloDepth = entries.reduce((sum, e) => sum + (e.result?.depth ?? 0), 0);
  const soloUrgent = screen === 'solo-active' && timeRem <= 10;

  const scoringLabel =
    scoringMode === 'ai-gemini'
      ? 'AI JUDGE'
      : scoringMode === 'ai-openai'
        ? 'AI JUDGE'
        : 'HYBRID ENGINE';

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-mark" aria-hidden>
            <svg width="14" height="14" viewBox="0 0 12 12" shapeRendering="crispEdges">
              <rect x="3" y="2" width="6" height="5" fill="#f3ede4" />
              <rect x="4" y="4" width="1" height="2" fill="#170408" />
              <rect x="7" y="4" width="1" height="2" fill="#170408" />
              <rect x="4" y="7" width="4" height="2" fill="#f3ede4" />
              <rect x="5" y="8" width="1" height="1" fill="#170408" />
              <rect x="7" y="8" width="1" height="1" fill="#170408" />
            </svg>
          </div>
          <span className="brand-title">DARKILLION</span>
          <span className="brand-slash">/</span>
          <span className="brand-tagline">only the darkest answers sink deeper</span>
        </div>

        <div className="topbar-right">
          <span
            className="topbar-pill"
            title={
              scoringMode === 'hybrid'
                ? 'Using built-in 274k English dictionary + Indic translator + dark-valence rubric (add GEMINI_API_KEY for live LLM judging)'
                : 'Live AI Judge active for nuance, translation, and darkness scoring'
            }
          >
            <span className={`mode-dot ${scoringMode !== 'hybrid' ? 'ai' : ''}`} />
            <span>{scoringLabel}</span>
          </span>

          <button
            type="button"
            className="topbar-pill"
            onClick={() => {
              playClick();
              setShopOpen(true);
            }}
            aria-label="Open profile and locker"
          >
            <KrillAvatar skinId={profile.skinId} size={18} />
            <span>{hydrated ? profile.codename : 'Diver'}</span>
          </button>
        </div>
      </header>

      <main className="stage-shell">
        <AbyssCanvas
          depth={visualDepth}
          diving={isDivingAnim}
          urgent={soloUrgent}
          skinId={profile.skinId}
          accentGlow={accentGlow}
        />

        {(screen === 'solo-reading' ||
          screen === 'solo-active' ||
          screen === 'solo-diving' ||
          screen === 'solo-reveal' ||
          screen === 'mp-room') && <DepthRuler depth={visualDepth} />}

        <div className="stage-content">
          {screen === 'start' && (
            <StartScreen
              tokens={hydrated ? profile.tokens : 0}
              bestDepth={hydrated ? profile.bestDepth : 0}
              totalPrompts={totalPrompts}
              unseenCount={hydrated ? unseenCount : totalPrompts}
              categoryCount={categoryCount}
              soundEnabled={profile.soundEnabled}
              loading={loading}
              onToggleSound={handleToggleSound}
              onOpenLocker={() => {
                playClick();
                setShopOpen(true);
              }}
              onStartSolo={() => void startSoloDive()}
              onOpenMultiplayer={() => {
                playClick();
                setScreen('mp-lobby');
              }}
            />
          )}

          {(screen === 'solo-reading' ||
            screen === 'solo-active' ||
            screen === 'solo-diving' ||
            screen === 'solo-reveal') &&
            currentSoloPrompt && (
              <>
                <div className="hud-top">
                  <div className="hud-badge">
                    <div className="hud-depth-stack">
                      <span className="hud-label">DEPTH</span>
                      <span className="hud-value">
                        {currentSoloDepth.toLocaleString()}m
                      </span>
                    </div>
                  </div>

                  <div className="hud-progress">
                    <div className="progress-pips">
                      {prompts.map((p, i) => {
                        const completed = entries[i];
                        const isRevealed =
                          completed && (i < currentIdx || screen === 'solo-reveal');
                        const tColor =
                          isRevealed && completed.result?.tier
                            ? TIERS[completed.result.tier].color
                            : undefined;
                        return (
                          <span
                            key={p.id}
                            className={`progress-pip ${
                              i === currentIdx ? 'current' : ''
                            } ${isRevealed && !tColor ? 'miss' : ''}`}
                            style={
                              tColor
                                ? {
                                    background: tColor,
                                    borderColor: tColor,
                                    boxShadow: `0 0 8px ${tColor}66`,
                                  }
                                : undefined
                            }
                          />
                        );
                      })}
                    </div>
                    <span className="progress-caption">
                      PROMPT {currentIdx + 1} OF {prompts.length}
                    </span>
                  </div>

                  <div className="hud-actions">
                    <button
                      type="button"
                      className={`hud-icon-btn ${profile.soundEnabled ? '' : 'muted'}`}
                      onClick={handleToggleSound}
                      aria-label="Toggle sound"
                    >
                      <SoundIcon enabled={profile.soundEnabled} />
                    </button>
                    <button
                      type="button"
                      className="hud-icon-btn"
                      onClick={handleQuitSolo}
                    >
                      QUIT
                    </button>
                  </div>
                </div>

                {(screen === 'solo-reading' || screen === 'solo-active') && (
                  <ActivePrompt
                    prompt={currentSoloPrompt}
                    phase={screen === 'solo-reading' ? 'reading' : 'active'}
                    readRemainingSec={readRem}
                    timeRemainingSec={timeRem}
                    totalTimerSec={STANDARD_TIMER_SECONDS}
                    answer={answer}
                    onChangeAnswer={setAnswer}
                    onSubmit={(e) => {
                      e?.preventDefault();
                      if (screen !== 'solo-active' || !answer.trim()) return;
                      void submitSoloAnswer(answer.trim(), false, false);
                    }}
                    onPass={() => void submitSoloAnswer('', true, false)}
                    submitting={submitting}
                    refusalMessage={refusalMsg}
                    shakeKey={shakeKey}
                  />
                )}

                {screen === 'solo-diving' && (
                  <div
                    style={{
                      flex: 1,
                      display: 'grid',
                      placeItems: 'center',
                      pointerEvents: 'none',
                    }}
                  >
                    <div
                      className="hud-value"
                      style={{
                        fontSize: 22,
                        color: '#ece7df',
                        textShadow: '0 4px 20px rgba(0,0,0,0.9)',
                      }}
                    >
                      DESCENDING...
                    </div>
                  </div>
                )}

                {screen === 'solo-reveal' && (
                  <RevealCard
                    result={lastResult}
                    passed={lastPassed}
                    isLast={currentIdx + 1 >= prompts.length}
                    onNext={() => void handleSoloNext()}
                  />
                )}
              </>
            )}

          {screen === 'solo-report' && (
            <AutopsyReport
              entries={entries}
              autopsies={autopsies}
              loading={loading}
              onDiveAgain={() => void startSoloDive()}
              onPlayFriends={() => {
                setVisualDepth(0);
                setAccentGlow(null);
                setScreen('mp-lobby');
              }}
              onMenu={handleQuitSolo}
            />
          )}

          {screen === 'mp-lobby' && (
            <MultiplayerLobby
              playerId={profile.id}
              codename={profile.codename}
              skinId={profile.skinId}
              seenPromptIds={profile.seenPromptIds}
              initialJoinCode={initialJoinCode}
              onEnteredRoom={(room) => {
                setActiveRoom(room);
                setVisualDepth(0);
                setScreen('mp-room');
              }}
              onBack={() => {
                setInitialJoinCode('');
                setVisualDepth(0);
                setScreen('start');
              }}
            />
          )}

          {screen === 'mp-room' && activeRoom && (
            <MultiplayerRoom
              initialRoom={activeRoom}
              playerId={profile.id}
              seenPromptIds={profile.seenPromptIds}
              soundEnabled={profile.soundEnabled}
              onToggleSound={handleToggleSound}
              onDepthChange={(d, diving, _urgent, glow) => {
                setVisualDepth(d);
                setIsDivingAnim(diving);
                setAccentGlow(glow);
              }}
              onRecordSeen={recordSeenPrompts}
              onLeave={() => {
                setActiveRoom(null);
                setVisualDepth(0);
                setAccentGlow(null);
                setScreen('start');
              }}
            />
          )}
        </div>
      </main>

      {/* Below-the-Fold Dark Editorial Guide (Mirrors Krillion's rules/tier table) */}
      <section className="editorial-shell" aria-label="How to play Darkillion">
        <div className="editorial-inner">
          <div>
            <h2 className="editorial-h1">Normal questions. Brutally dark answers.</h2>
            <p className="editorial-lead">
              <strong>DARKILLION</strong> keeps the fast, tense format of Krillion Unlimited — 7 open
              prompts, 3 seconds to read, 25 seconds on the dial, and every point sinks you 10 metres
              into an obsidian trench. The twist: instead of hunting obscure trivia, you earn depth
              for how <em>dark</em> and <em>relevant</em> your valid English answer is.
            </p>
          </div>

          <div>
            <h3 className="editorial-h2">Standard Dive Rules</h3>
            <div className="rules-grid">
              <div className="rule-step">
                <div className="rule-num">01 / ONE MODE</div>
                <p className="rule-text">
                  Every solo dive deals 7 unseen prompts from {totalPrompts} handcrafted questions
                  across {categoryCount} categories. No question repeats until you exhaust the bank.
                </p>
              </div>
              <div className="rule-step">
                <div className="rule-num">02 / ENGLISH ONLY</div>
                <p className="rule-text">
                  Only answers with real meaning in English earn points. Type in{' '}
                  <strong>Hindi (हिंदी)</strong>, <strong>Gujarati (ગુજરાતી)</strong>, Hinglish, or
                  Gujlish and we auto-translate to English before judging.
                </p>
              </div>
              <div className="rule-step">
                <div className="rule-num">03 / RELEVANCE GATE</div>
                <p className="rule-text">
                  Edgy gibberish and unrelated dark words are refused. Refusals only cost you time
                  so you can try again before the 25-second dial hits zero.
                </p>
              </div>
              <div className="rule-step">
                <div className="rule-num">04 / FRIENDS BY CODE</div>
                <p className="rule-text">
                  Create a private room for a 6-digit code and invite link. Everyone answers
                  simultaneously, reactions fly, and all reveals drop together.
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="editorial-h2">The Six Darkness Tiers</h3>
            <table className="tier-table">
              <thead>
                <tr>
                  <th>Tier</th>
                  <th>Points</th>
                  <th>Depth</th>
                  <th>What Lands Here</th>
                </tr>
              </thead>
              <tbody>
                {TIER_ORDER.map((id) => {
                  const t = TIERS[id];
                  return (
                    <tr key={id}>
                      <td style={{ color: t.color, fontFamily: 'var(--font-pixel)', fontSize: 11 }}>
                        {t.label}
                      </td>
                      <td>{t.points} pts</td>
                      <td>+{t.depth.toLocaleString()}m</td>
                      <td style={{ color: 'var(--ink-secondary)' }}>{t.defaultQuip}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        DARKILLION · {totalPrompts} QUESTIONS · {categoryCount} CATEGORIES · EN / HI / GU ·{' '}
        ROOM SYNC: {roomStore === 'redis' ? 'UPSTASH REDIS' : 'LOCAL DEMO'}
      </footer>

      {shopOpen && (
        <ShopModal
          profile={profile}
          totalPrompts={totalPrompts}
          onUpdateCodename={(name) => {
            playClick();
            updateProfile((prev) => ({ ...prev, codename: name.slice(0, 22) }));
          }}
          onBuyOrEquipSkin={handleBuyOrEquipSkin}
          onResetSeen={() => {
            playClick();
            updateProfile((prev) => ({ ...prev, seenPromptIds: [] }));
          }}
          onClose={() => {
            playClick();
            setShopOpen(false);
          }}
        />
      )}
    </>
  );
}
