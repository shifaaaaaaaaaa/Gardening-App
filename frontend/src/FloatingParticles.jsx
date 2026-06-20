import { useEffect, useRef } from 'react';
import { useTheme } from './ThemeContext';

// The living layer.
//   Dark mode  → FIREFLIES: sparse, warm yellow-green, that BLINK — dark most
//                of the time, then a soft flash with long random gaps, drifting
//                on a slow erratic path. (Realistic, not a constant twinkle.)
//   Light mode → POLLEN: a few pale motes drifting gently downward.
// 2D canvas, no library; capped DPR; paused when hidden; skipped under
// prefers-reduced-motion.

export default function FloatingParticles() {
  const ref = useRef(null);
  const { resolved } = useTheme();

  useEffect(() => {
    const reduce = window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dark = resolved === 'dark';
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const rand = (a, b) => a + Math.random() * (b - a);

    // Sparse fireflies; a few more (but calm) pollen motes in daylight.
    const COUNT = dark ? 16 : 22;
    // Fireflies are warm yellow-green with the odd amber; pollen is pale.
    const COLORS = dark
      ? ['188,255,120', '212,255,150', '255,222,128']
      : ['255,255,248', '234,238,222'];

    let W = 0, H = 0;

    const make = () => ({
      x: Math.random(),
      // fireflies hang lower (near the foliage); pollen starts anywhere
      y: dark ? rand(0.25, 1.0) : Math.random(),
      r: rand(0.9, 1.9),
      ci: Math.random() < 0.78 ? 0 : (Math.random() < 0.6 ? 1 : 2),
      // erratic flight: two slow sine components with their own freqs/phases
      sx: rand(0.006, 0.02), sy: rand(0.004, 0.014),
      fx: rand(0.05, 0.18), fy: rand(0.04, 0.16),
      px: rand(0, Math.PI * 2), py: rand(0, Math.PI * 2),
      drift: rand(-0.004, 0.004),                 // gentle horizontal bias
      fall: dark ? rand(-0.004, 0.004) : rand(0.01, 0.03),
      // blink rhythm (dark only): long period, short soft flash, random offset
      period: rand(3.8, 8.5),
      flash: rand(0.45, 1.1),
      off: rand(0, 10),
      steady: rand(0.5, 0.95),                    // pollen base alpha
      tw: rand(0.3, 0.9),
    });
    let parts = Array.from({ length: COUNT }, make);

    const resize = () => {
      W = canvas.width = Math.floor(window.innerWidth * DPR);
      H = canvas.height = Math.floor(window.innerHeight * DPR);
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
    };
    resize();
    window.addEventListener('resize', resize);

    let raf, paused = false, t0 = null;
    const onVis = () => { paused = document.hidden; if (!paused) raf = requestAnimationFrame(frame); };
    document.addEventListener('visibilitychange', onVis);

    function frame(now) {
      if (paused) return;
      if (t0 === null) t0 = now;
      const t = (now - t0) / 1000;

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';

      for (const p of parts) {
        // erratic wandering position (normalized), wrapping at the edges
        const x = p.x + Math.sin(t * p.fx + p.px) * p.sx + t * p.drift;
        const y = p.y + Math.cos(t * p.fy + p.py) * p.sy + t * p.fall;
        const nx = ((x % 1) + 1) % 1;
        const ny = ((y % 1) + 1) % 1;
        const cx = nx * W, cy = ny * H;
        const r = p.r * DPR;

        let alpha;
        if (dark) {
          // intermittent blink: smooth flash for `flash` seconds each `period`,
          // dark the rest of the time → reads as a real firefly, not a twinkle.
          const lt = (t + p.off) % p.period;
          alpha = lt < p.flash ? Math.sin(Math.PI * (lt / p.flash)) : 0;
          alpha *= 0.95;
          if (alpha <= 0.01) continue; // truly off — draw nothing
        } else {
          alpha = p.steady * (0.55 + 0.45 * Math.sin(t * p.tw + p.px)) * 0.5;
        }

        const col = COLORS[p.ci] || COLORS[0];
        const glow = r * (dark ? 8 : 4.5);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, glow);
        g.addColorStop(0, `rgba(${col},${alpha * (dark ? 0.85 : 0.5)})`);
        g.addColorStop(0.5, `rgba(${col},${alpha * (dark ? 0.28 : 0.18)})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, glow, 0, 6.2832); ctx.fill();

        // tiny bright core
        ctx.fillStyle = `rgba(${col},${alpha})`;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [resolved]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: 1, pointerEvents: 'none' }}
    />
  );
}
