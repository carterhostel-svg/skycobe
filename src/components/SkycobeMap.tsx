import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import maplibregl, { type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { MapLandmark } from '../lib/mapConfig';
import { createHostelPinElement, createLandmarkElement } from '../lib/mapMarkers';

// Light vector basemap, recolored at runtime to a Google-Maps-like palette
const VECTOR_STYLE = 'https://tiles.openfreemap.org/styles/positron';

const PALETTE = {
  land: '#f1f3f6',
  residential: '#eceff3',
  building: '#e6e9ee',
  park: '#d9eed6',
  water: '#8fd3f0',
  road: '#ffffff',
  roadCasing: '#d2d8e1',
  highway: '#8ea8d0',
  highwayCasing: '#7791bd',
  label: '#3c4043',
  placeLabel: '#202124',
};

function applyGoogleLook(map: maplibregl.Map) {
  const layers = map.getStyle()?.layers ?? [];
  for (const layer of layers) {
    const id = layer.id.toLowerCase();
    try {
      if (layer.type === 'background') {
        map.setPaintProperty(layer.id, 'background-color', PALETTE.land);
      } else if (layer.type === 'fill') {
        if (/water/.test(id)) map.setPaintProperty(layer.id, 'fill-color', PALETTE.water);
        else if (/park|wood|forest|grass|garden|cemetery|pitch|golf|green|landcover|nature/.test(id))
          map.setPaintProperty(layer.id, 'fill-color', PALETTE.park);
        else if (/building/.test(id)) map.setPaintProperty(layer.id, 'fill-color', PALETTE.building);
        else if (/residential|landuse|urban/.test(id)) map.setPaintProperty(layer.id, 'fill-color', PALETTE.residential);
      } else if (layer.type === 'line') {
        if (/waterway|river|stream|canal/.test(id)) map.setPaintProperty(layer.id, 'line-color', PALETTE.water);
        else if (/boundary|admin/.test(id)) map.setPaintProperty(layer.id, 'line-color', '#cdd3dc');
        else if (/rail|transit|ferry/.test(id)) map.setPaintProperty(layer.id, 'line-color', '#d6dbe3');
        else if (/motorway|trunk/.test(id)) {
          const casing = /casing|outline|case/.test(id);
          map.setPaintProperty(layer.id, 'line-color', casing ? PALETTE.highwayCasing : PALETTE.highway);
        } else if (/casing|outline|case/.test(id)) map.setPaintProperty(layer.id, 'line-color', PALETTE.roadCasing);
        else if (/road|street|bridge|tunnel|path|link|service|minor|primary|secondary|tertiary|highway|pedestrian/.test(id))
          map.setPaintProperty(layer.id, 'line-color', PALETTE.road);
      } else if (layer.type === 'symbol') {
        const place = /place|city|town|suburb|village|neighbo|hamlet|country|state/.test(id);
        map.setPaintProperty(layer.id, 'text-color', place ? PALETTE.placeLabel : PALETTE.label);
        map.setPaintProperty(layer.id, 'text-halo-color', 'rgba(255,255,255,0.95)');
        map.setPaintProperty(layer.id, 'text-halo-width', 1.5);
      }
    } catch {
      /* layer doesn't support that property — skip */
    }
  }
}

// CARTO Voyager raster tiles (fallback if the vector tiles can't load)
const CARTO_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    carto: {
      type: 'raster',
      tiles: [
        'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
        'https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
        'https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
        'https://d.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
      ],
      tileSize: 256,
      maxzoom: 20,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    },
  },
  layers: [{ id: 'carto', type: 'raster', source: 'carto' }],
};

// Used only if the CARTO host is unreachable
const OSM_FALLBACK_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

export type Basemap = 'map' | 'satellite';

// Satellite imagery + place/road labels overlay (Esri)
const SATELLITE_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    imagery: {
      type: 'raster',
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 19,
      attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
    },
    labels: {
      type: 'raster',
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 19,
    },
    roads: {
      type: 'raster',
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 19,
    },
  },
  layers: [
    { id: 'imagery', type: 'raster', source: 'imagery' },
    { id: 'roads', type: 'raster', source: 'roads' },
    { id: 'labels', type: 'raster', source: 'labels' },
  ],
};

export interface SkycobeMapHandle {
  zoomIn: () => void;
  zoomOut: () => void;
}

export interface MapHostel {
  id: number | string;
  lat: number;
  lng: number;
  priceNum: number;
}

interface Props {
  center: [number, number]; // [lat, lng]
  zoom: number;
  flyNonce: number;
  hostels: MapHostel[];
  selectedHostelId?: number | string | null;
  landmarks: MapLandmark[];
  activeLandmarkId?: string | null;
  ringCenters: [number, number][];
  showRings: boolean;
  onSelectHostel: (id: number | string) => void;
  onSelectLandmark: (landmark: MapLandmark) => void;
  resizeKey?: unknown;
  basemap?: Basemap;
}

function circlePolygon(lat: number, lng: number, radiusM: number, steps = 64) {
  const coords: [number, number][] = [];
  const dLat = radiusM / 111320;
  const dLng = radiusM / (111320 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    coords.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return coords;
}

function ringsGeoJSON(centers: [number, number][]): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  centers.forEach(([lat, lng], i) => {
    [500, 1000].forEach((r) =>
      features.push({
        type: 'Feature',
        properties: { r },
        geometry: { type: 'Polygon', coordinates: [circlePolygon(lat, lng, r)] },
      })
    );
    void i;
  });
  return { type: 'FeatureCollection', features };
}

