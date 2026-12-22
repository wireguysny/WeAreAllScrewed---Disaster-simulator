import { GeoPoint, WindVector } from '../types/simulation';

const WIND_CACHE_KEY = 'waas_wind_cache_v1';

interface CachedWindEntry {
  lat: number;
  lon: number;
  timestamp: number;
  vector: WindVector;
}

/**
 * Offline climatological atmospheric circulation model (zero network bytes).
 * Models prevailing westerlies (mid-latitudes), tropical trade winds, and polar easterlies.
 */
export function getOfflineClimatologicalWind(point: GeoPoint): WindVector {
  const absLat = Math.abs(point.lat);
  const isNorth = point.lat >= 0;

  let surfaceDirDeg: number;
  let surfaceSpeedKmh: number;
  let jetDirDeg: number;
  let jetSpeedKmh: number;

  if (absLat < 28) {
    // Tropical Trade Winds (blow from NE in NH, SE in SH)
    surfaceDirDeg = isNorth ? 58 : 122;
    surfaceSpeedKmh = 20;
    jetDirDeg = isNorth ? 245 : 285;
    jetSpeedKmh = 42;
  } else if (absLat < 62) {
    // Mid-latitude Prevailing Westerlies & Polar Jet Stream (blow FROM West / WSW)
    surfaceDirDeg = isNorth ? 255 : 285;
    surfaceSpeedKmh = 24;
    jetDirDeg = isNorth ? 268 : 274;
    jetSpeedKmh = 68;
  } else {
    // Polar Easterlies
    surfaceDirDeg = isNorth ? 75 : 105;
    surfaceSpeedKmh = 22;
    jetDirDeg = 270;
    jetSpeedKmh = 48;
  }

  // Deterministic subtle longitudinal Rossby-wave variation
  const rossbyOffset = Math.round(Math.sin((point.lon * Math.PI) / 45) * 14);

  return {
    surfaceSpeedKmh,
    surfaceDirDeg: (surfaceDirDeg + rossbyOffset + 360) % 360,
    jetSpeedKmh,
    jetDirDeg: (jetDirDeg + rossbyOffset + 360) % 360,
    source: 'offline-climatology',
    updatedAt: 'Offline Atmospheric Model',
    bytesUsed: 0,
  };
}

function loadCachedWind(point: GeoPoint): WindVector | null {
  try {
    const raw = localStorage.getItem(WIND_CACHE_KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CachedWindEntry;
    const ageMs = Date.now() - entry.timestamp;
    const distApprox = Math.hypot(entry.lat - point.lat, entry.lon - point.lon);
    if (ageMs < 3 * 60 * 60 * 1000 && distApprox < 1.5) {
      return {
        ...entry.vector,
        source: 'cached-live',
        bytesUsed: 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

/**
 * Fetches ultra-lightweight (~0.6 KB) real-time 10m surface & 500hPa/300hPa jet-stream wind
 * from Open-Meteo (free, no API key required). Falls back seamlessly to cache or offline model.
 */
export async function fetchLightweightWind(
  point: GeoPoint,
  lowDataOfflineOnly: boolean
): Promise<WindVector> {
  if (lowDataOfflineOnly) {
    return getOfflineClimatologicalWind(point);
  }

  const cached = loadCachedWind(point);
  if (cached) {
    return cached;
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return getOfflineClimatologicalWind(point);
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${point.lat.toFixed(
      2
    )}&longitude=${point.lon.toFixed(
      2
    )}&current=wind_speed_10m,wind_direction_10m&hourly=wind_speed_300hPa,wind_direction_300hPa&forecast_days=1`;

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const text = await res.text();
    const bytesUsed = new Blob([text]).size;
    const data = JSON.parse(text) as {
      current?: {
        wind_speed_10m?: number;
        wind_direction_10m?: number;
        time?: string;
      };
      hourly?: {
        wind_speed_300hPa?: number[];
        wind_direction_300hPa?: number[];
      };
    };

    const currentHour = new Date().getUTCHours();
    const surfaceSpeed = Math.round(data.current?.wind_speed_10m ?? 22);
    const surfaceDir = Math.round(data.current?.wind_direction_10m ?? 260);
    const jetSpeed = Math.round(
      data.hourly?.wind_speed_300hPa?.[currentHour] ??
        data.hourly?.wind_speed_300hPa?.[0] ??
        Math.max(40, surfaceSpeed * 2.4)
    );
    const jetDir = Math.round(
      data.hourly?.wind_direction_300hPa?.[currentHour] ??
        data.hourly?.wind_direction_300hPa?.[0] ??
        surfaceDir
    );

    const vector: WindVector = {
      surfaceSpeedKmh: Math.max(4, surfaceSpeed),
      surfaceDirDeg: ((surfaceDir % 360) + 360) % 360,
      jetSpeedKmh: Math.max(15, jetSpeed),
      jetDirDeg: ((jetDir % 360) + 360) % 360,
      source: 'live-open-meteo',
      updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' Live',
      bytesUsed,
    };

    try {
      const cacheEntry: CachedWindEntry = {
        lat: point.lat,
        lon: point.lon,
        timestamp: Date.now(),
        vector,
      };
      localStorage.setItem(WIND_CACHE_KEY, JSON.stringify(cacheEntry));
    } catch {
      // ignore quota errors
    }

    return vector;
  } catch {
    return getOfflineClimatologicalWind(point);
  }
}
