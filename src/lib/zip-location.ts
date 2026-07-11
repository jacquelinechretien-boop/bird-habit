import zipCentroids from '@/assets/data/zip-centroids.json';

const centroids = zipCentroids as unknown as Record<string, [number, number]>;

export type LatLon = { latitude: number; longitude: number };

/** Looks up the approximate centroid of a 5-digit US zip code, bundled offline (no network/geolocation permission needed). */
export function getLocationForZip(zip: string): LatLon | null {
  const entry = centroids[zip.trim()];
  return entry ? { latitude: entry[0], longitude: entry[1] } : null;
}
