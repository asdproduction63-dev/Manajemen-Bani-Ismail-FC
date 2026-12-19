export type Point = { lat: number; lng: number };

const NUMBER = String.raw`(-?\d{1,3}(?:\.\d+)?)`;
const PATTERNS = [
  // Data tempat di link Google Maps panjang: !3d<lat>!4d<lng>.
  new RegExp(String.raw`!3d${NUMBER}!4d${NUMBER}`),
  // Pusat peta di link Google Maps: @<lat>,<lng>.
  new RegExp(String.raw`@${NUMBER},${NUMBER}`),
  // Parameter q= atau ll= berisi koordinat.
  new RegExp(String.raw`[?&](?:q|ll|query)=${NUMBER}(?:,|%2C)\s*${NUMBER}`),
  // Koordinat yang disalin dari Google Maps: "-6.31, 106.67".
  new RegExp(String.raw`^\s*${NUMBER}\s*[,;\s]\s*${NUMBER}\s*$`),
];

export const isPoint = ({ lat, lng }: Point) =>
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  Math.abs(lat) <= 90 &&
  Math.abs(lng) <= 180;

/** Koordinat dari teks atau link Google Maps panjang, atau null. */
export function parsePoint(raw: string): Point | null {
  const text = raw.trim();
  if (!text) return null;
  for (const pattern of PATTERNS) {
    const match = text.match(pattern);
    if (!match) continue;
    const point = { lat: Number(match[1]), lng: Number(match[2]) };
    return isPoint(point) ? point : null;
  }
  return null;
}

/** Enam angka desimal, sekitar 10 cm, cukup untuk titik lapangan atau rumah. */
export const formatPoint = ({ lat, lng }: Point) =>
  `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

/** Jarak garis lurus di permukaan bumi (rumus haversine), dalam kilometer. */
export function distanceKm(a: Point, b: Point): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const kmFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

export const formatKm = (km: number) =>
  km < 1 ? `${Math.round(km * 1000)} m` : `${kmFormat.format(km)} km`;

/** Tujuan untuk Google Maps: titik bila ada, selain itu nama dan alamat. */
export function placeQuery(place: {
  point: Point | null;
  name: string | null;
  address: string | null;
}): string | null {
  if (place.point) return `${place.point.lat},${place.point.lng}`;
  const text = [place.name, place.address].filter(Boolean).join(", ");
  return text || null;
}

/** Peta tersemat Google Maps tanpa kunci API. */
export const mapEmbedSrc = (query: string) =>
  `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`;

/** Rute di Google Maps; tanpa asal, Google memakai lokasi perangkat. */
export function directionsHref(destination: string, origin?: Point | null) {
  const params = new URLSearchParams({ api: "1", destination });
  if (origin) params.set("origin", `${origin.lat},${origin.lng}`);
  return `https://www.google.com/maps/dir/?${params}`;
}
