/**
 * Lumen glass: live edge refraction for a pill-shaped element.
 *
 * The element bends and colour-splits whatever is painted behind it (any content,
 * not a fixed image) using an SVG displacement filter inside `backdrop-filter`.
 * Only Chromium renders SVG filters in backdrop-filter; elsewhere the CSS
 * fallback (frosted blur) stays in place and nothing here runs.
 */

export interface LumenFilterNodes {
  filter: SVGFilterElement;
  map: SVGFEImageElement;
  red: SVGFEDisplacementMapElement;
  green: SVGFEDisplacementMapElement;
  blue: SVGFEDisplacementMapElement;
}

const SHIFT = 24; // max px the edge pulls the backdrop inward
const SPLIT = 0.1; // red / blue separation at the rim
const DOME = 0.18; // gentle magnification across the whole surface (convex lens)

type NavigatorWithBrands = Navigator & { userAgentData?: { brands: { brand: string }[] } };

function supportsBackdropSvgFilter(): boolean {
  const nav = navigator as NavigatorWithBrands;
  if (nav.userAgentData) return nav.userAgentData.brands.some((b) => /Chromium/.test(b.brand));
  return !!(window as unknown as { chrome?: unknown }).chrome && !/Firefox/.test(navigator.userAgent);
}

export interface LumenOptions {
  /** width of the curved rim in px (default: half the element's height, a full pill) */
  bezel?: number;
  /** max px the rim pulls the backdrop inward */
  shift?: number;
  /** magnification across the whole surface (0 = none) */
  dome?: number;
  /** water ripple strength (1 = the Lumen original, 0 = still glass) */
  water?: number;
  /** how many of the six waves to draw (fewer = lighter on the GPU); the most visible ones come first */
  waveCount?: number;
  /** start with the water moving (default true); change later with handle.setActive() */
  active?: boolean;
}

export type LumenHandle = (() => void) & { setActive: (on: boolean) => void };

let activeUsers = 0; // elements currently refracting; the page-level `.refract` class stays while any remain

function buildMap(dock: HTMLElement, nodes: LumenFilterNodes, opts: LumenOptions) {
  const w = Math.round(dock.offsetWidth);
  const h = Math.round(dock.offsetHeight);
  if (!w || !h) return;

  const r = Math.min(parseFloat(getComputedStyle(dock).borderTopLeftRadius) || 0, w / 2, h / 2);
  const B = Math.min(opts.bezel ?? h / 2, h / 2, w / 2); // pills curve across the full half-height; big panels only at the rim
  const shift = opts.shift ?? SHIFT;
  const dome = opts.dome ?? DOME;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const img = ctx.createImageData(w, h);
  const hw = w / 2;
  const hh = h / 2;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - hw;
      const dy = y + 0.5 - hh;
      const qx = Math.abs(dx) - (hw - r);
      const qy = Math.abs(dy) - (hh - r);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const ol = Math.hypot(ox, oy);
      const depth = -(ol + Math.min(Math.max(qx, qy), 0) - r); // distance inside the edge

      let nx = 0;
      let ny = 0; // outward normal
      if (ol > 0) {
        nx = (ox / ol) * Math.sign(dx);
        ny = (oy / ol) * Math.sign(dy);
      } else if (qx > qy) nx = Math.sign(dx);
      else ny = Math.sign(dy);

      const t = Math.min(Math.max(depth / B, 0), 1);
      const mag = depth < 0 ? 0 : Math.pow(1 - Math.sqrt(t * (2 - t)), 0.55) * (1 - Math.pow(t, 1.4));

      const i = (y * w + x) * 4;
      // edge pull + dome: sample slightly toward the centre everywhere (magnifies the middle)
      const vx = Math.max(-1, Math.min(1, -nx * mag - (dx / hw) * dome));
      const vy = Math.max(-1, Math.min(1, -ny * mag - (dy / hh) * dome));
      img.data[i] = Math.round(128 + 127 * vx);
      img.data[i + 1] = Math.round(128 + 127 * vy);
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  for (const el of [nodes.filter, nodes.map]) {
    el.setAttribute('width', String(w));
    el.setAttribute('height', String(h));
  }
  nodes.map.setAttribute('href', canvas.toDataURL('image/png'));
  nodes.red.setAttribute('scale', String(2 * shift * (1 + SPLIT)));
  nodes.green.setAttribute('scale', String(2 * shift));
  nodes.blue.setAttribute('scale', String(2 * shift * (1 - SPLIT)));
  document.documentElement.classList.add('refract');
}

