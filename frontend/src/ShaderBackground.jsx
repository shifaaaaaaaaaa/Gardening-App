import { useEffect, useRef } from 'react';
import { useTheme } from './ThemeContext';

// A live WebGL "aurora" that drifts behind the whole app — the cinematic,
// other-worldly layer of the design system (Phase 10). It's a single
// full-screen quad running a fragment shader (flowing fractal noise tinted
// to the moonlit-garden palette), so it's tiny and GPU-cheap — no three.js.
//
// Guardrails: it renders at a capped DPR, pauses when the tab is hidden, and
// is skipped entirely for users who ask for reduced motion (a soft CSS
// gradient in index.css remains as the backdrop in that case).

const FRAG = `
precision highp float;
uniform vec2  u_res;
uniform float u_time;
uniform vec3  u_c1;   // deep base
uniform vec3  u_c2;   // moss glow
uniform vec3  u_c3;   // dew / aqua
uniform float u_intensity;

// hash + value noise + fbm
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  float a = hash(i), b = hash(i+vec2(1.,0.)), c = hash(i+vec2(0.,1.)), d = hash(i+vec2(1.,1.));
  vec2 u = f*f*(3.-2.*f);
  return mix(a,b,u.x) + (c-a)*u.y*(1.-u.x) + (d-b)*u.x*u.y;
}
float fbm(vec2 p){
  float v = 0.0, amp = 0.5;
  for(int i=0;i<5;i++){ v += amp*noise(p); p *= 2.02; amp *= 0.5; }
  return v;
}

void main(){
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  vec2 p = uv;
  p.x *= u_res.x / u_res.y;          // aspect-correct
  float t = u_time * 0.03;

  // Two layers of domain warping → deep, flowing nebula ribbons
  vec2 q = vec2(fbm(p*1.4 + vec2(0.0, t)), fbm(p*1.4 + vec2(3.2, -t*0.8)));
  vec2 r = vec2(
    fbm(p*2.0 + q*2.0 + vec2(1.7, 9.2) + t*0.5),
    fbm(p*2.0 + q*2.0 + vec2(8.3, 2.8) - t*0.5)
  );
  float n = fbm(p*2.6 + r*2.2);

  float sky = smoothstep(1.3, -0.25, uv.y);   // glow gathers upward

  vec3 col = u_c1;
  col = mix(col, u_c2, smoothstep(0.22, 0.85, n) * sky);
  col = mix(col, u_c3, smoothstep(0.52, 0.95, n) * sky * 0.85);
  // bright cores bloom
  col += u_c3 * pow(smoothstep(0.7, 1.0, n), 2.0) * sky * 0.55;
  // faint horizon light along the top
  col += u_c2 * smoothstep(1.0, 0.35, uv.y) * 0.07;

  // drifting "fireflies"
  float spark = smoothstep(0.986, 1.0, hash(floor(p*70.0 + floor(t*5.0))));
  col += u_c3 * spark * 0.45;

  // cinematic vignette
  float vig = smoothstep(1.15, 0.32, length(uv - 0.5));
  col *= mix(0.5, 1.0, vig);

  col *= u_intensity;
  gl_FragColor = vec4(col, 1.0);
}
`;

const VERT = `
attribute vec2 a_pos;
void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

function hexToRGB(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export default function ShaderBackground() {
  const canvasRef = useRef(null);
  const { resolved } = useTheme();

  useEffect(() => {
    const reduce = window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return; // soft CSS gradient backdrop stands in

    const canvas = canvasRef.current;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl || gl.isContextLost()) return; // graceful fallback to the CSS gradient

    // Compile, checking for failure so a bad/unsupported GLSL path falls back
    // to the CSS gradient instead of throwing.
    const compile = (type, src) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    // Full-screen triangle pair
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uC1 = gl.getUniformLocation(prog, 'u_c1');
    const uC2 = gl.getUniformLocation(prog, 'u_c2');
    const uC3 = gl.getUniformLocation(prog, 'u_c3');
    const uInt = gl.getUniformLocation(prog, 'u_intensity');

    // Palette per theme
    const dark = resolved === 'dark';
    // Warm, Lothlórien-like light: deep loam → forest green → honey-gold.
    gl.uniform3fv(uC1, hexToRGB(dark ? '#0a0f07' : '#e9e1cc'));
    gl.uniform3fv(uC2, hexToRGB(dark ? '#2f7a3e' : '#b7d0a0'));
    gl.uniform3fv(uC3, hexToRGB(dark ? '#d8b25a' : '#e6d6a0'));
    gl.uniform1f(uInt, dark ? 1.16 : 1.12);

    const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * DPR);
      canvas.height = Math.floor(window.innerHeight * DPR);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    let raf, start = null, paused = false;
    const onVis = () => { paused = document.hidden; if (!paused) loop(performance.now()); };
    document.addEventListener('visibilitychange', onVis);

    function loop(now) {
      if (paused) return;
      if (start === null) start = now;
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    return () => {
      // Note: we deliberately do NOT call WEBGL_lose_context here. Under React
      // StrictMode the effect mounts twice on the same canvas, and losing the
      // context would leave the remount with a dead context (createShader →
      // null). Cancelling the frame loop is enough; the context is reclaimed
      // with the canvas when the component truly unmounts.
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [resolved]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed', inset: 0, width: '100vw', height: '100vh',
        zIndex: -3, display: 'block', pointerEvents: 'none',
      }}
    />
  );
}
