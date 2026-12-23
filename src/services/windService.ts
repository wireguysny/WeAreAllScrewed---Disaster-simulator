import { GeoPoint, RegionalWindNode, WindVector } from '../types/simulation';

const WIND_CACHE_KEY = 'waas_wind_cache_v2';

interface CachedWindEntry {
  lat: number;
  lon: number;
  timestamp: number;
  vector: WindVector;
}

/**
 * Vector-averages multiple meteorological wind layers (direction = FROM degrees, speed = km/h)
 * using exact trigonometric (u, v) components so 350°/10° wrap-around never corrupts direction.
 */
function vectorAverageMeteorologicalWind(
  layers: Array<{ dirDeg: number; speedKmh: number; weight: number }>
): { dirDeg: number; speedKmh: number } {
  let uSum = 0;
  let vSum = 0;
  let wSum = 0;

  for (const layer of layers) {
    if (!Number.isFinite(layer.dirDeg) || !Number.isFinite(layer.speedKmh) || layer.weight <= 0) {
      continue;
    }
    const rad = (layer.dirDeg * Math.PI) / 180;
    // Meteorological FROM vector components (u = eastward, v = northward)
    const u = -layer.speedKmh * Math.sin(rad);
    const v = -layer.speedKmh * Math.cos(rad);
    uSum += u * layer.weight;
    vSum += v * layer.weight;
    wSum += layer.weight;
  }

  if (wSum <= 0) {
    return { dirDeg: 265, speedKmh: 45 };
  }

  const uAvg = uSum / wSum;
  const vAvg = vSum / wSum;
  const speed = Math.hypot(uAvg, vAvg);
  // Convert averaged blowing vector (u, v) back to meteorological FROM bearing (0..359)
  const fromRad = Math.atan2(-uAvg, -vAvg);
  const fromDeg = ((Math.round((fromRad * 180) / Math.PI) % 360) + 360) % 360;

  return {
    dirDeg: fromDeg,
    speedKmh: Math.max(8, Math.round(speed)),
  };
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
    jetDirDeg = isNorth ? 265 : 275;
    jetSpeedKmh = 58;
  } else {
    // Polar Easterlies
    surfaceDirDeg = isNorth ? 75 : 105;
    surfaceSpeedKmh = 22;
    jetDirDeg = 270;
    jetSpeedKmh = 44;
  }

  // Deterministic subtle longitudinal Rossby-wave variation
  const rossbyOffset = Math.round(Math.sin((point.lon * Math.PI) / 45) * 12);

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
    // Keep cache tight (~50 km radius, 45 min TTL) so nearby European cities always get their own real wind
    if (ageMs < 45 * 60 * 1000 && distApprox < 0.45) {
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
 * Fetches lightweight (~1.0 KB) real-time 10m surface & multi-level fallout column winds
 * (850 hPa ~1.5 km, 500 hPa ~5.5 km, 300 hPa ~9 km) from Open-Meteo (free, no API key).
 * Uses exact UTC timestamp matching and trigonometric vector averaging.
 */
export async function fetchLightweightWind(
  point: GeoPoint,
  lowDataOfflineOnly: boolean,
  forceRefresh = false
): Promise<WindVector> {
  if (lowDataOfflineOnly) {
    return getOfflineClimatologicalWind(point);
  }

  if (!forceRefresh) {
    const cached = loadCachedWind(point);
    if (cached) {
      return cached;
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return getOfflineClimatologicalWind(point);
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${point.lat.toFixed(
      2
    )}&longitude=${point.lon.toFixed(
      2
    )}&timezone=UTC&current=wind_speed_10m,wind_direction_10m&hourly=wind_speed_850hPa,wind_direction_850hPa,wind_speed_500hPa,wind_direction_500hPa,wind_speed_300hPa,wind_direction_300hPa&forecast_days=1`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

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
        time?: string[];
        wind_speed_850hPa?: number[];
        wind_direction_850hPa?: number[];
        wind_speed_500hPa?: number[];
        wind_direction_500hPa?: number[];
        wind_speed_300hPa?: number[];
        wind_direction_300hPa?: number[];
      };
    };

    // Match the exact UTC hour returned by Open-Meteo instead of relying on local device clock offset
    let hourIdx = new Date().getUTCHours();
    if (data.current?.time && Array.isArray(data.hourly?.time)) {
      const targetHourPrefix = data.current.time.slice(0, 13); // e.g. "2026-12-23T13"
      const matched = data.hourly.time.findIndex((t) => t.startsWith(targetHourPrefix));
      if (matched >= 0) {
        hourIdx = matched;
      }
    }
    const safeIdx = Math.max(0, Math.min(23, hourIdx));

    const surfaceSpeed = Math.round(data.current?.wind_speed_10m ?? 18);
    const surfaceDir = Math.round(data.current?.wind_direction_10m ?? 260);

    const w850Speed = data.hourly?.wind_speed_850hPa?.[safeIdx];
    const w850Dir = data.hourly?.wind_direction_850hPa?.[safeIdx];
    const w500Speed = data.hourly?.wind_speed_500hPa?.[safeIdx];
    const w500Dir = data.hourly?.wind_direction_500hPa?.[safeIdx];
    const w300Speed = data.hourly?.wind_speed_300hPa?.[safeIdx];
    const w300Dir = data.hourly?.wind_direction_300hPa?.[safeIdx];

    // Effective fallout-transport column vector average:
    // Weighted across 10m surface (15%), 850 hPa ~1.5 km (35%), 500 hPa ~5.5 km (35%), 300 hPa ~9 km (15%)
    const layers: Array<{ dirDeg: number; speedKmh: number; weight: number }> = [
      { dirDeg: surfaceDir, speedKmh: Math.max(4, surfaceSpeed), weight: 0.15 },
    ];
    if (typeof w850Dir === 'number' && typeof w850Speed === 'number') {
      layers.push({ dirDeg: w850Dir, speedKmh: w850Speed, weight: 0.35 });
    }
    if (typeof w500Dir === 'number' && typeof w500Speed === 'number') {
      layers.push({ dirDeg: w500Dir, speedKmh: w500Speed, weight: 0.35 });
    }
    if (typeof w300Dir === 'number' && typeof w300Speed === 'number') {
      layers.push({ dirDeg: w300Dir, speedKmh: w300Speed, weight: 0.15 });
    }

    const steering = vectorAverageMeteorologicalWind(layers);

    const vector: WindVector = {
      surfaceSpeedKmh: Math.max(2, surfaceSpeed),
      surfaceDirDeg: ((surfaceDir % 360) + 360) % 360,
      jetSpeedKmh: Math.max(12, steering.speedKmh),
      jetDirDeg: steering.dirDeg,
      source: 'live-open-meteo',
      updatedAt:
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' Live',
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

interface OpenMeteoSinglePayload {
  latitude?: number;
  longitude?: number;
  current?: {
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    time?: string;
  };
  hourly?: {
    time?: string[];
    wind_speed_850hPa?: number[];
    wind_direction_850hPa?: number[];
    wind_speed_500hPa?: number[];
    wind_direction_500hPa?: number[];
    wind_speed_300hPa?: number[];
    wind_direction_300hPa?: number[];
  };
}

function parsePayloadToRegionalNode(
  fallbackPt: GeoPoint,
  data: OpenMeteoSinglePayload
): RegionalWindNode {
  let hourIdx = new Date().getUTCHours();
  if (data.current?.time && Array.isArray(data.hourly?.time)) {
    const targetHourPrefix = data.current.time.slice(0, 13);
    const matched = data.hourly.time.findIndex((t) => t.startsWith(targetHourPrefix));
    if (matched >= 0) hourIdx = matched;
  }
  const safeIdx = Math.max(0, Math.min(23, hourIdx));

  const surfaceSpeed = Math.round(data.current?.wind_speed_10m ?? 18);
  const surfaceDir = Math.round(data.current?.wind_direction_10m ?? 260);
  const w850Speed = data.hourly?.wind_speed_850hPa?.[safeIdx];
  const w850Dir = data.hourly?.wind_direction_850hPa?.[safeIdx];
  const w500Speed = data.hourly?.wind_speed_500hPa?.[safeIdx];
  const w500Dir = data.hourly?.wind_direction_500hPa?.[safeIdx];
  const w300Speed = data.hourly?.wind_speed_300hPa?.[safeIdx];
  const w300Dir = data.hourly?.wind_direction_300hPa?.[safeIdx];

  const layers: Array<{ dirDeg: number; speedKmh: number; weight: number }> = [
    { dirDeg: surfaceDir, speedKmh: Math.max(4, surfaceSpeed), weight: 0.15 },
  ];
  if (typeof w850Dir === 'number' && typeof w850Speed === 'number') {
    layers.push({ dirDeg: w850Dir, speedKmh: w850Speed, weight: 0.35 });
  }
  if (typeof w500Dir === 'number' && typeof w500Speed === 'number') {
    layers.push({ dirDeg: w500Dir, speedKmh: w500Speed, weight: 0.35 });
  }
  if (typeof w300Dir === 'number' && typeof w300Speed === 'number') {
    layers.push({ dirDeg: w300Dir, speedKmh: w300Speed, weight: 0.15 });
  }

  const steering = vectorAverageMeteorologicalWind(layers);
  return {
    lat: typeof data.latitude === 'number' ? data.latitude : fallbackPt.lat,
    lon: typeof data.longitude === 'number' ? data.longitude : fallbackPt.lon,
    surfaceSpeedKmh: Math.max(2, surfaceSpeed),
    surfaceDirDeg: ((surfaceDir % 360) + 360) % 360,
    jetSpeedKmh: Math.max(12, steering.speedKmh),
    jetDirDeg: steering.dirDeg,
  };
}

// In-memory spatial node cache (30 min TTL) so panning/switching never spams Open-Meteo
const regionalNodeCache = new Map<string, { timestamp: number; node: RegionalWindNode }>();
const REGIONAL_CACHE_TTL_MS = 30 * 60 * 1000;

function nodeCacheKey(pt: GeoPoint): string {
  // Snap to 0.5° grid (~55 km) for clean reuse across nearby pan/zoom frames
  const qLat = Math.round(pt.lat * 2) / 2;
  const qLon = Math.round(pt.lon * 2) / 2;
  return `${qLat.toFixed(1)},${qLon.toFixed(1)}`;
}

/**
 * Fetches a spatially varying regional/multi-strike wind field in ONE single batch Open-Meteo request
 * (deduplicated & capped to <= 16 nodes, ~3-5 KB total).
 */
export async function fetchRegionalWindField(
  points: GeoPoint[],
  lowDataOfflineOnly: boolean,
  forceRefresh = false
): Promise<{ nodes: RegionalWindNode[]; bytesUsed: number }> {
  if (points.length === 0) return { nodes: [], bytesUsed: 0 };

  if (lowDataOfflineOnly || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    const offlineNodes: RegionalWindNode[] = points.slice(0, 16).map((p) => {
      const w = getOfflineClimatologicalWind(p);
      return {
        lat: p.lat,
        lon: p.lon,
        surfaceSpeedKmh: w.surfaceSpeedKmh,
        surfaceDirDeg: w.surfaceDirDeg,
        jetSpeedKmh: w.jetSpeedKmh,
        jetDirDeg: w.jetDirDeg,
      };
    });
    return { nodes: offlineNodes, bytesUsed: 0 };
  }

  // Deduplicate nearby points (within 0.6°) and cap at 16 points
  const uniquePts: GeoPoint[] = [];
  for (const pt of points) {
    if (!Number.isFinite(pt.lat) || !Number.isFinite(pt.lon)) continue;
    const clamped: GeoPoint = {
      lat: Math.max(-80, Math.min(80, pt.lat)),
      lon: Math.max(-179.5, Math.min(179.5, pt.lon)),
    };
    const dup = uniquePts.some(
      (u) => Math.hypot(u.lat - clamped.lat, u.lon - clamped.lon) < 0.6
    );
    if (!dup) {
      uniquePts.push(clamped);
      if (uniquePts.length >= 16) break;
    }
  }

  const now = Date.now();
  const cachedNodes: RegionalWindNode[] = [];
  const toFetch: GeoPoint[] = [];

  for (const pt of uniquePts) {
    const key = nodeCacheKey(pt);
    const hit = !forceRefresh ? regionalNodeCache.get(key) : undefined;
    if (hit && now - hit.timestamp < REGIONAL_CACHE_TTL_MS) {
      cachedNodes.push(hit.node);
    } else {
      toFetch.push(pt);
    }
  }

  if (toFetch.length === 0) {
    return { nodes: cachedNodes, bytesUsed: 0 };
  }

  try {
    const lats = toFetch.map((p) => p.lat.toFixed(2)).join(',');
    const lons = toFetch.map((p) => p.lon.toFixed(2)).join(',');
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&timezone=UTC&current=wind_speed_10m,wind_direction_10m&hourly=wind_speed_850hPa,wind_direction_850hPa,wind_speed_500hPa,wind_direction_500hPa,wind_speed_300hPa,wind_direction_300hPa&forecast_days=1`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const text = await res.text();
    const bytesUsed = new Blob([text]).size;
    const parsed = JSON.parse(text) as OpenMeteoSinglePayload | OpenMeteoSinglePayload[];
    const arr = Array.isArray(parsed) ? parsed : [parsed];

    const fetchedNodes: RegionalWindNode[] = [];
    arr.forEach((payload, i) => {
      const srcPt = toFetch[i] ?? toFetch[0];
      const node = parsePayloadToRegionalNode(srcPt, payload);
      regionalNodeCache.set(nodeCacheKey(srcPt), { timestamp: now, node });
      fetchedNodes.push(node);
    });

    return {
      nodes: [...cachedNodes, ...fetchedNodes],
      bytesUsed,
    };
  } catch {
    // Graceful fallback to cached nodes + offline circulation model
    const fallbackNodes: RegionalWindNode[] = toFetch.map((p) => {
      const w = getOfflineClimatologicalWind(p);
      return {
        lat: p.lat,
        lon: p.lon,
        surfaceSpeedKmh: w.surfaceSpeedKmh,
        surfaceDirDeg: w.surfaceDirDeg,
        jetSpeedKmh: w.jetSpeedKmh,
        jetDirDeg: w.jetDirDeg,
      };
    });
    return {
      nodes: [...cachedNodes, ...fallbackNodes],
      bytesUsed: 0,
    };
  }
}

/**
 * Spatially interpolates the wind direction & speed at any (lat, lon) on the map
 * using trigonometric (u, v) inverse-distance weighting so real regional wind turns/curves naturally.
 */
export function sampleWindFieldAtPoint(
  pt: GeoPoint,
  field: RegionalWindNode[],
  fallbackWind: WindVector
): { dirFromDeg: number; downwindBearingDeg: number; speedKmh: number } {
  if (fallbackWind.source === 'manual-override') {
    const dirFrom = ((fallbackWind.jetDirDeg % 360) + 360) % 360;
    return {
      dirFromDeg: dirFrom,
      downwindBearingDeg: (dirFrom + 180) % 360,
      speedKmh: Math.max(12, fallbackWind.jetSpeedKmh),
    };
  }

  if (!field || field.length === 0) {
    const localClim = getOfflineClimatologicalWind(pt);
    const dirFrom = ((localClim.jetDirDeg % 360) + 360) % 360;
    return {
      dirFromDeg: dirFrom,
      downwindBearingDeg: (dirFrom + 180) % 360,
      speedKmh: Math.max(12, localClim.jetSpeedKmh),
    };
  }

  let uSum = 0;
  let vSum = 0;
  let wSum = 0;
  let nearestDistSq = Infinity;

  for (const node of field) {
    let dLon = pt.lon - node.lon;
    if (dLon > 180) dLon -= 360;
    if (dLon < -180) dLon += 360;
    const dLat = pt.lat - node.lat;
    const cosLat = Math.max(0.25, Math.cos((pt.lat * Math.PI) / 180));
    const distSq = dLat * dLat + (dLon * cosLat) * (dLon * cosLat);
    if (distSq < nearestDistSq) nearestDistSq = distSq;

    // Smooth inverse-distance squared kernel
    const weight = 1 / (distSq + 1.25);
    const rad = (node.jetDirDeg * Math.PI) / 180;
    const u = -node.jetSpeedKmh * Math.sin(rad);
    const v = -node.jetSpeedKmh * Math.cos(rad);
    uSum += u * weight;
    vSum += v * weight;
    wSum += weight;
  }

  // If point is very far (> 22°) from all live regional nodes (e.g. zoomed out to whole globe),
  // softly blend toward the local climatological circulation belt (trade winds, polar easterlies, etc.)
  if (nearestDistSq > 484) {
    const localClim = getOfflineClimatologicalWind(pt);
    const farWeight = Math.min(2.5, (Math.sqrt(nearestDistSq) - 22) / 18);
    const rad = (localClim.jetDirDeg * Math.PI) / 180;
    uSum += -localClim.jetSpeedKmh * Math.sin(rad) * farWeight;
    vSum += -localClim.jetSpeedKmh * Math.cos(rad) * farWeight;
    wSum += farWeight;
  }

  if (wSum <= 0) {
    const dirFrom = ((fallbackWind.jetDirDeg % 360) + 360) % 360;
    return {
      dirFromDeg: dirFrom,
      downwindBearingDeg: (dirFrom + 180) % 360,
      speedKmh: Math.max(12, fallbackWind.jetSpeedKmh),
    };
  }

  const uAvg = uSum / wSum;
  const vAvg = vSum / wSum;
  const speedKmh = Math.max(12, Math.round(Math.hypot(uAvg, vAvg)));
  const fromRad = Math.atan2(-uAvg, -vAvg);
  const dirFromDeg = ((Math.round((fromRad * 180) / Math.PI) % 360) + 360) % 360;

  return {
    dirFromDeg,
    downwindBearingDeg: (dirFromDeg + 180) % 360,
    speedKmh,
  };
}
