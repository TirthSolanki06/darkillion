'use client';

import { DIVER_SKINS } from '@/lib/tiers';
import type { TierId } from '@/lib/types';

export function TokenIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden>
      <rect x="3" y="1" width="6" height="1" fill="#8ff4f8" />
      <rect x="2" y="2" width="8" height="1" fill="#42cdd4" />
      <rect x="1" y="3" width="10" height="6" fill="#218c94" />
      <rect x="2" y="3" width="8" height="5" fill="#42cdd4" />
      <rect x="3" y="4" width="6" height="3" fill="#0d3136" />
      <rect x="4" y="5" width="2" height="2" fill="#9df7fa" />
      <rect x="2" y="9" width="8" height="1" fill="#1b6f75" />
      <rect x="3" y="10" width="6" height="1" fill="#0e4246" />
    </svg>
  );
}

export function SoundIcon({ enabled }: { enabled: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
      <rect x="2" y="6" width="3" height="4" fill="currentColor" />
      <rect x="5" y="5" width="2" height="6" fill="currentColor" />
      <rect x="7" y="3" width="2" height="10" fill="currentColor" />
      {enabled ? (
        <>
          <rect x="11" y="5" width="1" height="6" fill="currentColor" />
          <rect x="13" y="3" width="1" height="10" fill="currentColor" />
        </>
      ) : (
        <>
          <rect x="11" y="6" width="1" height="1" fill="#f03e5e" />
          <rect x="12" y="7" width="1" height="2" fill="#f03e5e" />
          <rect x="13" y="6" width="1" height="1" fill="#f03e5e" />
          <rect x="11" y="9" width="1" height="1" fill="#f03e5e" />
          <rect x="13" y="9" width="1" height="1" fill="#f03e5e" />
        </>
      )}
    </svg>
  );
}

/** Mini pixel krill/diver avatar matching skin colors */
export function KrillAvatar({ skinId = 'pale-krill', size = 28 }: { skinId?: string; size?: number }) {
  const skin = DIVER_SKINS.find((s) => s.id === skinId) ?? DIVER_SKINS[0];
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
      <rect x="2" y="7" width="2" height="3" fill={skin.primaryColor} />
      <rect x="4" y="6" width="7" height="5" fill={skin.primaryColor} />
      <rect x="5" y="5" width="5" height="2" fill={skin.accentColor} />
      <rect x="11" y="7" width="2" height="3" fill={skin.primaryColor} />
      <rect x="9" y="7" width="2" height="2" fill={skin.eyeColor} />
      <rect x="5" y="11" width="1" height="2" fill={skin.accentColor} />
      <rect x="7" y="11" width="1" height="2" fill={skin.accentColor} />
      <rect x="9" y="11" width="1" height="2" fill={skin.accentColor} />
      <rect x="12" y="5" width="2" height="1" fill={skin.accentColor} />
      <rect x="13" y="4" width="1" height="1" fill={skin.accentColor} />
    </svg>
  );
}

