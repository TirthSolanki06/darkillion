'use client';

interface DepthRulerProps {
  depth: number;
}

function formatDepth(m: number): string {
  if (m >= 1000 && m % 1000 === 0) return `${m / 1000}km`;
  if (m >= 1000) return `${(m / 1000).toFixed(1)}km`;
  return `${Math.round(m)}m`;
}

export function DepthRuler({ depth }: DepthRulerProps) {
  // Show a clean 600m-to-1200m window centered near the player's current depth
  const span = depth < 600 ? 600 : depth < 2000 ? 800 : 1200;
  const step = depth < 600 ? 150 : depth < 2000 ? 200 : 300;

  const minDepth = Math.max(0, Math.floor((depth - span * 0.45) / step) * step);
  const maxDepth = Math.max(span, minDepth + span);

  const ticks: number[] = [];
  for (let d = minDepth; d <= maxDepth; d += step) {
    ticks.push(d);
  }

  const pct = (val: number) => {
    const ratio = (val - minDepth) / Math.max(1, maxDepth - minDepth);
    return Math.max(4, Math.min(96, ratio * 100));
  };

  return (
    <aside className="depth-ruler" aria-label={`Current depth ${depth} metres`}>
      <div className="depth-ruler-rail" />
      {ticks.map((t) => (
        <div key={t} className="depth-tick" style={{ top: `${pct(t)}%` }}>
          <span className="depth-tick-label">{formatDepth(t)}</span>
          <span className="depth-tick-mark" />
        </div>
      ))}
      <div className="depth-marker" style={{ top: `${pct(depth)}%` }}>
        <span className="depth-marker-pill">{formatDepth(depth)}</span>
        <span className="depth-marker-arrow" />
      </div>
    </aside>
  );
}
