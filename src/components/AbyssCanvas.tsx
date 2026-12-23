'use client';

import { useEffect, useRef } from 'react';
import { DEPTH_LANDMARKS, DIVER_SKINS } from '@/lib/tiers';

interface AbyssCanvasProps {
  /** Current visual depth in metres (smoothly interpolated inside the canvas loop) */
  depth: number;
  /** True while descending rapidly after answering */
  diving?: boolean;
  /** True during the last 10 seconds of a prompt */
  urgent?: boolean;
  /** Equipped pixel krill skin ID */
  skinId?: string;
  /** Optional glow color during tier reveal */
  accentGlow?: string | null;
}

interface Mote {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  alpha: number;
  tint: string;
}

interface Bubble {
  x: number;
  y: number;
  r: number;
  speed: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function mixColor(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, c));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, c));
  const bl = Math.round(lerp(a & 255, b & 255, c));
  return `rgb(${r}, ${g}, ${bl})`;
}

export function AbyssCanvas({
  depth,
  diving = false,
  urgent = false,
  skinId = 'pale-krill',
  accentGlow = null,
}: AbyssCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ depth, diving, urgent, skinId, accentGlow });
  useEffect(() => {
    propsRef.current = { depth, diving, urgent, skinId, accentGlow };
  }, [depth, diving, urgent, skinId, accentGlow]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let displayDepth = propsRef.current.depth;
    let time = 0;
    let lastTs = performance.now();

    // Pre-seed drifting bioluminescent ash motes & bubbles
    const motes: Mote[] = Array.from({ length: 68 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      size: i % 5 === 0 ? 3 : 2,
      speedY: 0.008 + Math.random() * 0.025,
      speedX: (Math.random() - 0.5) * 0.01,
      alpha: 0.16 + Math.random() * 0.45,
      tint: i % 7 === 0 ? '#f03e5e' : i % 3 === 0 ? '#42cdd4' : '#8da5be',
    }));

    const bubbles: Bubble[] = Array.from({ length: 24 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 2.5,
      speed: 0.05 + Math.random() * 0.11,
    }));

    const stars = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.55,
      twinkle: Math.random() * Math.PI * 2,
      size: Math.random() > 0.78 ? 2 : 1,
    }));

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(320, Math.floor(parent.clientHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drawPixelKrill = (
      cx: number,
      cy: number,
      scale: number,
      skinIdNow: string,
      urgentNow: boolean,
      divingNow: boolean
    ) => {
      const skin = DIVER_SKINS.find((s) => s.id === skinIdNow) ?? DIVER_SKINS[0];
      const bobY = Math.sin(time * (urgentNow ? 14 : 2.8)) * (urgentNow ? 4 : 3);
      const tilt = divingNow ? 0.5 : urgentNow ? Math.sin(time * 24) * 0.14 : Math.sin(time * 2.2) * 0.06;

      ctx.save();
      ctx.translate(cx, cy + bobY);
      ctx.rotate(tilt);

      // Faint headlamp cone pointing down-right
      if (displayDepth > 120) {
        const coneAlpha = Math.min(0.22, (displayDepth - 120) / 1400);
        const grad = ctx.createLinearGradient(0, 0, 140, 70);
        grad.addColorStop(0, `rgba(255, 224, 150, ${coneAlpha})`);
        grad.addColorStop(1, 'rgba(255, 224, 150, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(8 * scale, 0);
        ctx.lineTo(145, -24);
        ctx.lineTo(145, 78);
        ctx.closePath();
        ctx.fill();
      }

      const px = (gx: number, gy: number, gw: number, gh: number, color: string) => {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(gx * scale), Math.round(gy * scale), Math.ceil(gw * scale), Math.ceil(gh * scale));
      };

      // Shadow tail / antennae
      px(-6, -1, 2, 3, skin.primaryColor);
      px(-7, -2, 2, 1, skin.accentColor);
      px(-7, 2, 2, 1, skin.accentColor);
      // Body segments
      px(-4, -2, 8, 5, skin.primaryColor);
      px(-3, -3, 6, 2, skin.accentColor);
      // Head
      px(4, -1, 3, 3, skin.primaryColor);
      // Glowing eye
      px(3, -1, 2, 2, skin.eyeColor);
      px(4, -1, 1, 1, urgentNow ? '#ff5473' : '#ece7df');
      // Antennae flicking
      const flick = Math.sin(time * 9) > 0 ? 0 : 1;
      px(6, -3 + flick, 2, 1, skin.accentColor);
      px(7, -4 + flick, 2, 1, skin.accentColor);
      // Tiny legs
      const legOff = Math.sin(time * 10) > 0 ? 1 : 0;
      px(-2, 3, 1, 2 + legOff, skin.accentColor);
      px(0, 3, 1, 2 + (1 - legOff), skin.accentColor);
      px(2, 3, 1, 2 + legOff, skin.accentColor);

      ctx.restore();
    };

    const drawSubmarine = (w: number, h: number, yBase: number) => {
      const cycle = (time * 26) % (w + 320);
      const sx = cycle - 160;
      const sy = yBase + Math.sin(time * 1.4) * 8;
      ctx.save();
      ctx.translate(sx, sy);

      // Amber sweeping headlight beam
      const beam = ctx.createLinearGradient(58, 0, 260, 0);
      beam.addColorStop(0, 'rgba(255, 190, 90, 0.25)');
      beam.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(54, -2);
      ctx.lineTo(260, -48);
      ctx.lineTo(260, 52);
      ctx.closePath();
      ctx.fill();

      // Pixel iron bathysphere / submarine silhouette (dark amber instead of bright yellow)
      ctx.fillStyle = '#2e2b24';
      ctx.fillRect(-44, -10, 92, 22);
      ctx.fillStyle = '#473c28';
      ctx.fillRect(-38, -14, 78, 6);
      ctx.fillStyle = '#6e5225';
      ctx.fillRect(-14, -24, 24, 12);
      ctx.fillStyle = '#241c13';
      ctx.fillRect(-6, -32, 6, 8);
      // Glowing amber portholes
      ctx.fillStyle = '#ffbe42';
      ctx.fillRect(-24, -4, 7, 7);
      ctx.fillRect(-6, -4, 7, 7);
      ctx.fillRect(14, -4, 7, 7);
      ctx.fillRect(46, -5, 6, 9);
      // Propeller flicker
      const propH = Math.sin(time * 28) > 0 ? 18 : 10;
      ctx.fillStyle = '#19222b';
      ctx.fillRect(-52, -propH / 2, 6, propH);

      ctx.restore();
    };

    const drawShipwreck = (w: number, h: number, yPos: number) => {
      ctx.save();
      ctx.translate(w * 0.22, yPos);
      ctx.rotate(-0.14);
      ctx.fillStyle = 'rgba(10, 16, 24, 0.72)';
      // Hull
      ctx.fillRect(-85, 0, 170, 38);
      ctx.fillRect(-98, -10, 38, 14);
      ctx.fillRect(58, -16, 36, 18);
      // Broken masts
      ctx.fillRect(-26, -68, 7, 68);
      ctx.fillRect(-46, -44, 48, 5);
      ctx.fillRect(28, -52, 6, 52);
      ctx.fillRect(10, -28, 36, 4);
      // Eerie crimson lantern flicker on bow
      const flicker = 0.25 + Math.sin(time * 6.5) * 0.12;
      ctx.fillStyle = `rgba(240, 62, 94, ${flicker})`;
      ctx.fillRect(80, -22, 4, 4);
      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      time += dt;

      const { depth: targetDepth, diving: divingNow, urgent: urgentNow, skinId: skinNow, accentGlow: glowNow } =
        propsRef.current;

      // Smoothly ease display depth
      const easeRate = divingNow ? 4.2 : 2.6;
      displayDepth += (targetDepth - displayDepth) * Math.min(1, dt * easeRate);

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      // Surface visibility fades cleanly as depth sinks past 260m
      const surfaceOffset = Math.min(h * 1.4, displayDepth * 2.1);
      const waterLineY = Math.round(h * 0.64 - surfaceOffset);
      const depthNorm = Math.min(1, displayDepth / 7000);

      // ---- 1. BACKGROUND OCEAN / ABYSS GRADIENT ----
      const topOcean =
        displayDepth < 300
          ? mixColor('#0f2d3d', '#071420', displayDepth / 300)
          : mixColor('#071420', '#020408', Math.min(1, (displayDepth - 300) / 5000));
      const botOcean =
        displayDepth < 300
          ? mixColor('#091e2b', '#040b12', displayDepth / 300)
          : mixColor('#040b12', '#010205', Math.min(1, (displayDepth - 300) / 5000));

      const oGrad = ctx.createLinearGradient(0, 0, 0, h);
      oGrad.addColorStop(0, topOcean);
      oGrad.addColorStop(1, botOcean);
      ctx.fillStyle = oGrad;
      ctx.fillRect(0, 0, w, h);

      // ---- 2. STORMY MIDNIGHT SKY (when near surface) ----
      if (waterLineY > -40) {
        const skyH = Math.max(0, waterLineY);
        // Stepped pixel gradient bands (nod to Krillion's pixel sky)
        const bands = 7;
        for (let b = 0; b < bands; b++) {
          const t = b / (bands - 1);
          ctx.fillStyle = mixColor('#080d17', '#1a2736', t);
          const by = Math.floor((skyH / bands) * b);
          const bh = Math.ceil(skyH / bands) + 2;
          ctx.fillRect(0, by, w, bh);
        }

        // Subtle flickering stars
        for (const s of stars) {
          const a = 0.25 + 0.4 * Math.abs(Math.sin(time * 1.4 + s.twinkle));
          ctx.fillStyle = `rgba(230, 224, 212, ${a})`;
          ctx.fillRect(Math.floor(s.x * w), Math.floor(s.y * skyH), s.size, s.size);
        }

        // Pale bone-ivory moon with crimson halo
        const mx = Math.floor(w * 0.8);
        const my = Math.floor(Math.max(58, skyH * 0.34));
        const moonGlow = ctx.createRadialGradient(mx, my, 12, mx, my, 92);
        moonGlow.addColorStop(0, 'rgba(236, 226, 206, 0.28)');
        moonGlow.addColorStop(0.55, 'rgba(240, 62, 94, 0.08)');
        moonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = moonGlow;
        ctx.beginPath();
        ctx.arc(mx, my, 92, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#e8dfd0';
        ctx.beginPath();
        ctx.arc(mx, my, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c4b8a6';
        ctx.fillRect(mx - 10, my - 8, 8, 5);
        ctx.fillRect(mx + 4, my + 4, 10, 6);
        ctx.fillRect(mx - 4, my + 12, 6, 4);

        // Drifting storm clouds
        ctx.fillStyle = 'rgba(13, 21, 32, 0.72)';
        const cloudDrift = (time * 8) % (w + 260);
        for (let c = 0; c < 4; c++) {
          const cx = ((cloudDrift + c * (w * 0.32)) % (w + 260)) - 130;
          const cy = 44 + (c % 2) * 46;
          ctx.fillRect(Math.floor(cx), cy, 96, 16);
          ctx.fillRect(Math.floor(cx + 18), cy - 10, 56, 12);
          ctx.fillRect(Math.floor(cx + 34), cy + 12, 42, 6);
        }

        // Left pixel cliff island + red-and-bone striped lighthouse
        const islX = Math.max(12, Math.floor(w * 0.08));
        ctx.fillStyle = '#0c131d';
        ctx.fillRect(islX - 24, waterLineY - 22, 130, 26);
        ctx.fillRect(islX, waterLineY - 34, 86, 14);

        // Sweeping lighthouse amber beacon
        const beamAngle = Math.sin(time * 0.75) * 0.14;
        ctx.save();
        ctx.translate(islX + 46, waterLineY - 94);
        ctx.rotate(beamAngle);
        const lhGrad = ctx.createLinearGradient(0, 0, 280, 0);
        lhGrad.addColorStop(0, 'rgba(255, 190, 66, 0.24)');
        lhGrad.addColorStop(1, 'rgba(255, 190, 66, 0)');
        ctx.fillStyle = lhGrad;
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.lineTo(280, -36);
        ctx.lineTo(280, 36);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Lighthouse tower stripes
        for (let stripe = 0; stripe < 5; stripe++) {
          ctx.fillStyle = stripe % 2 === 0 ? '#cfc5b6' : '#a6233d';
          ctx.fillRect(islX + 38, waterLineY - 46 - stripe * 10, 16, 10);
        }
        ctx.fillStyle = '#ffbe42';
        ctx.fillRect(islX + 40, waterLineY - 102, 12, 7);
        ctx.fillStyle = '#18212e';
        ctx.fillRect(islX + 36, waterLineY - 106, 20, 4);

        // Dead silhouetted tree beside lighthouse
        ctx.fillStyle = '#070b12';
        ctx.fillRect(islX + 12, waterLineY - 62, 5, 30);
        ctx.fillRect(islX + 4, waterLineY - 56, 10, 3);
        ctx.fillRect(islX + 16, waterLineY - 52, 9, 3);

        // Rocking dive boat in clear open water left of center buttons
        const bx = Math.floor(w * 0.21);
        const by = waterLineY + Math.sin(time * 2.1) * 3;
        ctx.fillStyle = '#141e2b';
        ctx.fillRect(bx - 36, by - 12, 72, 14);
        ctx.fillRect(bx - 42, by - 16, 84, 6);
        ctx.fillStyle = '#263447';
        ctx.fillRect(bx - 16, by - 28, 30, 14);
        // Crimson diver flag
        ctx.fillStyle = '#cfc5b6';
        ctx.fillRect(bx + 22, by - 42, 3, 28);
        ctx.fillStyle = '#f03e5e';
        ctx.fillRect(bx + 25, by - 42, 14, 9);
        ctx.fillStyle = '#f3ede4';
        ctx.beginPath();
        ctx.moveTo(bx + 25, by - 42);
        ctx.lineTo(bx + 39, by - 33);
        ctx.strokeStyle = '#f3ede4';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Flickering bow lantern
        ctx.fillStyle = '#ffbe42';
        ctx.fillRect(bx - 34, by - 21, 4, 4);

        // Faint caustic rays dipping beneath the surface
        ctx.save();
        for (let r = 0; r < 5; r++) {
          const rx = w * (0.14 + r * 0.18) + Math.sin(time * 0.6 + r) * 14;
          const rayGrad = ctx.createLinearGradient(rx, waterLineY, rx + 50, waterLineY + 260);
          rayGrad.addColorStop(0, 'rgba(66, 205, 212, 0.085)');
          rayGrad.addColorStop(1, 'rgba(66, 205, 212, 0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(rx - 22, waterLineY);
          ctx.lineTo(rx + 26, waterLineY);
          ctx.lineTo(rx + 88, waterLineY + 260);
          ctx.lineTo(rx + 18, waterLineY + 260);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Choppy pixel wave crests
        ctx.fillStyle = '#255d73';
        for (let x = 0; x < w; x += 12) {
          const wy = waterLineY + Math.round(Math.sin(time * 3.1 + x * 0.04) * 3);
          ctx.fillRect(x, wy - 2, 10, 4);
        }
        ctx.fillStyle = '#6ec6d1';
        for (let x = 0; x < w; x += 28) {
          const wy = waterLineY + Math.round(Math.sin(time * 3.1 + x * 0.04) * 3);
          ctx.fillRect(x + ((time * 12) % 28), wy - 3, 12, 2);
        }
      }

      // ---- 3. FLANKING ABYSSAL CANYON CLIFFS ----
      ctx.fillStyle = `rgba(6, 11, 18, ${0.52 + depthNorm * 0.35})`;
      const cliffTop = Math.max(0, waterLineY + 12);
      const cliffW = Math.max(46, Math.floor(w * 0.08));
      // Left wall jagged steps
      for (let y = cliffTop; y < h; y += 36) {
        const worldY = y + displayDepth * 0.9;
        const jag = Math.round(Math.sin(worldY * 0.015) * 18 + Math.cos(worldY * 0.04) * 10);
        ctx.fillRect(0, y, Math.max(12, cliffW + jag), 38);
      }
      // Right wall jagged steps
      for (let y = cliffTop; y < h; y += 36) {
        const worldY = y + displayDepth * 0.9;
        const jag = Math.round(Math.cos(worldY * 0.018) * 18 + Math.sin(worldY * 0.036) * 10);
        const rw = Math.max(12, cliffW + jag);
        ctx.fillRect(w - rw, y, rw, 38);
      }

      // ---- 4. MID-OCEAN SETPIECES (Shipwreck, Submarine, Blinking Leviathan Eyes) ----
      if (displayDepth >= 220 && displayDepth <= 950) {
        const wreckY = h * 0.55 + (460 - displayDepth) * 0.7;
        drawShipwreck(w, h, wreckY);
      }
      if (displayDepth >= 420) {
        const subY = h * 0.42 + Math.sin(displayDepth * 0.004) * 60;
        drawSubmarine(w, h, subY);
      }
      // Titanic silhouette deeper down
      if (displayDepth >= 3400 && displayDepth <= 4200) {
        drawShipwreck(w, h, h * 0.6 + (3800 - displayDepth) * 0.5);
      }
      // Subtle blinking abyssal eyes past 1,400m
      if (displayDepth >= 1400) {
        const blinkCycle = Math.sin(time * 0.7);
        if (blinkCycle > 0.25) {
          const ex = w * 0.16;
          const ey = h * 0.34;
          const ea = Math.min(0.65, (blinkCycle - 0.25) * 0.9);
          ctx.fillStyle = `rgba(240, 62, 94, ${ea})`;
          ctx.fillRect(ex, ey, 5, 3);
          ctx.fillRect(ex + 16, ey, 5, 3);
        }
      }

      // ---- 5. AMBIENT BIOLUMINESCENT MOTES ----
      const speedMult = divingNow ? 5.5 : 1;
      for (const m of motes) {
        m.y -= m.speedY * dt * speedMult;
        m.x += m.speedX * dt;
        if (m.y < -0.02) {
          m.y = 1.02;
          m.x = Math.random();
        }
        if (m.x < 0) m.x = 1;
        if (m.x > 1) m.x = 0;

        // Only draw below waterline
        const py = m.y * h;
        if (py > waterLineY) {
          ctx.globalAlpha = m.alpha;
          ctx.fillStyle = m.tint;
          ctx.fillRect(Math.floor(m.x * w), Math.floor(py), m.size, m.size);
        }
      }
      ctx.globalAlpha = 1;

      // ---- 6. SPEED LINES & BUBBLES WHILE DIVING ----
      if (divingNow || displayDepth > 60) {
        for (const b of bubbles) {
          b.y -= b.speed * dt * (divingNow ? 3.2 : 0.75);
          if (b.y < Math.max(0, waterLineY / h)) {
            b.y = 1.04;
            b.x = Math.random();
          }
          const bx = b.x * w + Math.sin(time * 2 + b.r * 5) * 6;
          const by = b.y * h;
          ctx.strokeStyle = divingNow
            ? 'rgba(130, 232, 238, 0.36)'
            : 'rgba(110, 175, 195, 0.14)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(bx, by, b.r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (divingNow) {
        ctx.strokeStyle = 'rgba(240, 235, 225, 0.11)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 16; i++) {
          const lx = ((i * 97 + Math.sin(time * 5 + i) * 30) % w + w) % w;
          const ly = ((time * 900 + i * 140) % (h + 160)) - 80;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx, ly + 64);
          ctx.stroke();
        }
      }

      // ---- 7. OPTIONAL REVEAL AURA & KRILL DIVER ----
      if (glowNow) {
        const g = ctx.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.42, 260);
        g.addColorStop(0, `${glowNow}33`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      if (displayDepth < 140) {
        // Bobbing clearly beneath the dive boat in open water
        const kx = w * 0.21;
        const ky = Math.max(h * 0.72, waterLineY + 62);
        drawPixelKrill(kx, ky, 3.2, skinNow, urgentNow, divingNow);
      } else if (divingNow) {
        drawPixelKrill(w * 0.5, h * 0.52, 3.6, skinNow, false, true);
      }

      // ---- 8. SUBTLE BOTTOM-LEFT DEPTH LANDMARK CALLOUT ----
      if (displayDepth > 80) {
        let closest = DEPTH_LANDMARKS[0];
        let minDiff = Math.abs(displayDepth - closest.depth);
        for (const lm of DEPTH_LANDMARKS) {
          const d = Math.abs(displayDepth - lm.depth);
          if (d < minDiff) {
            minDiff = d;
            closest = lm;
          }
        }
        if (minDiff < 700) {
          const fade = Math.max(0.55, 1 - minDiff / 950);
          ctx.fillStyle = `rgba(198, 214, 232, ${fade * 0.82})`;
          ctx.font = '11px "JetBrains Mono", monospace';
          ctx.fillText(`${closest.depth}m`, 22, h - 38);
          ctx.fillText(closest.label, 22, h - 22);
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="abyss-canvas" aria-hidden />
      <div className="scanlines" aria-hidden />
      <div className="vignette" aria-hidden />
    </>
  );
}
