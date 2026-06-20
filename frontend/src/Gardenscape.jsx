// A layered garden silhouette pinned along the bottom of the screen, behind the
// content — distant foliage, a grass row, and a few tall flowers — so the whole
// app feels like it's growing out of a living border. Pure SVG, themeable,
// pointer-events:none. Sits at z-index -1 (above the aurora/ambient, below the
// page content).

// One stylized flower: stem + bloom + petals, drawn at (x) rising to height h.
function Flower({ x, h, r = 9, bright }) {
  const topY = 220 - h;
  const petals = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return <ellipse key={i} cx={x + Math.cos(a) * r} cy={topY + Math.sin(a) * r} rx={r * 0.62} ry={r * 0.32}
      transform={`rotate(${(a * 180) / Math.PI} ${x + Math.cos(a) * r} ${topY + Math.sin(a) * r})`} />;
  });
  return (
    <g className={bright ? 'gs-flower gs-bright' : 'gs-flower'}>
      <path d={`M${x} 220 C${x - 4} ${220 - h * 0.55} ${x + 4} ${220 - h * 0.6} ${x} ${topY + r}`}
        fill="none" strokeWidth="3" strokeLinecap="round" />
      <g className="gs-petals">{petals}</g>
      <circle cx={x} cy={topY} r={r * 0.55} className="gs-core" />
    </g>
  );
}

export default function Gardenscape() {
  // Deterministic grass blades across the width (no randomness needed).
  const blades = [];
  for (let i = 0; i < 90; i++) {
    const x = (i / 90) * 1460 - 10 + ((i * 53) % 11);
    const h = 24 + ((i * 41) % 46);
    const lean = ((i * 29) % 18) - 9;
    blades.push(
      `M${x} 220 Q${x + lean * 0.5} ${220 - h * 0.55} ${x + lean} ${220 - h} Q${x + lean * 0.5 + 3} ${220 - h * 0.55} ${x + 6} 220 Z`
    );
  }

  return (
    <svg className="gardenscape" viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {/* distant foliage hills */}
      <path className="gs-far"
        d="M0 220 L0 158 Q180 120 360 146 T720 134 T1080 148 T1440 128 L1440 220 Z" />
      {/* nearer bushy mound */}
      <path className="gs-mid"
        d="M0 220 L0 184 Q220 150 430 176 Q650 200 880 172 Q1120 144 1440 178 L1440 220 Z" />
      {/* a few tall flowers rising from the border */}
      <Flower x={150} h={120} r={10} bright />
      <Flower x={520} h={96} r={8} />
      <Flower x={930} h={132} r={11} bright />
      <Flower x={1270} h={104} r={9} />
      {/* the grass row in front */}
      <g className="gs-grass">{blades.map((d, i) => <path key={i} d={d} />)}</g>
    </svg>
  );
}
