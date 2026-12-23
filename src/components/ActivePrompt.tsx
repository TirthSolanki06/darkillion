'use client';

import { useEffect, useRef } from 'react';
import type { PublicPrompt } from '@/lib/types';

interface ActivePromptProps {
  prompt: PublicPrompt;
  phase: 'reading' | 'active';
  readRemainingSec: number;
  timeRemainingSec: number;
  totalTimerSec: number;
  answer: string;
  onChangeAnswer: (v: string) => void;
  onSubmit: (e?: React.FormEvent) => void;
  onPass: () => void;
  submitting: boolean;
  refusalMessage: string | null;
  shakeKey: number;
  lockedNotice?: string | null;
  disabled?: boolean;
  extraMeta?: string | null;
}

export function ActivePrompt({
  prompt,
  phase,
  readRemainingSec,
  timeRemainingSec,
  totalTimerSec,
  answer,
  onChangeAnswer,
  onSubmit,
  onPass,
  submitting,
  refusalMessage,
  shakeKey,
  lockedNotice = null,
  disabled = false,
  extraMeta = null,
}: ActivePromptProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!disabled && inputRef.current) {
      inputRef.current.focus();
    }
  }, [prompt.id, phase, disabled]);

  const urgent = phase === 'active' && timeRemainingSec <= 10;
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const ratio =
    phase === 'reading'
      ? Math.max(0, Math.min(1, readRemainingSec / 3))
      : Math.max(0, Math.min(1, timeRemainingSec / Math.max(1, totalTimerSec)));
  const dashOffset = circumference * (1 - ratio);

  return (
    <section className="prompt-screen" aria-label={`Prompt: ${prompt.text}`}>
      <div className="prompt-card-wrap">
        <div className="prompt-card">
          <div className="prompt-meta">
            <span className="prompt-cat">{prompt.category}</span>
            <span className={`prompt-diff ${prompt.difficulty}`}>
              {prompt.difficulty}
            </span>
          </div>

          <h2 className="prompt-text">{prompt.text}</h2>

          <div className="prompt-cue">
            {phase === 'reading' ? (
              <span className="readin-overlay">
                READ · STARTING IN {Math.max(1, Math.ceil(readRemainingSec))}
              </span>
            ) : (
              '▼ darker & relevant answers sink deeper ▼'
            )}
          </div>
        </div>

        {extraMeta && <div className="lang-hint">{extraMeta}</div>}
      </div>

      {lockedNotice ? (
        <div className="locked-wait-card">
          <div className="hud-value" style={{ fontSize: 13 }}>
            LOCKED IN
          </div>
          <div className="panel-sub">{lockedNotice}</div>
        </div>
      ) : (
        <div className="answer-dock">
          {refusalMessage && (
            <div key={shakeKey} className="refusal-banner" role="alert">
              <span>✕</span>
              <span>{refusalMessage}</span>
            </div>
          )}

          <form className="answer-bar" onSubmit={onSubmit}>
            <div
              className={`timer-dial ${urgent ? 'urgent' : ''}`}
              aria-label={
                phase === 'reading'
                  ? `Reading countdown ${Math.ceil(readRemainingSec)} seconds`
                  : `${Math.ceil(timeRemainingSec)} seconds remaining`
              }
            >
              <svg viewBox="0 0 58 58">
                <circle className="timer-dial-track" cx="29" cy="29" r={radius} />
                <circle
                  className="timer-dial-arc"
                  cx="29"
                  cy="29"
                  r={radius}
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <span className="timer-dial-num">
                {phase === 'reading'
                  ? `${Math.max(1, Math.ceil(readRemainingSec))}`
                  : `${Math.max(0, Math.ceil(timeRemainingSec))}`}
              </span>
            </div>

            <div className="answer-input-wrap">
              <input
                ref={inputRef}
                id="input-answer"
                type="text"
                className={`answer-input ${refusalMessage ? 'shake' : ''}`}
                placeholder={
                  phase === 'reading'
                    ? 'Think of your darkest relevant answer…'
                    : 'Type one answer (English, हिंदी, ગુજરાતી)…'
                }
                value={answer}
                onChange={(e) => onChangeAnswer(e.target.value)}
                disabled={submitting || disabled}
                maxLength={80}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </div>

            <button
              id="btn-pass"
              type="button"
              className="btn-arcade btn-arcade-secondary btn-pass"
              onClick={onPass}
              disabled={submitting || disabled || phase === 'reading'}
            >
              PASS
            </button>

            <button
              id="btn-dive"
              type="submit"
              className="btn-arcade btn-arcade-primary btn-dive"
              disabled={!answer.trim() || submitting || disabled || phase === 'reading'}
            >
              {submitting ? '...' : 'DIVE'}
            </button>
          </form>

          <div className="lang-hint">
            English meaning required · Hindi &amp; Gujarati auto-translated · Speed only breaks ties
          </div>
        </div>
      )}
    </section>
  );
}
