'use client';

import { useEffect, useState } from 'react';
import type { PublicRoomView } from '@/lib/types';

interface PublicRoomSummary {
  code: string;
  name: string;
  playerCount: number;
  promptCount: number;
  timerSeconds: number;
  status: string;
  diveNumber: number;
}

interface MultiplayerLobbyProps {
  playerId: string;
  codename: string;
  skinId: string;
  seenPromptIds: string[];
  initialJoinCode?: string;
  onEnteredRoom: (room: PublicRoomView) => void;
  onBack: () => void;
}

export function MultiplayerLobby({
  playerId,
  codename,
  skinId,
  seenPromptIds,
  initialJoinCode = '',
  onEnteredRoom,
  onBack,
}: MultiplayerLobbyProps) {
  const [tab, setTab] = useState<'join' | 'create'>('join');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [roomName, setRoomName] = useState(`${codename}’s Abyss`);
  const [promptCount, setPromptCount] = useState(7);
  const [timerSeconds, setTimerSeconds] = useState(25);
  const [isPublic, setIsPublic] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadPublic = async () => {
      try {
        const res = await fetch('/api/rooms', { cache: 'no-store' });
        if (res.ok && active) {
          const data = (await res.json()) as { rooms?: PublicRoomSummary[] };
          setPublicRooms(data.rooms ?? []);
        }
      } catch {
        // ignore transient error
      }
    };
    void loadPublic();
    const id = setInterval(() => void loadPublic(), 5000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const handleJoin = async (codeOverride?: string) => {
    const clean = (codeOverride ?? joinCode).replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) {
      setError('Enter the 6-digit room code.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/rooms/${clean}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, codename, skinId }),
      });
      const data = (await res.json()) as { room?: PublicRoomView; error?: string };
      if (!res.ok || !data.room) {
        setError(data.error || 'Could not join room.');
        return;
      }
      onEnteredRoom(data.room);
    } catch {
      setError('Network error joining room.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId,
          codename,
          skinId,
          roomName,
          isPublic,
          promptCount,
          timerSeconds,
          excludePromptIds: seenPromptIds,
        }),
      });
      const data = (await res.json()) as { room?: PublicRoomView; error?: string };
      if (!res.ok || !data.room) {
        setError(data.error || 'Could not create room.');
        return;
      }
      onEnteredRoom(data.room);
    } catch {
      setError('Network error creating room.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overlay-scroll">
      <div className="panel-card" style={{ maxWidth: 600 }}>
        <div className="panel-header">
          <div className="panel-title">DIVE TOGETHER</div>
          <p className="panel-sub">
            Everyone gets the same prompts at the same instant. Darkest relevant answers sink deepest.
          </p>
        </div>

        <div className="tab-row">
          <button
            type="button"
            className={`tab-btn ${tab === 'join' ? 'active' : ''}`}
            onClick={() => {
              setTab('join');
              setError(null);
            }}
          >
            ROOMS &amp; CODE
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'create' ? 'active' : ''}`}
            onClick={() => {
              setTab('create');
              setError(null);
            }}
          >
            CREATE A ROOM +
          </button>
        </div>

        {error && (
          <div className="refusal-banner" role="alert">
            <span>✕</span>
            <span>{error}</span>
          </div>
        )}

        {tab === 'join' ? (
          <>
            <div className="field-group">
              <label className="field-label" htmlFor="input-room-code">
                Join a Private Room (6-Digit Code)
              </label>
              <div className="join-row">
                <input
                  id="input-room-code"
                  type="text"
                  inputMode="numeric"
                  className="field-input code-input"
                  placeholder="000000"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) =>
                    setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleJoin();
                  }}
                />
                <button
                  id="btn-join-code"
                  type="button"
                  className="btn-arcade btn-arcade-primary"
                  style={{ height: 44, padding: '0 20px', fontSize: 12 }}
                  onClick={() => handleJoin()}
                  disabled={busy || joinCode.length !== 6}
                >
                  {busy ? '...' : 'JOIN'}
                </button>
              </div>
            </div>

            <div className="field-group">
              <div className="field-label">Public Rooms ({publicRooms.length})</div>
              {publicRooms.length === 0 ? (
                <div
                  style={{
                    padding: '18px 14px',
                    textAlign: 'center',
                    fontSize: 12,
                    color: '#66798f',
                    background: 'rgba(10, 16, 25, 0.7)',
                    border: '1px dashed #223246',
                    borderRadius: 8,
                  }}
                >
                  No public dives open right now. Create a private room and share its 6-digit code with friends!
                </div>
              ) : (
                <div className="room-list">
                  {publicRooms.map((r) => (
                    <div key={r.code} className="room-row">
                      <div>
                        <div className="room-row-name">{r.name}</div>
                        <div className="room-row-meta">
                          #{r.code} · {r.promptCount} prompts, {r.timerSeconds}s ·{' '}
                          {r.playerCount}/40 · {r.status.toUpperCase()}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-arcade btn-arcade-primary"
                        style={{ padding: '7px 14px', fontSize: 11 }}
                        onClick={() => handleJoin(r.code)}
                        disabled={busy}
                      >
                        JOIN ▸
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="field-group">
              <label className="field-label" htmlFor="input-room-name">
                Room Name
              </label>
              <input
                id="input-room-name"
                type="text"
                className="field-input"
                maxLength={28}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
              />
            </div>

            <div className="field-grid">
              <div className="field-group">
                <label className="field-label" htmlFor="select-prompts">
                  Standard Prompts
                </label>
                <select
                  id="select-prompts"
                  className="field-input"
                  value={promptCount}
                  onChange={(e) => setPromptCount(Number(e.target.value))}
                >
                  <option value={7}>7 Prompts (Standard)</option>
                  <option value={10}>10 Prompts</option>
                  <option value={14}>14 Prompts</option>
                  <option value={21}>21 Prompts</option>
                </select>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="select-timer">
                  Seconds Per Prompt
                </label>
                <select
                  id="select-timer"
                  className="field-input"
                  value={timerSeconds}
                  onChange={(e) => setTimerSeconds(Number(e.target.value))}
                >
                  <option value={15}>15 seconds (Fast)</option>
                  <option value={20}>20 seconds</option>
                  <option value={25}>25 seconds (Standard)</option>
                  <option value={30}>30 seconds</option>
                  <option value={45}>45 seconds</option>
                  <option value={60}>60 seconds</option>
                </select>
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 12,
                color: '#a2b2c4',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              <span>List in Public Rooms (otherwise private — join by 6-digit code only)</span>
            </label>

            <button
              id="btn-create-room-confirm"
              type="button"
              className="btn-arcade btn-arcade-primary"
              onClick={handleCreate}
              disabled={busy}
            >
              {busy ? 'OPENING ROOM...' : 'CREATE ROOM & GET CODE ▸'}
            </button>
          </>
        )}

        <button
          type="button"
          className="btn-arcade btn-arcade-secondary"
          onClick={onBack}
        >
          ◂ DIVE ON YOUR OWN
        </button>
      </div>
    </div>
  );
}
