/**
 * Real refraction of the page behind a glass element.
 *
 * A WebGL canvas cannot read the DOM, so the bending of the live page is done with an SVG
 * displacement filter used as a CSS backdrop-filter. It uses the same rim profile as the
 * shader (strongest at the edge, easing to nothing inside) and the same red/blue split.
 * Only Chromium (Chrome, Edge, Android WebView) renders url() backdrop filters; elsewhere the
 * element keeps its plain blur/saturate glass, so it still looks like glass, just without the bend.
 */
const SVG_NS = 'http://www.w3.org/2000/svg';
let counter = 0;

export function supportsSvgBackdrop(): boolean {
  if (typeof navigator === 'undefined' || typeof CSS === 'undefined') return false;
  const ua = navigator.userAgent;
  const chromium = /Chrome\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return chromium && CSS.supports('backdrop-filter', 'url(#x)');
}

function defsRoot(): SVGSVGElement {
  let svg = document.getElementById('sk-glass-defs') as unknown as SVGSVGElement | null;
  if (!svg) {
    svg = document.createElementNS(SVG_NS, 'svg') as SVGSVGElement;
    svg.id = 'sk-glass-defs';
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:fixed;width:0;height:0;pointer-events:none;';
    document.body.appendChild(svg);
  }
  return svg;
}

/** Displacement map: 128 = no shift; the rim pulls the backdrop in from further inside. */
function buildMap(w: number, h: number, radius: number, bevel: number): string {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const hx = w / 2, hy = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hx, py = y + 0.5 - hy;
      const qx = Math.abs(px) - hx + radius, qy = Math.abs(py) - hy + radius;
      const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
      const dist = -sd;
      let nx: number, ny: number;                                  // outward normal
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = Math.sign(px) * qx / l; ny = Math.sign(py) * qy / l; }
      else if (qx > qy) { nx = Math.sign(px); ny = 0; }
      else { nx = 0; ny = Math.sign(py); }
      const t = Math.min(Math.max(dist / bevel, 0), 1);
      const mag = dist <= 0 ? 0 : Math.pow(1 - Math.sqrt(t * (2 - t)), 0.7) * (1 - t);
      const i = (y * w + x) * 4;
      d[i] = 128 - nx * mag * 127;
      d[i + 1] = 128 - ny * mag * 127;
      d[i + 2] = 128;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

export interface RefractionOptions {
  /** how far (css px) the rim pulls the page in */
  depth?: number;
  /** width of the bent band at the edge */
  bevel?: number;
  /** extra backdrop filters after the refraction, e.g. "blur(1.5px) saturate(1.6)" */
  after?: string;
}

/** Returns a cleanup function. Safe to call where unsupported (does nothing). */
export function attachRefraction(el: HTMLElement, opts: RefractionOptions = {}): () => void {
  if (!supportsSvgBackdrop()) return () => {};
  const { depth = 22, bevel = 26, after = 'blur(1.5px) saturate(1.6)' } = opts;
  const id = `sk-refract-${++counter}`;
  const filter = document.createElementNS(SVG_NS, 'filter');
  filter.setAttribute('id', id);
  filter.setAttribute('filterUnits', 'userSpaceOnUse');
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  defsRoot().appendChild(filter);

  let raf = 0, lastKey = '';
  const channel = (name: string, scaleMul: number, matrix: string) => `
    <feDisplacementMap in="SourceGraphic" in2="map" scale="${(depth * 2 * scaleMul).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="d${name}"/>
    <feColorMatrix in="d${name}" type="matrix" values="${matrix}" result="c${name}"/>`;

  const update = () => {
    raf = 0;
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (w < 4 || h < 4) return;
    const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
    const key = `${w}x${h}r${radius}`;
    if (key === lastKey) return;
    lastKey = key;
    const map = buildMap(w, h, radius, Math.min(bevel, h / 2));
    filter.setAttribute('x', '0'); filter.setAttribute('y', '0');
    filter.setAttribute('width', String(w)); filter.setAttribute('height', String(h));
    filter.innerHTML = `
      <feImage href="${map}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>
      ${channel('R', 1.0, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0')}
      ${channel('G', 0.93, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0')}
      ${channel('B', 0.86, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0')}
      <feBlend in="cR" in2="cG" mode="screen" result="rg"/>
      <feBlend in="rg" in2="cB" mode="screen"/>`;
    const value = `url(#${id}) ${after}`;
    el.style.setProperty('backdrop-filter', value);
    el.style.setProperty('-webkit-backdrop-filter', value);
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };

  const ro = new ResizeObserver(schedule);
  ro.observe(el);
  schedule();

  return () => {
    ro.disconnect();
    if (raf) cancelAnimationFrame(raf);
    filter.remove();
    el.style.removeProperty('backdrop-filter');
    el.style.removeProperty('-webkit-backdrop-filter');
  };
}
