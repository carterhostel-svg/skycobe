/**
 * glassButtons — liquid vapor glass for buttons.
 *
 * Port of the "Liquid vapor glass" shader: the rim bends the backdrop inward and
 * splits red from blue, a slow warp drifts the image so the surface never sits
 * still, and four looping ripples leave soft caustics.
 *
 * The original draws one full-screen canvas behind the page. Buttons sit on top of
 * opaque UI, so here every button is its own little pane over a tinted backdrop
 * texture, and ALL panes are drawn by ONE shared offscreen WebGL context and copied
 * into each button's 2D canvas. One context means we never run into the browser's
 * limit on WebGL contexts, however many buttons are on screen.
 */

export type GlassVariant = 'primary' | 'lime' | 'soft' | 'white' | 'danger';

export interface GlassSurface {
  canvas: HTMLCanvasElement;
  getElement: () => HTMLElement | null;
  getVariant: () => GlassVariant;
  /** 0..1, how hard the button is being pressed */
  getPress: () => number;
  isVisible: () => boolean;
  /** called when the GL pane becomes (or stops being) the thing you see */
  onStatus: (on: boolean) => void;
}

// ───────────────────────── backdrop palettes ─────────────────────────
type Blob = [x: number, y: number, r: number, color: string];
interface Palette { a: string; b: string; blobs: Blob[]; bokeh: string }

const PALETTES: Record<string, Palette> = {
  'primary-light': {
    a: '#007a54', b: '#00a572', bokeh: 'rgba(255,255,255,0.22)',
    blobs: [[0.18, 0.3, 0.55, '#3ee0a8'], [0.8, 0.75, 0.6, '#005a3d'], [0.55, 0.15, 0.35, '#8dffd8'], [0.95, 0.2, 0.4, '#00c68a']],
  },
  'primary-dark': {
    a: '#12b57f', b: '#2fd39b', bokeh: 'rgba(255,255,255,0.28)',
    blobs: [[0.2, 0.3, 0.55, '#7dffd0'], [0.8, 0.8, 0.6, '#0a8a62'], [0.6, 0.15, 0.35, '#c6ffe9'], [0.95, 0.25, 0.4, '#19c98f']],
  },
  'lime-light': {
    a: '#c3f500', b: '#d9ff3d', bokeh: 'rgba(255,255,255,0.4)',
    blobs: [[0.2, 0.3, 0.55, '#f4ff9a'], [0.8, 0.8, 0.6, '#9ecb00'], [0.6, 0.15, 0.35, '#ffffc2'], [0.95, 0.25, 0.4, '#b2e600']],
  },
  'soft-light': {
    a: '#e3e8e8', b: '#f3f6f6', bokeh: 'rgba(255,255,255,0.7)',
    blobs: [[0.2, 0.3, 0.5, '#ffffff'], [0.8, 0.8, 0.55, '#cfd8d8'], [0.6, 0.2, 0.3, '#d6f5e8'], [0.95, 0.3, 0.4, '#e9efef']],
  },
  'soft-dark': {
    a: '#232b2a', b: '#2d3736', bokeh: 'rgba(255,255,255,0.1)',
    blobs: [[0.2, 0.3, 0.5, '#3a4645'], [0.8, 0.8, 0.55, '#171d1c'], [0.6, 0.2, 0.3, '#1f3d34'], [0.95, 0.3, 0.4, '#2a3433']],
  },
  'white-light': {
    a: '#ffffff', b: '#f5f8f8', bokeh: 'rgba(210,222,222,0.5)',
    blobs: [[0.2, 0.3, 0.5, '#ffffff'], [0.8, 0.8, 0.55, '#e3eaea'], [0.6, 0.2, 0.3, '#e4f7ee'], [0.95, 0.3, 0.4, '#f0f4f4']],
  },
  'white-dark': {
    a: '#2c3635', b: '#374342', bokeh: 'rgba(255,255,255,0.12)',
    blobs: [[0.2, 0.3, 0.5, '#46544f'], [0.8, 0.8, 0.55, '#1c2322'], [0.6, 0.2, 0.3, '#25473c'], [0.95, 0.3, 0.4, '#334140']],
  },
  'danger-light': {
    a: '#f8cfcb', b: '#fde6e3', bokeh: 'rgba(255,255,255,0.6)',
    blobs: [[0.2, 0.3, 0.5, '#ffffff'], [0.8, 0.8, 0.55, '#f1a8a1'], [0.6, 0.2, 0.3, '#ffe0dc'], [0.95, 0.3, 0.4, '#f6bcb6']],
  },
  'danger-dark': {
    a: '#3a1f1d', b: '#4a2724', bokeh: 'rgba(255,255,255,0.1)',
    blobs: [[0.2, 0.3, 0.5, '#5e302c'], [0.8, 0.8, 0.55, '#2a1514'], [0.6, 0.2, 0.3, '#6b2f2a'], [0.95, 0.3, 0.4, '#47231f']],
  },
};