/** Hand-crafted pixel-art creature / relic badge for each darkness tier */
export function TierPixelIcon({ tier, size = 64 }: { tier: TierId; size?: number }) {
  switch (tier) {
    case 'VANILLA':
      // Pale harmless surface minnow
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
          <rect x="2" y="6" width="2" height="4" fill="#4f6d88" />
          <rect x="4" y="5" width="8" height="6" fill="#6b8fae" />
          <rect x="6" y="4" width="4" height="1" fill="#9bc0dc" />
          <rect x="6" y="6" width="4" height="2" fill="#b7d4ea" />
          <rect x="10" y="7" width="2" height="2" fill="#0d1722" />
          <rect x="11" y="7" width="1" height="1" fill="#eef6fc" />
          <rect x="12" y="6" width="2" height="4" fill="#6b8fae" />
        </svg>
      );
    case 'SUSPICIOUS':
      // Peering unblinking deep-water eye
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
          <rect x="3" y="5" width="10" height="6" fill="#1b5957" />
          <rect x="2" y="6" width="12" height="4" fill="#2c8f89" />
          <rect x="4" y="6" width="8" height="4" fill="#d9f4f2" />
          <rect x="6" y="6" width="4" height="4" fill="#3eb8b0" />
          <rect x="7" y="7" width="2" height="2" fill="#051316" />
          <rect x="8" y="6" width="1" height="1" fill="#ffffff" />
          <rect x="5" y="4" width="6" height="1" fill="#6be2da" />
        </svg>
      );
    case 'MORBID':
      // Cracked mossy gravestone
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
          <rect x="5" y="2" width="6" height="1" fill="#c3d977" />
          <rect x="4" y="3" width="8" height="10" fill="#7c913a" />
          <rect x="5" y="3" width="6" height="9" fill="#9db44b" />
          <rect x="7" y="5" width="2" height="5" fill="#2d3812" />
          <rect x="6" y="6" width="4" height="1" fill="#2d3812" />
          <rect x="9" y="9" width="1" height="1" fill="#2d3812" />
          <rect x="10" y="10" width="1" height="2" fill="#2d3812" />
          <rect x="2" y="13" width="12" height="2" fill="#4f5e24" />
        </svg>
      );
    case 'BLEAK':
      // Glowing ember abyssal jellyfish (nod to Krillion's RARE icon!)
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
          <rect x="5" y="2" width="6" height="1" fill="#ffd08a" />
          <rect x="4" y="3" width="8" height="1" fill="#ffae42" />
          <rect x="3" y="4" width="10" height="4" fill="#f58826" />
          <rect x="4" y="4" width="3" height="2" fill="#ffd08a" />
          <rect x="4" y="8" width="8" height="1" fill="#a8490f" />
          <rect x="4" y="9" width="1" height="4" fill="#f58826" />
          <rect x="6" y="9" width="1" height="5" fill="#ffae42" />
          <rect x="8" y="9" width="1" height="4" fill="#f58826" />
          <rect x="10" y="9" width="1" height="5" fill="#ffae42" />
          <rect x="11" y="12" width="1" height="2" fill="#a8490f" />
          <rect x="5" y="12" width="1" height="2" fill="#a8490f" />
        </svg>
      );
    case 'VICIOUS':
      // Fanged crimson anglerfish / skull maw
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
          <rect x="4" y="2" width="8" height="2" fill="#f03e5e" />
          <rect x="3" y="4" width="10" height="6" fill="#d92647" />
          <rect x="4" y="4" width="8" height="4" fill="#ff5e7a" />
          <rect x="4" y="6" width="3" height="3" fill="#170408" />
          <rect x="9" y="6" width="3" height="3" fill="#170408" />
          <rect x="5" y="7" width="1" height="1" fill="#ffbe42" />
          <rect x="10" y="7" width="1" height="1" fill="#ffbe42" />
          <rect x="7" y="9" width="2" height="1" fill="#170408" />
          <rect x="5" y="10" width="6" height="4" fill="#a61e39" />
          <rect x="6" y="11" width="1" height="2" fill="#f5ebe6" />
          <rect x="8" y="11" width="1" height="2" fill="#f5ebe6" />
          <rect x="10" y="11" width="1" height="2" fill="#f5ebe6" />
        </svg>
      );
    case 'ABYSSAL':
      // Molten obsidian crown-skull
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
          <rect x="4" y="1" width="2" height="2" fill="#ffbe42" />
          <rect x="7" y="0" width="2" height="3" fill="#ffe188" />
          <rect x="10" y="1" width="2" height="2" fill="#ffbe42" />
          <rect x="4" y="3" width="8" height="1" fill="#ff9e24" />
          <rect x="3" y="4" width="10" height="6" fill="#1a1f29" />
          <rect x="4" y="5" width="8" height="4" fill="#2c3342" />
          <rect x="4" y="6" width="3" height="2" fill="#ff2e55" />
          <rect x="9" y="6" width="3" height="2" fill="#ff2e55" />
          <rect x="5" y="6" width="1" height="1" fill="#ffbe42" />
          <rect x="10" y="6" width="1" height="1" fill="#ffbe42" />
          <rect x="5" y="10" width="6" height="3" fill="#ffbe42" />
          <rect x="6" y="11" width="1" height="2" fill="#0d0f14" />
          <rect x="8" y="11" width="1" height="2" fill="#0d0f14" />
          <rect x="10" y="11" width="1" height="2" fill="#0d0f14" />
          <rect x="2" y="5" width="1" height="4" fill="#ffbe42" />
          <rect x="13" y="5" width="1" height="4" fill="#ffbe42" />
        </svg>
      );
  }
}
