'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  playDescent,
  playJoinChime,
  playReactionPop,
  playRefusal,
  playSonarPing,
  playTick,
  playTierReveal,
} from '@/lib/audio';
import { REACTION_EMOJIS, TIERS } from '@/lib/tiers';
import type { PublicRoomView } from '@/lib/types';
import { ActivePrompt } from './ActivePrompt';
import { KrillAvatar, SoundIcon, TierPixelIcon, TokenIcon } from './PixelIcons';

interface MultiplayerRoomProps {
  initialRoom: PublicRoomView;
  playerId: string;
  seenPromptIds: string[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onDepthChange: (depth: number, diving: boolean, urgent: boolean, glow: string | null) => void;
  onRecordSeen: (ids: string[]) => void;
  onLeave: () => void;
}

export function MultiplayerRoom({
  initialRoom,
  playerId,
  seenPromptIds,
  soundEnabled,
  onToggleSound,
  onDepthChange,
  onRecordSeen,
  onLeave,
}: MultiplayerRoomProps) {
  const [room, setRoom] = useState<PublicRoomView>(initialRoom);
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [refusalMsg, setRefusalMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [copiedMode, setCopiedMode] = useState<'code' | 'link' | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(
    () => initialRoom.serverNow - Date.now()
  );
  const [nowMs, setNowMs] = useState(() => initialRoom.serverNow);
  const [busyAction, setBusyAction] = useState(false);

  const lastRoundIdxRef = useRef<number>(-1);
  const lastStatusRef = useRef<string>(initialRoom.status);
  const lastPlayerCountRef = useRef<number>(initialRoom.players.length);
  const lastReactionIdRef = useRef<string | null>(null);
  const autoSubmittedRoundRef = useRef<number>(-1);
  const lastTickSecRef = useRef<number>(-1);
  const leavingRef = useRef<boolean>(false);
  const pollAbortRef = useRef<AbortController | null>(null);

  const isHost = room.hostId === playerId;
  const me = room.players.find((p) => p.id === playerId) ?? null;

  // Poll server room state smoothly (1.1s during rounds, 1.8s in waiting/reveal)
  useEffect(() => {
    let active = true;
    const poll = async () => {
      if (!active || leavingRef.current) return;
      pollAbortRef.current?.abort();
      const controller = new AbortController();
      pollAbortRef.current = controller;
      try {
        const res = await fetch(
          `/api/rooms/${room.code}?playerId=${encodeURIComponent(playerId)}`,
          { cache: 'no-store', signal: controller.signal }
        );
        if (!res.ok || !active || leavingRef.current) return;
        const data = (await res.json()) as { room?: PublicRoomView };
        if (data.room && active && !leavingRef.current) {
          setRoom(data.room);
          setClockOffsetMs(data.room.serverNow - Date.now());
        }
      } catch {
        // ignore abort / transient glitch
      }
    };
    const intervalMs =
      room.status === 'active' || room.status === 'reading' ? 1100 : 1800;
    const id = setInterval(poll, intervalMs);
    return () => {
      active = false;
      clearInterval(id);
      pollAbortRef.current?.abort();
    };
  }, [room.code, room.status, playerId]);

  // Smooth local clock tick synced to server timestamp
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 120);
    return () => clearInterval(id);
  }, []);

  const serverNowEst = nowMs + clockOffsetMs;
  const round = room.currentRound;
  const readRem = round ? Math.max(0, (round.activeAt - serverNowEst) / 1000) : 0;
  const timeRem = round ? Math.max(0, (round.endsAt - serverNowEst) / 1000) : 0;
  const effectivePhase: 'reading' | 'active' =
    round && readRem > 0.05 ? 'reading' : 'active';
  const urgent =
    (room.status === 'active' || room.status === 'reading') &&
    effectivePhase === 'active' &&
    timeRem <= 10 &&
    !round?.mySubmission;

  // Update canvas depth / glow / urgent visuals
  useEffect(() => {
    const myDepth = me?.totalDepth ?? 0;
    let glow: string | null = null;
    if (room.status === 'reveal' && round?.mySubmission?.result?.tier) {
      glow = TIERS[round.mySubmission.result.tier].color;
    }
    onDepthChange(myDepth, false, urgent, glow);
  }, [me?.totalDepth, room.status, round?.mySubmission, urgent, onDepthChange]);

  // Round transitions, audio cues, and clearing input
  useEffect(() => {
    if (room.players.length > lastPlayerCountRef.current) {
      playJoinChime();
    }
    lastPlayerCountRef.current = room.players.length;

    const latestReaction = room.reactions[room.reactions.length - 1];
    if (latestReaction && latestReaction.id !== lastReactionIdRef.current) {
      if (lastReactionIdRef.current !== null) playReactionPop();
      lastReactionIdRef.current = latestReaction.id;
    }

    if (round && round.index !== lastRoundIdxRef.current) {
      lastRoundIdxRef.current = round.index;
      setAnswer('');
      setRefusalMsg(null);
      autoSubmittedRoundRef.current = -1;
      lastTickSecRef.current = -1;
      playSonarPing();
      onRecordSeen([round.prompt.id]);
    }

    if (room.status === 'reveal' && lastStatusRef.current !== 'reveal') {
      const myTier = round?.mySubmission?.result?.tier;
      if (myTier) {
        playDescent(TIERS[myTier].depth);
        playTierReveal(myTier);
      } else {
        playRefusal();
      }
    }
    lastStatusRef.current = room.status;
  }, [room, round, onRecordSeen]);

  // Subtle countdown ticks in final 10s
  useEffect(() => {
    if (
      (room.status === 'active' || room.status === 'reading') &&
      effectivePhase === 'active' &&
      !round?.mySubmission
    ) {
      const sec = Math.ceil(timeRem);
      if (sec > 0 && sec <= 10 && sec !== lastTickSecRef.current) {
        lastTickSecRef.current = sec;
        playTick(sec <= 5);
      }
    }
  }, [room.status, effectivePhase, timeRem, round?.mySubmission]);

  const submitAnswer = useCallback(
    async (text: string, pass = false, isTimeoutAuto = false) => {
      if (!round || submitting) return;
      setSubmitting(true);
      setRefusalMsg(null);
      try {
        const res = await fetch(`/api/rooms/${room.code}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId, answer: text, pass, isTimeoutAuto }),
        });
        const data = (await res.json()) as {
          room?: PublicRoomView;
          result?: { accepted: boolean; reason?: string; tier?: string; depth?: number } | null;
        };
        if (data.room) setRoom(data.room);
        if (!pass && data.result && !data.result.accepted && !isTimeoutAuto) {
          setRefusalMsg(data.result.reason || 'Answer refused.');
          setShakeKey((k) => k + 1);
          playRefusal();
        } else if (!pass && data.result?.accepted) {
          setAnswer('');
          playSonarPing();
        }
      } catch {
        if (!isTimeoutAuto) setRefusalMsg('Network error submitting answer.');
      } finally {
        setSubmitting(false);
      }
    },
    [round, submitting, room.code, playerId]
  );

  // Auto-submit when timer expires
  useEffect(() => {
    if (!round || round.mySubmission) return;
    if (room.status !== 'active' && room.status !== 'reading') return;
    if (effectivePhase === 'active' && timeRem <= 0 && autoSubmittedRoundRef.current !== round.index) {
      autoSubmittedRoundRef.current = round.index;
      void submitAnswer(answer.trim(), !answer.trim(), true);
    }
  }, [timeRem, effectivePhase, room.status, round, answer, submitAnswer]);

  const handleStartDive = async () => {
    setBusyAction(true);
    try {
      const res = await fetch(`/api/rooms/${room.code}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, excludePromptIds: seenPromptIds }),
      });
      const data = (await res.json()) as { room?: PublicRoomView };
      if (data.room) setRoom(data.room);
    } finally {
      setBusyAction(false);
    }
  };

  const handleAdvance = async () => {
    setBusyAction(true);
    try {
      const res = await fetch(`/api/rooms/${room.code}/advance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId }),
      });
      const data = (await res.json()) as { room?: PublicRoomView };
      if (data.room) setRoom(data.room);
    } finally {
      setBusyAction(false);
    }
  };

  const handleReact = async (emoji: string) => {
    try {
      const res = await fetch(`/api/rooms/${room.code}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, emoji }),
      });
      const data = (await res.json()) as { room?: PublicRoomView };
      if (data.room) setRoom(data.room);
    } catch {
      // ignore
    }
  };

  const handleCopy = async (mode: 'code' | 'link') => {
    const text =
      mode === 'code'
        ? room.code
        : `${window.location.origin}/?room=${room.code}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleLeave = async () => {
    leavingRef.current = true;
    pollAbortRef.current?.abort();
    try {
      await fetch(`/api/rooms/${room.code}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId }),
      });
    } catch {
      // ignore
    }
    onLeave();
  };

  const revealSorted = useMemo(() => {
    if (!round?.revealSubmissions) return [];
    return room.players
      .map((p) => ({
        player: p,
        sub: round.revealSubmissions?.[p.id] ?? null,
      }))
      .sort((a, b) => {
        const ap = a.sub?.result?.points ?? 0;
        const bp = b.sub?.result?.points ?? 0;
        if (bp !== ap) return bp - ap;
        return (a.sub?.elapsedMs ?? 99999) - (b.sub?.elapsedMs ?? 99999);
      });
  }, [room.players, round]);

  const topHud = (
    <div className="hud-top">
      <div className="hud-badge">
        <div className="hud-depth-stack">
          <span className="hud-label">ROOM {room.code}</span>
          <span className="hud-value">{(me?.totalDepth ?? 0).toLocaleString()}m</span>
        </div>
      </div>

      {round && (room.status === 'reading' || room.status === 'active' || room.status === 'reveal') && (
        <div className="hud-progress">
          <div className="progress-pips">
            {Array.from({ length: room.totalRounds }).map((_, i) => (
              <span
                key={i}
                className={`progress-pip ${i === round.index ? 'current' : ''}`}
                style={
                  i < round.index
                    ? { background: '#3eb8b0', borderColor: '#3eb8b0' }
                    : undefined
                }
              />
            ))}
          </div>
          <span className="progress-caption">
            PROMPT {round.index + 1} OF {room.totalRounds} · {round.lockedCount}/{room.players.length} LOCKED
          </span>
        </div>
      )}

      <div className="hud-actions">
        <button
          type="button"
          className={`hud-icon-btn ${soundEnabled ? '' : 'muted'}`}
          onClick={onToggleSound}
          aria-label="Toggle sound"
        >
          <SoundIcon enabled={soundEnabled} />
        </button>
        <button type="button" className="hud-icon-btn" onClick={handleLeave}>
          LEAVE
        </button>
      </div>
    </div>
  );

  const reactionsLayer = room.reactions.length > 0 && (
    <div className="reaction-toast-layer" aria-live="polite">
      {room.reactions.slice(-4).map((rx) => (
        <div key={rx.id} className="reaction-toast">
          <span>{rx.emoji}</span>
          <span>{rx.codename}</span>
        </div>
      ))}
    </div>
  );

  // ---- WAITING LOBBY ----
  if (room.status === 'waiting') {
    return (
      <>
        {topHud}
        {reactionsLayer}
        <div className="overlay-scroll">
          <div className="panel-card" style={{ maxWidth: 640 }}>
            <div className="panel-header">
              <div className="panel-title">{room.settings.name}</div>
              <p className="panel-sub">
                {room.settings.promptCount} prompts · {room.settings.timerSeconds}s each ·{' '}
                {room.settings.isPublic ? 'Public' : 'Private'} Standard Dive
              </p>
            </div>

            <div className="room-code-hero">
              <span className="hud-label">SHARE THIS 6-DIGIT CODE WITH FRIENDS</span>
              <div className="room-code-digits">
                {room.code.slice(0, 3)} {room.code.slice(3)}
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn-arcade btn-arcade-secondary"
                  onClick={() => handleCopy('code')}
                >
                  {copiedMode === 'code' ? 'CODE COPIED ✓' : 'COPY CODE'}
                </button>
                <button
                  type="button"
                  className="btn-arcade btn-arcade-cyan"
                  style={{ fontSize: 11, padding: '10px 16px' }}
                  onClick={() => handleCopy('link')}
                >
                  {copiedMode === 'link' ? 'LINK COPIED ✓' : 'COPY INVITE LINK'}
                </button>
              </div>
            </div>

            <div className="field-group">
              <div className="field-label">DIVERS IN LOBBY ({room.players.length}/40)</div>
              <div className="player-roster">
                {room.players.map((p) => (
                  <div key={p.id} className={`player-chip ${p.isHost ? 'host' : ''}`}>
                    <KrillAvatar skinId={p.skinId} size={30} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="player-chip-name" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {p.codename}
                        </span>
                        {p.id === playerId && (
                          <span style={{ fontSize: 9, color: '#42cdd4', flexShrink: 0 }}>
                            (YOU)
                          </span>
                        )}
                      </div>
                      <div className="player-chip-sub">
                        {p.isHost ? 'HOST' : 'READY'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="reaction-bar">
              {REACTION_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  className="react-btn"
                  onClick={() => handleReact(em)}
                  aria-label={`Send reaction ${em}`}
                >
                  {em}
                </button>
              ))}
            </div>

            {isHost ? (
              <button
                id="btn-room-start"
                type="button"
                className="btn-arcade btn-arcade-primary"
                onClick={handleStartDive}
                disabled={busyAction}
              >
                {busyAction ? 'STARTING...' : '▼ BEGIN DESCENT ▼'}
              </button>
            ) : (
              <div className="locked-wait-card">
                <div className="hud-value" style={{ fontSize: 12 }}>
                  WAITING FOR HOST
                </div>
                <div className="panel-sub">
                  As soon as the host dives, everyone gets Prompt 1 simultaneously.
                </div>
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  // ---- ACTIVE / READING ROUND ----
  if ((room.status === 'reading' || room.status === 'active') && round) {
    const remainingCount = Math.max(0, room.players.length - round.lockedCount);
    const mySub = round.mySubmission;

    return (
      <>
        {topHud}
        {reactionsLayer}
        <ActivePrompt
          prompt={round.prompt}
          phase={effectivePhase}
          readRemainingSec={readRem}
          timeRemainingSec={timeRem}
          totalTimerSec={room.settings.timerSeconds}
          answer={answer}
          onChangeAnswer={setAnswer}
          onSubmit={(e) => {
            e?.preventDefault();
            if (!answer.trim() || effectivePhase === 'reading') return;
            void submitAnswer(answer.trim(), false, false);
          }}
          onPass={() => void submitAnswer('', true, false)}
          submitting={submitting}
          refusalMessage={refusalMsg}
          shakeKey={shakeKey}
          extraMeta={`${round.lockedCount} of ${room.players.length} divers locked in`}
          lockedNotice={
            mySub
              ? mySub.accepted && mySub.result
                ? `Your answer “${mySub.result.displayAnswer}” is sealed. Waiting for ${remainingCount} more diver${remainingCount === 1 ? '' : 's'} (or clock) before simultaneous reveal…`
                : `Locked in. Waiting for ${remainingCount} more diver${remainingCount === 1 ? '' : 's'} before reveal…`
              : null
          }
        />
      </>
    );
  }

  // ---- SIMULTANEOUS REVEAL ----
  if (room.status === 'reveal' && round) {
    return (
      <>
        {topHud}
        {reactionsLayer}
        <div className="overlay-scroll">
          <div className="panel-card">
            <div className="panel-header">
              <span className="hud-label">
                ROUND {round.index + 1} REVEAL · {round.prompt.category}
              </span>
              <div className="panel-title" style={{ fontSize: 18 }}>
                {round.prompt.text}
              </div>
            </div>

            <div className="reveal-table">
              {revealSorted.map(({ player, sub }, idx) => {
                const res = sub?.result ?? null;
                const tierMeta = res?.tier ? TIERS[res.tier] : null;
                return (
                  <div
                    key={player.id}
                    className={`reveal-row ${idx === 0 && res?.accepted ? 'winner' : ''}`}
                  >
                    <div className="reveal-rank-num">#{idx + 1}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      {tierMeta ? (
                        <TierPixelIcon tier={tierMeta.id} size={34} />
                      ) : (
                        <KrillAvatar skinId={player.skinId} size={30} />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div className="player-chip-name">
                          {player.codename}
                          {player.id === playerId ? ' (You)' : ''}
                          {' · '}
                          <span style={{ color: tierMeta?.color ?? '#8091a6' }}>
                            {tierMeta ? tierMeta.label : sub?.passed ? 'PASS' : 'MISS'}
                          </span>
                        </div>
                        <div className="autopsy-your-ans">
                          {res?.accepted
                            ? `“${res.displayAnswer}”${
                                res.wasTranslated ? ` (from “${res.rawInput}”)` : ''
                              } · Dark ${res.darkness}% · Rel ${res.relevance}%`
                            : res?.reason || 'Passed / timed out'}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div
                        className="autopsy-depth"
                        style={{ color: tierMeta?.color ?? '#66798f' }}
                      >
                        +{res?.depth ?? 0}m
                      </div>
                      <div className="player-chip-sub">
                        Total {player.totalDepth.toLocaleString()}m
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="reaction-bar">
              {REACTION_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  className="react-btn"
                  onClick={() => handleReact(em)}
                >
                  {em}
                </button>
              ))}
            </div>

            {isHost ? (
              <button
                type="button"
                className="btn-arcade btn-arcade-primary"
                onClick={handleAdvance}
                disabled={busyAction}
              >
                {round.index + 1 >= room.totalRounds
                  ? 'FINAL STANDINGS ▸'
                  : 'NEXT PROMPT ▸'}
              </button>
            ) : (
              <div className="panel-sub" style={{ textAlign: 'center' }}>
                Waiting for the host to sink to the next prompt…
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  // ---- FINAL STANDINGS ----
  return (
    <>
      {topHud}
      {reactionsLayer}
      <div className="overlay-scroll">
        <div className="panel-card">
          <div className="report-hero">
            <span className="hud-label">DIVE #{room.diveNumber} COMPLETE · FINAL STANDINGS</span>
            <div className="report-depth">
              {room.players[0]?.totalDepth.toLocaleString() ?? 0}m
            </div>
            <div className="report-rank">
              WINNER: {room.players[0]?.codename ?? '—'}
            </div>
            <p className="panel-sub">Ties broken by faster total accepted answer time.</p>
          </div>

          <div className="reveal-table">
            {room.players.map((p, idx) => (
              <div key={p.id} className={`reveal-row ${idx === 0 ? 'winner' : ''}`}>
                <div className="reveal-rank-num">#{idx + 1}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <KrillAvatar skinId={p.skinId} size={32} />
                  <div>
                    <div className="player-chip-name">
                      {p.codename}
                      {p.id === playerId ? ' (You)' : ''}
                    </div>
                    <div className="player-chip-sub">
                      {p.totalPoints} pts · {p.abyssalCount} Abyssal ·{' '}
                      {(p.totalAcceptedTimeMs / 1000).toFixed(1)}s
                    </div>
                  </div>
                </div>
                <div
                  className="autopsy-depth"
                  style={{ color: idx === 0 ? '#ffbe42' : '#42cdd4', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <span>{p.totalDepth.toLocaleString()}m</span>
                  <TokenIcon size={14} />
                </div>
              </div>
            ))}
          </div>

          <div className="reaction-bar">
            {REACTION_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                className="react-btn"
                onClick={() => handleReact(em)}
              >
                {em}
              </button>
            ))}
          </div>

          <div className="report-actions">
            {isHost ? (
              <button
                type="button"
                className="btn-arcade btn-arcade-primary"
                onClick={handleStartDive}
                disabled={busyAction}
              >
                {busyAction ? 'DEALING...' : 'PLAY AGAIN (NEW PROMPTS)'}
              </button>
            ) : (
              <div className="panel-sub">Waiting for host to launch rematch…</div>
            )}
            <button
              type="button"
              className="btn-arcade btn-arcade-secondary"
              onClick={handleLeave}
            >
              LEAVE ROOM
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
