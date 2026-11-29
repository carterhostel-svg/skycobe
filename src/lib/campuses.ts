// Ghana university campuses + distance helpers (shared by the host listing editor)

export const GHANA_UNIVERSITIES = [
  // Greater Accra
  { name: "University of Ghana (Legon)",            shortName: "UG Legon",   lat: 5.65083,  lng: -0.18694 },
  { name: "UPSA – Accra",                           shortName: "UPSA",       lat: 5.63281,  lng: -0.17560 },
  { name: "GIMPA – Legon",                          shortName: "GIMPA",      lat: 5.64900,  lng: -0.17700 },
  { name: "Ghana Communication Technology Univ.",   shortName: "GCTU",       lat: 5.57500,  lng: -0.24300 },
  { name: "Accra Technical University",             shortName: "ATU",        lat: 5.55200,  lng: -0.20700 },
  { name: "University of Ghana – Korle Bu",         shortName: "UG Korle Bu",lat: 5.53900,  lng: -0.22800 },
  // Ashanti
  { name: "KNUST – Kumasi",                         shortName: "KNUST",      lat: 6.67318,  lng: -1.56542 },
  { name: "Kumasi Technical University",            shortName: "KsTU",       lat: 6.68800,  lng: -1.62600 },
  { name: "AAM-USTED Kumasi",                       shortName: "USTED",      lat: 6.72500,  lng: -1.61000 },
  // Central
  { name: "University of Cape Coast",               shortName: "UCC",        lat: 5.10534,  lng: -1.28297 },
  { name: "University of Education, Winneba",       shortName: "UEW",        lat: 5.35167,  lng: -0.62056 },
  { name: "Cape Coast Technical University",        shortName: "CCTU",       lat: 5.10900,  lng: -1.26800 },
  // Northern
  { name: "University for Development Studies",     shortName: "UDS",        lat: 9.44600,  lng: -0.83900 },
  // Western
  { name: "University of Mines & Technology",       shortName: "UMAT",       lat: 5.30300,  lng: -2.00000 },
  // Volta
  { name: "Univ. of Health & Allied Sciences",      shortName: "UHAS",       lat: 6.60900,  lng: 0.47100  },
  // Brong-Ahafo
  { name: "Univ. of Energy & Natural Resources",    shortName: "UENR",       lat: 7.34400,  lng: -2.32600 },
  // Upper East
  { name: "CKT-UTAS – Navrongo",                   shortName: "CKT-UTAS",   lat: 10.89400, lng: -1.09500 },
  { name: "Bolgatanga Technical University",        shortName: "BTU",        lat: 10.78500, lng: -0.85000 },
  // Upper West
  { name: "SDD-UBIDS – Wa",                        shortName: "UBIDS",      lat: 10.06000, lng: -2.50100 },
  // Eastern
  { name: "UESD – Somanya",                        shortName: "UESD",       lat: 6.11900,  lng: -0.02700 },
  // Koforidua
  { name: "Koforidua Technical University",        shortName: "KTU",        lat: 6.09400,  lng: -0.25400 },
  // Takoradi
  { name: "Takoradi Technical University",         shortName: "TTU",        lat: 4.89400,  lng: -1.78400 },
  // Ho
  { name: "Ho Technical University",              shortName: "HTU",        lat: 6.60400,  lng: 0.47000  },
];

// ─── Haversine distance (metres) ─────────────────────────────────────────────
export function haversineMetres(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Walking-time label (assumes 80 m/min average walking pace) ──────────────
export function walkingLabel(metres: number): string {
  const mins = Math.round(metres / 80);
  if (mins < 1) return "< 1 min walk";
  if (mins < 60) return `~${mins} min walk`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `~${hrs}h walk` : `~${hrs}h ${rem}min walk`;
}

// ─── Find nearest campus ──────────────────────────────────────────────────────
export interface NearestCampus {
  name: string;
  shortName: string;
  distanceM: number;
  walkLabel: string;
}
export function findNearestCampus(lat: number, lng: number): NearestCampus {
  let best = GHANA_UNIVERSITIES[0];
  let bestDist = haversineMetres(lat, lng, best.lat, best.lng);
  for (const uni of GHANA_UNIVERSITIES.slice(1)) {
    const d = haversineMetres(lat, lng, uni.lat, uni.lng);
    if (d < bestDist) { best = uni; bestDist = d; }
  }
  return {
    name: best.name,
    shortName: best.shortName,
    distanceM: Math.round(bestDist),
    walkLabel: walkingLabel(bestDist),
  };
}

// ─── Format distance for display ─────────────────────────────────────────────
export function distanceLabel(m: number): string {
  return m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`;
}