function makeBackdrop(key: string): HTMLCanvasElement {
  const p = PALETTES[key] ?? PALETTES['soft-light'];
  const W = 256, H = 128;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const lin = g.createLinearGradient(0, 0, W, H);
  lin.addColorStop(0, p.a); lin.addColorStop(1, p.b);
  g.fillStyle = lin; g.fillRect(0, 0, W, H);
  for (const [x, y, r, col] of p.blobs) {
    const rad = r * W * 0.5;
    const rg = g.createRadialGradient(x * W, y * H, 0, x * W, y * H, rad);
    rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.85; g.fillStyle = rg; g.fillRect(0, 0, W, H);
  }
  g.globalAlpha = 1;
  // a few soft bokeh discs give the refraction something to bend
  const bokeh: Array<[number, number, number]> = [[0.12, 0.7, 14], [0.38, 0.25, 9], [0.62, 0.78, 12], [0.84, 0.32, 16], [0.5, 0.5, 7]];
  for (const [x, y, r] of bokeh) {
    const rg = g.createRadialGradient(x * W, y * H, 0, x * W, y * H, r);
    rg.addColorStop(0, p.bokeh); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
  }
  return c;
}

// ───────────────────────── shader ─────────────────────────
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 u_res;            // region in device px
uniform vec2 u_size;           // button in css px
uniform float u_t, u_dpr, u_rad, u_press, u_margin;
uniform sampler2D u_img;
const float TAU = 6.2831853;

// Backdrop: the tinted texture, stretched over the button plus a margin, so the rim has something to bend.
vec3 bg(vec2 p) {
  vec2 span = u_size + 2. * u_margin;
  return texture2D(u_img, clamp((p + u_margin) / span, 0., 1.)).rgb;
}

// Four travelling ripples. Every speed is a whole multiple of the loop phase and 3, 5, 7 and 4 share no factor,
// so the full pattern only repeats once per loop.
vec2 water(vec2 p, out float caus) {
  vec2 d = vec2(0.); float tr = 0.;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float a = .55 + fi * 1.9;
    vec2 dir = vec2(cos(a), sin(a));
    float k = TAU / 72. * (1. + fi * .45);
    float s = (3. + 2. * fi - 5. * step(2.5, fi)) * (mod(fi, 2.) < .5 ? 1. : -1.);
    float w = 1. / (1. + fi * .7);
    float ph = dot(dir, p) * k + s * u_t + fi * 1.3;
    d += w * cos(ph) * dir;
    tr += -w * sin(ph) * k;
  }
  caus = clamp(1. / max(abs(1. + tr * 3.), .3) - 1., 0., 1.5);
  return d * 1.6;
}

