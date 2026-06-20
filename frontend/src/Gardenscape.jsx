// A naturalistic garden border along the bottom of the screen, built from
// overlapping organic LEAF shapes (not geometric domes) in layered depth with
// tonal gradients so light reads from above — a botanical-illustration look
// rather than a flat silhouette. Pure SVG, pointer-events:none, fits with
// preserveAspectRatio="meet" (no clipping). z-index -1.

const H = 360; // viewBox height; ground baseline at H

// Deterministic pseudo-random in [0,1) so the scene is stable across renders.
function rnd(n) {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
}

// A single leaf as a pointed bezier blade from a base point at `ang`.
function leaf(bx, by, ang, len, wid) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
  const tx = bx + c * len, ty = by + s * len;
  const a1x = bx + c * len * 0.3 + px * wid, a1y = by + s * len * 0.3 + py * wid;
  const a2x = bx + c * len * 0.72 + px * wid * 0.55, a2y = by + s * len * 0.72 + py * wid * 0.55;
  const b2x = bx + c * len * 0.72 - px * wid * 0.55, b2y = by + s * len * 0.72 - py * wid * 0.55;
  const b1x = bx + c * len * 0.3 - px * wid, b1y = by + s * len * 0.3 - py * wid;
  return `M${bx.toFixed(1)} ${by.toFixed(1)} C${a1x.toFixed(1)} ${a1y.toFixed(1)} ${a2x.toFixed(1)} ${a2y.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)} C${b2x.toFixed(1)} ${b2y.toFixed(1)} ${b1x.toFixed(1)} ${b1y.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)} Z`;
}

// A leafy clump: leaves fanning upward from a base, varied length/angle.
function clump(cx, baseY, R, n, seed) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5;
    const ang = -Math.PI * 0.92 + t * Math.PI * 0.84 + (rnd(i + seed) - 0.5) * 0.5;
    const len = R * (0.5 + 0.5 * rnd(i * 3 + seed * 2));
    const bx = cx + (rnd(i * 7 + seed) - 0.5) * R * 0.55;
    out.push(leaf(bx, baseY, ang, len, len * 0.26));
  }
  return out;
}

// A naturalistic fern frond: arched rachis with tapering leaflets.
function frond(x, h, dir) {
  const tipX = x + dir * h * 0.34, tipY = H - h;
  const leaflets = [];
  const n = 9;
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1);
    const sx = x + (tipX - x) * t, sy = H - h * t;
    const ll = (1 - t) * h * 0.3 + 6;
    leaflets.push(leaf(sx, sy, Math.atan2(-0.4, dir) , ll, ll * 0.3));
    leaflets.push(leaf(sx, sy, Math.atan2(-0.4, -dir), ll, ll * 0.3));
  }
  return leaflets;
}

function bloom(x, y, r, kind) {
  if (kind === 'spike') {
    // lavender/foxglove-style flower spike: stacked small blobs
    const dots = [];
    for (let i = 0; i < 7; i++) {
      const yy = y + i * r * 0.7;
      const rr = r * (0.5 + i * 0.07);
      dots.push(<ellipse key={i} cx={x + (i % 2 ? r * 0.3 : -r * 0.3)} cy={yy} rx={rr} ry={rr * 1.2} />);
    }
    return <g className="gs-bloom-spike">{dots}</g>;
  }
  // daisy: slim petals around a core
  const petals = [];
  const pc = 9;
  for (let i = 0; i < pc; i++) {
    const a = (i / pc) * Math.PI * 2;
    petals.push(
      <ellipse key={i} cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r} rx={r * 0.7} ry={r * 0.26}
        transform={`rotate(${(a * 180) / Math.PI} ${x + Math.cos(a) * r} ${y + Math.sin(a) * r})`} />
    );
  }
  return (
    <g className="gs-bloom-daisy">
      <g className="gs-petal">{petals}</g>
      <circle cx={x} cy={y} r={r * 0.42} className="gs-core" />
    </g>
  );
}

export default function Gardenscape() {
  // Three depth rows of leafy clumps across the width.
  const far = [], mid = [], near = [];
  for (let i = 0; i < 11; i++) far.push(...clump((i / 10) * 1480 - 20, H - 150, 120, 14, i + 1));
  for (let i = 0; i < 9; i++) mid.push(...clump((i / 8) * 1500 - 30, H - 70, 150, 16, i + 40));
  for (let i = 0; i < 8; i++) near.push(...clump((i / 7) * 1520 - 40, H - 6, 185, 18, i + 90));

  // Fine grass blades threaded through the front.
  const grass = [];
  for (let i = 0; i < 90; i++) {
    const x = (i / 90) * 1480 - 20 + (rnd(i) - 0.5) * 12;
    const h = 36 + rnd(i * 5) * 70;
    const lean = (rnd(i * 9) - 0.5) * 26;
    grass.push(`M${x} ${H} Q${x + lean * 0.5} ${H - h * 0.55} ${x + lean} ${H - h} Q${x + lean * 0.5 + 3} ${H - h * 0.55} ${x + 4} ${H} Z`);
  }

  const ferns = [{ x: 150, h: 160, d: -1 }, { x: 620, h: 175, d: 1 }, { x: 1080, h: 150, d: -1 }];
  const flowers = [
    { x: 300, y: H - 200, r: 12, kind: 'daisy' },
    { x: 520, y: H - 150, r: 9, kind: 'spike' },
    { x: 900, y: H - 215, r: 13, kind: 'daisy' },
    { x: 1180, y: H - 165, r: 9, kind: 'spike' },
  ];

  return (
    <svg className="gardenscape" viewBox={`0 0 1440 ${H}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <linearGradient id="gsFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5c7a4e" /><stop offset="1" stopColor="#3a5234" />
        </linearGradient>
        <linearGradient id="gsMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6f9a45" /><stop offset="1" stopColor="#3f6328" />
        </linearGradient>
        <linearGradient id="gsNear" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#83ab4a" /><stop offset="1" stopColor="#365a20" />
        </linearGradient>
      </defs>

      {/* soft mist behind the foliage */}
      <rect className="gs-mist" x="0" y={H - 250} width="1440" height="250" />

      <g fill="url(#gsFar)" opacity="0.6">{far.map((d, i) => <path key={i} d={d} />)}</g>
      <g fill="url(#gsMid)" opacity="0.85">{mid.map((d, i) => <path key={i} d={d} />)}</g>
      <g className="gs-fern">{ferns.flatMap((f, fi) => frond(f.x, f.h, f.d).map((d, i) => <path key={`${fi}-${i}`} d={d} />))}</g>
      <g fill="url(#gsNear)">{near.map((d, i) => <path key={i} d={d} />)}</g>
      {flowers.map((f, i) => (
        <g key={i} className={f.kind === 'daisy' && i % 4 === 0 ? 'gs-flower gs-bright' : 'gs-flower'}>
          <path d={`M${f.x} ${H} C${f.x - 6} ${(f.y + H) / 2} ${f.x + 6} ${(f.y + H) / 2} ${f.x} ${f.y + f.r}`}
            fill="none" stroke="#3f6328" strokeWidth="3" strokeLinecap="round" />
          {bloom(f.x, f.y, f.r, f.kind)}
        </g>
      ))}
      <g className="gs-grass" fill="url(#gsNear)">{grass.map((d, i) => <path key={i} d={d} />)}</g>
    </svg>
  );
}
