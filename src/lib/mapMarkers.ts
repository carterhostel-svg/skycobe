import { CATEGORY_STYLE, escapeHtml, type MapLandmark } from './mapConfig';

// DOM marker builders for MapLibre (same look as the old Leaflet divIcons)

export function createLandmarkElement(landmark: MapLandmark, isActive: boolean): HTMLElement {
  const style = CATEGORY_STYLE[landmark.category];
  const el = document.createElement('div');
  el.style.cursor = 'pointer';
  el.innerHTML = `
    <div style="display:inline-flex;align-items:center;gap:5px;transform:${isActive ? 'scale(1.12)' : 'scale(1)'};transform-origin:16px 36px;transition:transform .18s ease;">
      <svg width="32" height="38" viewBox="0 0 32 38" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;filter:drop-shadow(0 2px 4px rgba(17,19,21,.24));">
        <path d="M16 1.5C8.54 1.5 2.5 7.54 2.5 15C2.5 23.8 13.3 33.7 15.3 35.4C15.7 35.75 16.3 35.75 16.7 35.4C18.7 33.7 29.5 23.8 29.5 15C29.5 7.54 23.46 1.5 16 1.5Z" fill="#fff" stroke="#cbd5e1" stroke-width="1"/>
        <circle cx="16" cy="15" r="10.2" fill="${style.badgeBg}"/>
        ${style.svgGlyph}
      </svg>
      <span class="skycobe-poi-label" style="font-size:12px;font-weight:600;line-height:1.15;color:${style.labelColor};white-space:nowrap;letter-spacing:-.01em;">${escapeHtml(landmark.name)}</span>
    </div>`;
  return el;
}

export function createHostelPinElement(priceNum: number, isSelected: boolean): HTMLElement {
  const short =
    priceNum >= 1000 ? `GH₵${(priceNum / 1000).toFixed(1).replace(/\.0$/, '')}k` : `GH₵${priceNum}`;
  const bg = isSelected ? '#00875d' : '#ffffff';
  const color = isSelected ? '#ffffff' : '#1f2327';
  const border = isSelected ? '2px solid #ffffff' : '1px solid rgba(17,19,21,.12)';
  const shadow = isSelected ? '0 8px 20px rgba(17,19,21,.34)' : '0 3px 10px rgba(17,19,21,.18)';
  const el = document.createElement('div');
  el.style.cursor = 'pointer';
  el.innerHTML = `
    <div style="display:inline-flex;flex-direction:column;align-items:center;transform:${isSelected ? 'scale(1.1)' : 'scale(1)'};transform-origin:center bottom;transition:transform .18s cubic-bezier(.16,1,.3,1);">
      <div style="background:${bg};color:${color};border:${border};box-shadow:${shadow};padding:5px 11px;border-radius:9999px;font-size:12px;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1.15;">${short}</div>
      <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid ${bg};margin-top:-1px;filter:drop-shadow(0 2px 2px rgba(17,19,21,.14));"></div>
    </div>`;
  return el;
}