float sdb(vec2 p, float rad) {
  vec2 h = u_size * .5;
  vec2 q = abs(p - h) - h + rad;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - rad;
}
// Same box distance with the inner diagonal crease smoothed out, so the edge normal has no seams.
float sdbs(vec2 p, float rad) {
  vec2 h = u_size * .5;
  vec2 q = abs(p - h) - h + rad;
  float mx = max(q.x, q.y), mn = min(q.x, q.y);
  float m = mx + log(1. + exp(.09 * (mn - mx))) / .09;
  return length(max(q, 0.)) + min(m, 0.) - rad;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_dpr;
  float d = sdb(p, u_rad);
  float cov = 1. - smoothstep(-1., 1., d);
  if (cov <= 0.) { gl_FragColor = vec4(0.); return; }

  vec2 n = normalize(vec2(sdbs(p + vec2(1., 0.), u_rad) - sdbs(p - vec2(1., 0.), u_rad),
                          sdbs(p + vec2(0., 1.), u_rad) - sdbs(p - vec2(0., 1.), u_rad)) + 1e-5);
  float dist = max(-d, 0.);
  float B = min(64., min(u_size.x, u_size.y) * .5);
  // Each axis bends from its own nearest edge, so the bend is continuous across the corners.
  vec2 q2 = p - u_size * .5;
  vec2 inset = u_size * .5 - abs(q2);
  vec2 tt = clamp(inset / B, 0., 1.);
  vec2 prof2 = pow(1. - sqrt(tt * (2. - tt)), vec2(.7));
  // Small buttons get a gentler bend, otherwise a 44px circle turns into a soap bubble.
  float sizeK = smoothstep(30., 76., min(u_size.x, u_size.y));
  vec2 disp = -sign(q2) * prof2 * (1. - tt) * B * 1.7 * mix(.5, 1., sizeK) * (1. + .45 * u_press);
  float prof = max(prof2.x, prof2.y);

  float caus;
  vec2 wv = water(p, caus);
  vec2 vap = 3.5 * vec2(sin(p.y * .03 + 3. * u_t), cos(p.x * .022 - 3. * u_t));
  vec2 off = disp + wv + vap;
  float f = .26 * prof * mix(.35, 1., sizeK);
  vec3 g = vec3(bg(p + off * (1. + f)).r, bg(p + off).g, bg(p + off * (1. - f)).b);

  g += vec3(caus) * .05;                                              // soft bright caustics
  g += vec3(1.) * .12 * (1. - smoothstep(0., .6, p.y / u_size.y));    // light from above
  g *= 1. - smoothstep(.45, 1., p.y / u_size.y) * .06;
  float facing = abs(n.y);
  g *= 1. - .16 * (1. - smoothstep(.5, 1.5, dist)) * (1. - facing);   // glass thickness at the rim
  g *= 1. - .07 * u_press;
  gl_FragColor = vec4(clamp(g, 0., 1.) * cov, cov);                   // premultiplied
}`;

// ───────────────────────── pipeline ─────────────────────────
const FLOW_SPEED = 0.0005;          // rad per ms: one loop every 12.6 s (the original's speed)
const FRAME_MS = 1000 / 30;         // 30 fps is plenty for slow water and saves battery
const ATLAS_W = 2048, ATLAS_H = 512;
const MARGIN = 24;
const MAX_RETRIES = 12;             // WebGL setup / context-restore attempts before giving up
const RETRY_MS = 250;               // grows with every attempt
const MAX_MISSES = 30;              // frames to keep retrying a button that has no size yet

interface Entry { id: number; s: GlassSurface; press: number; dirty: boolean; radius: number; radiusAt: number; on: boolean; misses: number }

class GlassPipeline {
  private entries = new Map<number, Entry>();
  private nextId = 1;
  private gl: WebGLRenderingContext | null = null;
  private glCanvas: HTMLCanvasElement | null = null;
  private prog: WebGLProgram | null = null;
  private tex = new Map<string, WebGLTexture>();
  private U: Record<string, WebGLUniformLocation | null> = {};
  private failed = false;
  private raf = 0;
  private lastFrame = 0;
  private phase = 0;
  private lastT = 0;
  private reduce: MediaQueryList | null = null;
  private retries = 0;
  private retryTimer = 0;
  private observersAttached = false;

  private init(): boolean {
    if (this.gl) return true;
    if (this.failed || typeof document === 'undefined') return false;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = ATLAS_W; canvas.height = ATLAS_H;
      const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
      if (!gl) throw new Error('no webgl');
      const mk = (type: number, src: string) => {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
        return sh;
      };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, mk(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const n of ['u_res', 'u_size', 'u_t', 'u_dpr', 'u_rad', 'u_press', 'u_margin', 'u_img']) this.U[n] = gl.getUniformLocation(prog, n);
      gl.uniform1i(this.U.u_img, 0);
      gl.uniform1f(this.U.u_margin, MARGIN);
      gl.enable(gl.SCISSOR_TEST);
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.teardownGl();
        for (const en of this.entries.values()) this.setStatus(en, false);
        this.retries = 0;
        this.scheduleRetry();
      });
      this.gl = gl; this.glCanvas = canvas; this.prog = prog;
      this.attachObservers();
      return true;
    } catch (err) {
      // Not fatal: the GPU can be busy while the page loads. scheduleRetry() tries again.
      console.warn('[glass] WebGL not ready, will retry', err);
      return false;
    }
  }

  /** Listeners that must exist once, however many times the GL context is rebuilt. */
  private attachObservers() {
    if (this.observersAttached) return;
    this.observersAttached = true;
    this.reduce = matchMedia('(prefers-reduced-motion: reduce)');
    this.reduce.addEventListener?.('change', () => this.markAllDirty());
    // Theme switches change which backdrop each button uses.
    new MutationObserver(() => this.markAllDirty()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    // Layout settles after fonts, images and the full load: repaint every button then.
    window.addEventListener('load', () => this.markAllDirty());
    window.addEventListener('pageshow', () => this.markAllDirty());
    document.fonts?.ready.then(() => this.markAllDirty());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      if (!this.gl && !this.failed) { this.retries = 0; this.scheduleRetry(); }
      this.markAllDirty();
    });
  }

  /** (Re)create the GL context after a failure or a lost context, with a growing delay. */
  private scheduleRetry() {
    if (this.retryTimer || this.gl) return;
    if (this.retries >= MAX_RETRIES) {
      this.failed = true;
      for (const en of this.entries.values()) this.setStatus(en, false);
      return;
    }
    this.retries++;
    this.retryTimer = window.setTimeout(() => {
      this.retryTimer = 0;
      if (this.init()) { this.retries = 0; this.markAllDirty(); }
      else this.scheduleRetry();
    }, RETRY_MS * this.retries);
  }

  private teardownGl() {
    this.gl = null; this.glCanvas = null; this.prog = null; this.tex.clear();
    cancelAnimationFrame(this.raf); this.raf = 0;
  }

  private texture(key: string): WebGLTexture | null {
    const gl = this.gl!;
    let t = this.tex.get(key);
    if (t) return t;
    const created = gl.createTexture();
    if (!created) return null;
    gl.bindTexture(gl.TEXTURE_2D, created);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) {
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, makeBackdrop(key));
    this.tex.set(key, created);
    return created;
  }

  private setStatus(e: Entry, on: boolean) {
    if (e.on === on) return;
    e.on = on; e.s.onStatus(on);
  }

  register(s: GlassSurface): number {
    const id = this.nextId++;
    this.entries.set(id, { id, s, press: 0, dirty: true, radius: 0, radiusAt: -1, on: false, misses: 0 });
    if (this.init()) this.kick();
    else if (this.failed) s.onStatus(false);
    else this.scheduleRetry();
    return id;
  }

  unregister(id: number) { this.entries.delete(id); }

  /** size / variant / theme changed: redraw (and re-read the corner radius) */
  invalidate(id: number) {
    const e = this.entries.get(id);
    if (!e) return;
    e.dirty = true; e.radiusAt = -1;
    this.kick();
  }

  private markAllDirty() {
    for (const e of this.entries.values()) e.dirty = true;
    this.kick();
  }

  private animating(): boolean { return !(this.reduce?.matches ?? false); }

  private kick() {
    if (this.raf || !this.gl) return;
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (!this.gl || this.entries.size === 0) return;
    const animating = this.animating() && !document.hidden;
    if (animating) {
      if (now - this.lastFrame < FRAME_MS - 1) { this.raf = requestAnimationFrame(this.frame); return; }
      const dt = this.lastT ? Math.min(now - this.lastT, 50) : 16;
      this.phase = (this.phase + dt * FLOW_SPEED) % (Math.PI * 2);
      this.lastT = now; this.lastFrame = now;
    } else {
      this.lastT = 0;
    }
    let anyDirty = false;
    let rendered = false;
    for (const e of this.entries.values()) {
      const target = e.s.getPress();
      const prevPress = e.press;
      e.press += (target - e.press) * 0.35;
      if (Math.abs(target - e.press) < 0.01) e.press = target;
      const pressMoving = e.press !== prevPress;
      if (!animating && !e.dirty && !pressMoving) continue;
      if (!e.s.isVisible() && !e.dirty) continue;
      const ok = this.render(e);
      rendered = true;
      if (ok) { e.dirty = false; e.misses = 0; }
      else if (++e.misses > MAX_MISSES) { e.dirty = false; e.misses = 0; } // ResizeObserver will wake it up
      anyDirty = anyDirty || pressMoving;
    }
    // Nothing on screen? Stop; a button scrolling into view calls invalidate(), which restarts us.
    if ((animating && rendered) || anyDirty) this.raf = requestAnimationFrame(this.frame);
  };

  private render(e: Entry): boolean {
    const gl = this.gl, glc = this.glCanvas;
    if (!gl || !glc || gl.isContextLost()) return false;
    const el = e.s.getElement();
    if (!el) return false;
    const cw = el.offsetWidth, ch = el.offsetHeight;
    if (cw < 2 || ch < 2) return false;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const dw = Math.max(1, Math.round(cw * dpr)), dh = Math.max(1, Math.round(ch * dpr));
    const canvas = e.s.canvas;
    if (canvas.width !== dw || canvas.height !== dh) { canvas.width = dw; canvas.height = dh; }

    // Very large buttons render at reduced resolution and are stretched on copy.
    const fit = Math.min(1, ATLAS_W / dw, ATLAS_H / dh);
    const rw = Math.max(1, Math.floor(dw * fit)), rh = Math.max(1, Math.floor(dh * fit));

    if (e.radiusAt !== dw) {
      e.radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      e.radiusAt = dw;
    }
    const rad = Math.min(e.radius, cw / 2, ch / 2);

    const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const variant = e.s.getVariant();
    const key = `${variant === 'lime' ? 'lime' : variant}-${variant === 'lime' ? 'light' : theme}`;
    const tex = this.texture(key);
    if (!tex) return false;

    gl.viewport(0, 0, rw, rh);
    gl.scissor(0, 0, rw, rh);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform2f(this.U.u_res, rw, rh);
    gl.uniform2f(this.U.u_size, cw, ch);
    gl.uniform1f(this.U.u_dpr, rw / cw);
    gl.uniform1f(this.U.u_rad, rad);
    gl.uniform1f(this.U.u_t, this.animating() ? this.phase : 0.8);
    gl.uniform1f(this.U.u_press, e.press);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.clearRect(0, 0, dw, dh);
    // GL's origin is bottom-left, so the region we drew sits at the bottom of the atlas.
    ctx.drawImage(glc, 0, ATLAS_H - rh, rw, rh, 0, 0, dw, dh);
    this.setStatus(e, true);
    return true;
  }
}

export const glassPipeline = new GlassPipeline();
