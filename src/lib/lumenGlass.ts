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
}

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

/** Wires the refraction map to the dock's size. Returns a cleanup function. */
export function attachLumenRefraction(dock: HTMLElement, nodes: LumenFilterNodes, opts: LumenOptions = {}): () => void {
  if (!supportsBackdropSvgFilter()) return () => {};

  activeUsers++;
  const build = () => buildMap(dock, nodes, opts);
  build();
  const ro = new ResizeObserver(build);
  ro.observe(dock);
  document.fonts?.ready.then(build);

  return () => {
    ro.disconnect();
    if (--activeUsers <= 0) document.documentElement.classList.remove('refract');
  };
}
