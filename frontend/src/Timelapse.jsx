import { useState, useEffect } from 'react';

// Growth photo time-lapse (feature 41): scrub or auto-play through a garden's
// dated journal photos to watch the season unfold. Self-contained overlay;
// `photos` is an array of journal entries (each with photoUrl + date) already
// sorted oldest-first.
export default function Timelapse({ photos, onClose }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setI((cur) => (cur >= photos.length - 1 ? 0 : cur + 1));
    }, 850);
    return () => clearInterval(id);
  }, [playing, photos.length]);

  if (!photos.length) return null;
  const idx = Math.min(i, photos.length - 1);
  const p = photos[idx];
  const fmt = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="tl-overlay" onClick={onClose}>
      <div className="tl-panel glass" onClick={(e) => e.stopPropagation()}>
        <div className="tl-head">
          <span>🎞 Growth time-lapse</span>
          <button onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="tl-stage">
          <img src={p.photoUrl} alt={`${p.type} on ${fmt(p.date)}`} />
          <div className="tl-caption">
            <strong>{fmt(p.date)}</strong>
            <span>{p.type}{p.plant ? ` · ${p.plant.name}` : ''}</span>
          </div>
        </div>
        <div className="tl-controls">
          <button onClick={() => { setPlaying(false); setI(Math.max(0, idx - 1)); }} aria-label="Previous">‹</button>
          <button className="primary" onClick={() => setPlaying((x) => !x)}>
            {playing ? '❚❚ Pause' : '▶ Play'}
          </button>
          <button onClick={() => { setPlaying(false); setI(Math.min(photos.length - 1, idx + 1)); }} aria-label="Next">›</button>
          <input
            type="range" min="0" max={photos.length - 1} value={idx}
            onChange={(e) => { setPlaying(false); setI(Number(e.target.value)); }}
            aria-label="Scrub through photos"
          />
          <span className="tl-count">{idx + 1} / {photos.length}</span>
        </div>
      </div>
    </div>
  );
}