// ── Water: the Lumen ripples, replayed as a moving displacement layer ────────────────────
// Lumen's shader sums four travelling ripples plus a small "vapor" shimmer and shifts the
// backdrop by that amount. Each wave is a pattern that simply slides along its direction, so
// we draw every wave once into a small image and let SVG animate its position. No per-frame
// JavaScript, and the loop is seamless (it slides exactly one wavelength).
const SVG_NS = 'http://www.w3.org/2000/svg';
const TAU = Math.PI * 2;
const FLOW_RAD_PER_SEC = 0.5; // Lumen's default flow speed: one full loop every 12.6 s

interface Wave {
  dir: [number, number]; // direction the wave travels along
  vec: [number, number]; // direction the backdrop is pushed
  amp: number; // px
  k: number; // rad per px
  s: number; // loop multiples: speed is s / k px per rad
  phase: number;
}

function waves(gain: number): Wave[] {
  const out: Wave[] = [];
  for (let i = 0; i < 4; i++) {
    const a = 0.55 + i * 1.9;
    const dir: [number, number] = [Math.cos(a), Math.sin(a)];
    out.push({
      dir,
      vec: dir,
      amp: (1.8 * gain) / (1 + i * 0.7),
      k: (TAU / 110) * (1 + i * 0.45),
      s: (3 + 2 * i - (i >= 3 ? 5 : 0)) * (i % 2 === 0 ? 1 : -1), // 3, -5, 7, -4
      phase: i * 1.3,
    });
  }
  out.push({ dir: [0, 1], vec: [1, 0], amp: 5 * gain, k: 0.021, s: 3, phase: -Math.PI / 2 });
  out.push({ dir: [1, 0], vec: [0, 1], amp: 5 * gain, k: 0.017, s: -3, phase: 0 });
  return out;
}

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  node.setAttribute('data-water', '');
  return node;
}