export const SkycobeMap = forwardRef<SkycobeMapHandle, Props>(function SkycobeMap(
  {
    center, zoom, flyNonce, hostels, selectedHostelId, landmarks, activeLandmarkId,
    ringCenters, showRings, onSelectHostel, onSelectLandmark, resizeKey, basemap = 'map',
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const loadedRef = useRef(false);
  const modeRef = useRef<'vector' | 'carto' | 'osm' | 'satellite'>('vector');
  const latest = useRef({ ringCenters, showRings, onSelectHostel, onSelectLandmark });
  latest.current = { ringCenters, showRings, onSelectHostel, onSelectLandmark };

  useImperativeHandle(ref, () => ({
    zoomIn: () => mapRef.current?.zoomIn({ duration: 250 }),
    zoomOut: () => mapRef.current?.zoomOut({ duration: 250 }),
  }));

  const applyRings = () => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const { ringCenters: rc, showRings: show } = latest.current;
    const data = ringsGeoJSON(rc);
    const src = map.getSource('walk-rings') as maplibregl.GeoJSONSource | undefined;
    if (src) src.setData(data);
    else {
      map.addSource('walk-rings', { type: 'geojson', data });
      map.addLayer({
        id: 'walk-rings-fill', type: 'fill', source: 'walk-rings',
        paint: { 'fill-color': '#7c98be', 'fill-opacity': 0.05 },
      });
      map.addLayer({
        id: 'walk-rings-line', type: 'line', source: 'walk-rings',
        paint: { 'line-color': '#5f7d9e', 'line-width': 1.25, 'line-dasharray': [4, 5] },
      });
    }
    const vis = show ? 'visible' : 'none';
    ['walk-rings-fill', 'walk-rings-line'].forEach((id) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', vis));
  };

  // Init once
  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: VECTOR_STYLE,
      center: [center[1], center[0]],
      zoom,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
    });
    map.touchZoomRotate.disableRotation();
    mapRef.current = map;

    map.on('load', () => { loadedRef.current = true; applyRings(); });
    // Recolor whenever the vector style (re)loads
    map.on('style.load', () => {
      if (modeRef.current === 'vector') applyGoogleLook(map);
    });

    // Fallback chain: vector -> CARTO raster -> OSM raster
    let errors = 0;
    map.on('error', (e) => {
      const srcId = (e as { sourceId?: string }).sourceId;
      const mode = modeRef.current;
      if (mode === 'satellite') return;
      const isStyleFail = !srcId && !map.isStyleLoaded();
      if (!isStyleFail && !srcId) return;
      errors += 1;
      if (mode === 'vector' && (isStyleFail || errors >= 4)) {
        modeRef.current = 'carto';
        errors = 0;
        containerRef.current?.setAttribute('data-tiles', 'carto');
        map.setStyle(CARTO_STYLE);
        map.once('style.load', () => applyRings());
      } else if (mode === 'carto' && errors >= 4) {
        modeRef.current = 'osm';
        containerRef.current?.setAttribute('data-tiles', 'osm');
        map.setStyle(OSM_FALLBACK_STYLE);
        map.once('style.load', () => applyRings());
      }
    });

    const ro = new ResizeObserver(() => map.resize());
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      loadedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch basemap (rings are re-added once the new style is ready)
  const basemapRef = useRef<Basemap>('map');
  const prevModeRef = useRef<'vector' | 'carto' | 'osm'>('vector');
  useEffect(() => {
    const map = mapRef.current;
    if (!map || basemapRef.current === basemap) return;
    basemapRef.current = basemap;
    const lastMap = modeRef.current === 'satellite' ? prevModeRef.current : modeRef.current;
    if (basemap === 'satellite') {
      prevModeRef.current = lastMap;
      modeRef.current = 'satellite';
      map.setStyle(SATELLITE_STYLE);
    } else {
      modeRef.current = prevModeRef.current;
      map.setStyle(modeRef.current === 'vector' ? VECTOR_STYLE : modeRef.current === 'carto' ? CARTO_STYLE : OSM_FALLBACK_STYLE);
    }
    map.once('style.load', () => applyRings());
  }, [basemap]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fly on request
  useEffect(() => {
    if (flyNonce === 0) return;
    mapRef.current?.flyTo({ center: [center[1], center[0]], zoom, duration: 900, essential: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyNonce]);

  // Rings
  useEffect(() => { applyRings(); }, [ringCenters, showRings]); // eslint-disable-line react-hooks/exhaustive-deps

  // Resize when layout changes (sidebar toggle)
  useEffect(() => {
    const t = window.setTimeout(() => mapRef.current?.resize(), 240);
    return () => window.clearTimeout(t);
  }, [resizeKey]);

  // Markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    landmarks.forEach((lm) => {
      const el = createLandmarkElement(lm, activeLandmarkId === lm.id);
      el.addEventListener('click', (e) => { e.stopPropagation(); latest.current.onSelectLandmark(lm); });
      const mk = new maplibregl.Marker({ element: el, anchor: 'top-left', offset: [-16, -36] })
        .setLngLat([lm.lng, lm.lat]).addTo(map);
      mk.getElement().style.zIndex = activeLandmarkId === lm.id ? '750' : '250';
      markersRef.current.push(mk);
    });

    hostels.forEach((h) => {
      const sel = selectedHostelId === h.id;
      const el = createHostelPinElement(h.priceNum, sel);
      el.addEventListener('click', (e) => { e.stopPropagation(); latest.current.onSelectHostel(h.id); });
      const mk = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([h.lng, h.lat]).addTo(map);
      mk.getElement().style.zIndex = sel ? '1000' : '500';
      markersRef.current.push(mk);
    });
  }, [hostels, selectedHostelId, landmarks, activeLandmarkId]);

  return (
    <div
      ref={containerRef}
      data-basemap={basemap}
      className="w-full h-full skycobe-map-container"
    />
  );
});
