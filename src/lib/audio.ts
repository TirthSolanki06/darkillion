'use client';

import type { TierId } from './types';

let ctx: AudioContext | null = null;
let enabled = true;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || !enabled) return null;
  if (!ctx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function setSoundEnabled(value: boolean): void {
  enabled = value;
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  delay = 0,
  endFreq?: number
): void {
  const c = getCtx();
  if (!c) return;
  const start = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

export function playClick(): void {
  tone(520, 0.045, 'square', 0.035, 0, 340);
}

export function playDiveStart(): void {
  tone(240, 0.14, 'sawtooth', 0.05, 0, 120);
  tone(180, 0.25, 'triangle', 0.08, 0.08, 70);
}

export function playSonarPing(): void {
  tone(880, 0.28, 'sine', 0.06, 0, 840);
  tone(880, 0.22, 'sine', 0.025, 0.18, 840);
}

export function playTick(urgent = false): void {
  tone(urgent ? 720 : 420, urgent ? 0.07 : 0.04, urgent ? 'square' : 'triangle', urgent ? 0.045 : 0.025);
}

export function playRefusal(): void {
  tone(160, 0.12, 'sawtooth', 0.07, 0, 95);
  tone(115, 0.18, 'square', 0.05, 0.09, 75);
}

export function playDescent(depthDelta: number): void {
  const dur = Math.min(1.1, 0.35 + depthDelta / 1500);
  tone(220, dur, 'triangle', 0.07, 0, 58);
  // Subtle bubble blips
  const bubbles = Math.max(2, Math.round(depthDelta / 220));
  for (let i = 0; i < bubbles; i++) {
    tone(300 + i * 75, 0.06, 'sine', 0.03, i * 0.11, 560 + i * 90);
  }
}

export function playTierReveal(tier: TierId): void {
  switch (tier) {
    case 'VANILLA':
      tone(293, 0.18, 'sine', 0.06, 0);
      break;
    case 'SUSPICIOUS':
      tone(311, 0.16, 'triangle', 0.07, 0);
      tone(392, 0.2, 'triangle', 0.06, 0.1);
      break;
    case 'MORBID':
      tone(262, 0.22, 'triangle', 0.07, 0);
      tone(311, 0.26, 'triangle', 0.07, 0.1);
      break;
    case 'BLEAK':
      tone(220, 0.25, 'sawtooth', 0.045, 0);
      tone(261, 0.3, 'triangle', 0.07, 0.09);
      tone(329, 0.36, 'sine', 0.07, 0.18);
      break;
    case 'VICIOUS':
      tone(164, 0.35, 'sawtooth', 0.06, 0, 146);
      tone(246, 0.4, 'triangle', 0.08, 0.1);
      tone(392, 0.45, 'sine', 0.06, 0.18);
      break;
    case 'ABYSSAL':
      // Deep obsidian chord
      tone(98, 0.9, 'sawtooth', 0.06, 0, 82);
      tone(146, 0.85, 'triangle', 0.08, 0.05);
      tone(220, 0.75, 'sine', 0.07, 0.12);
      tone(440, 0.65, 'sine', 0.055, 0.22, 415);
      tone(659, 0.5, 'sine', 0.04, 0.3);
      break;
  }
}

export function playJoinChime(): void {
  tone(440, 0.1, 'sine', 0.05, 0);
  tone(554, 0.14, 'sine', 0.05, 0.08);
}

export function playReactionPop(): void {
  tone(640, 0.06, 'sine', 0.035, 0, 880);
}