/** (Re)builds the water layer inside the filter. Returns the animations so they can be started/stopped. */
function buildWater(nodes: LumenFilterNodes, w: number, h: number, gain: number, count: number): SVGAnimationElement[] {
  nodes.filter.querySelectorAll('[data-water]').forEach((n) => n.remove());
  const anims: SVGAnimationElement[] = [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (gain <= 0 || reduced) {
    for (const d of [nodes.red, nodes.green, nodes.blue]) d.setAttribute('in', 'SourceGraphic');
    return anims;
  }

  const all = waves(gain);
  const list = [0, 4, 1, 5, 2, 3].slice(0, Math.max(1, Math.min(6, count))).map((i) => all[i]); // shimmer + main ripples first
  const maxAmp = list.reduce((sum, wv) => sum + wv.amp, 0);
  const firstLens = nodes.red; // water nodes go in front of the lens displacement

  list.forEach((wv, i) => {
    const lambda = TAU / wv.k;
    const sgn = wv.s > 0 ? 1 : -1;
    const dx = -sgn * lambda * wv.dir[0]; // slide exactly one wavelength per loop
    const dy = -sgn * lambda * wv.dir[1];
    const Wi = Math.ceil(w + Math.abs(dx));
    const Hi = Math.ceil(h + Math.abs(dy));
    const xs = dx > 0 ? -dx : 0;
    const ys = dy > 0 ? -dy : 0;
    const r = Math.min(0.5, Math.max(0.25, 300 / Math.max(Wi, Hi)));

    const cw = Math.max(2, Math.ceil(Wi * r));
    const ch = Math.max(2, Math.ceil(Hi * r));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(cw, ch);
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const qx = (x + 0.5) / r;
        const qy = (y + 0.5) / r;
        const v = Math.cos(wv.k * (wv.dir[0] * qx + wv.dir[1] * qy) + wv.phase) * wv.amp;
        const o = (y * cw + x) * 4;
        img.data[o] = Math.round(128 + (127 * v * wv.vec[0]) / maxAmp);
        img.data[o + 1] = Math.round(128 + (127 * v * wv.vec[1]) / maxAmp);
        img.data[o + 2] = 128;
        img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    const image = el('feImage', { x: xs, y: ys, width: Wi, height: Hi, preserveAspectRatio: 'none', result: `wave${i}` });
    image.setAttribute('href', canvas.toDataURL('image/png'));
    const dur = `${(TAU / (Math.abs(wv.s) * FLOW_RAD_PER_SEC)).toFixed(3)}s`;
    for (const [attr, from, delta] of [['x', xs, dx], ['y', ys, dy]] as const) {
      if (delta === 0) continue;
      const a = document.createElementNS(SVG_NS, 'animate');
      a.setAttribute('attributeName', attr);
      a.setAttribute('from', String(from));
      a.setAttribute('to', String(from + delta));
      a.setAttribute('dur', dur);
      a.setAttribute('repeatCount', 'indefinite');
      a.setAttribute('begin', 'indefinite');
      image.appendChild(a);
      anims.push(a as SVGAnimationElement);
    }
    nodes.filter.insertBefore(image, firstLens);
  });

  // sum all waves: result = a + b - 0.5 (every layer is stored as 0.5 + offset)
  let sum = 'wave0';
  for (let i = 1; i < list.length; i++) {
    const next = `sum${i}`;
    nodes.filter.insertBefore(
      el('feComposite', { in: sum, in2: `wave${i}`, operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: -0.5, x: 0, y: 0, width: w, height: h, result: next }),
      firstLens,
    );
    sum = next;
  }
  nodes.filter.insertBefore(
    el('feDisplacementMap', { in: 'SourceGraphic', in2: sum, scale: 2 * maxAmp, xChannelSelector: 'R', yChannelSelector: 'G', x: 0, y: 0, width: w, height: h, result: 'watered' }),
    firstLens,
  );
  for (const d of [nodes.red, nodes.green, nodes.blue]) d.setAttribute('in', 'watered');
  return anims;
}

/** Wires the refraction map (and the water) to the element's size. Returns a cleanup function with setActive(). */
export function attachLumenRefraction(dock: HTMLElement, nodes: LumenFilterNodes, opts: LumenOptions = {}): LumenHandle {
  const noop = Object.assign(() => {}, { setActive: () => {} }) as LumenHandle;
  if (!supportsBackdropSvgFilter()) return noop;

  activeUsers++;
  let active = opts.active ?? true;
  let anims: SVGAnimationElement[] = [];

  const run = () => {
    for (const a of anims) {
      try {
        if (active) a.beginElement();
        else a.endElement();
      } catch {
        /* not rendered yet */
      }
    }
  };

  let builtW = 0;
  let builtH = 0;
  const build = () => {
    const w = Math.round(dock.offsetWidth);
    const h = Math.round(dock.offsetHeight);
    if (!w || !h) return;
    if (w === builtW && h === builtH) return; // size unchanged: nothing to rebuild
    builtW = w;
    builtH = h;
    buildMap(dock, nodes, opts);
    anims = buildWater(nodes, w, h, opts.water ?? 1, opts.waveCount ?? 4);
    run();
  };

  build();
  const ro = new ResizeObserver(build);
  ro.observe(dock);
  document.fonts?.ready.then(build);

  const cleanup = () => {
    ro.disconnect();
    nodes.filter.querySelectorAll('[data-water]').forEach((n) => n.remove());
    for (const d of [nodes.red, nodes.green, nodes.blue]) d.setAttribute('in', 'SourceGraphic');
    if (--activeUsers <= 0) document.documentElement.classList.remove('refract');
  };
  return Object.assign(cleanup, {
    setActive: (on: boolean) => {
      active = on;
      run();
    },
  }) as LumenHandle;
}
