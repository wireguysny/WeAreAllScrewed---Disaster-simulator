import { geoContains } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-110m.json';
import {
  BlastZone,
  CatastropheMode,
  DecayPoint,
  FalloutPlumeContour,
  GeoPoint,
  GlobalCity,
  HostileAttackScenario,
  MeteorConfig,
  NuclearConfig,
  RefugeRecommendation,
  RegionalWindNode,
  ResponseNode,
  ShelterType,
  SimulationResult,
  StrikeNode,
  SupervolcanoConfig,
  SurvivalStatusLevel,
  TsunamiForecast,
  WindVector,
} from '../types/simulation';
import {
  GLOBAL_CITIES,
  SUPERVOLCANO_SITES,
  getCountryDoctrine,
} from '../data/globalData';
import {
  GLOBAL_DOOMSDAY_WARHEAD_MAP,
  GLOBAL_DOOMSDAY_WAVE_MAP,
} from '../data/globalDoomsdayScenario';
import { sampleWindFieldAtPoint } from '../services/windService';

const LAND_GEO = (() => {
  const topo = worldAtlas as unknown as Topology<{ land: GeometryCollection }>;
  return feature(topo, topo.objects.land);
})();

export function isPointOnLand(pt: GeoPoint): boolean {
  return geoContains(LAND_GEO, [pt.lon, pt.lat]);
}

export function findNearestOceanPoint(origin: GeoPoint): GeoPoint {
  if (!isPointOnLand(origin)) return origin;
  const radiiKm = [60, 140, 260, 450, 750, 1200, 1800];
  const bearings = [90, 270, 135, 225, 45, 315, 180, 0];
  for (const r of radiiKm) {
    for (const b of bearings) {
      const cand = destinationPoint(origin, b, r);
      if (!isPointOnLand(cand)) {
        return { lat: +cand.lat.toFixed(3), lon: +cand.lon.toFixed(3) };
      }
    }
  }
  // Fallback open Atlantic
  return { lat: 36.5, lon: -65.0 };
}

export interface ShelterProfile {
  id: ShelterType;
  label: string;
  pf: number; // Fallout Protection Factor (outdoor dose / PF)
  reductionPct: string;
  notes: string;
}

export const SHELTER_PROFILES: ShelterProfile[] = [
  {
    id: 'outdoors',
    label: 'Outdoors / Inside Vehicle',
    pf: 1.5,
    reductionPct: '33%',
    notes: 'Thin glass & sheet metal offer minimal gamma shielding; relocate inside immediately.',
  },
  {
    id: 'wood-house',
    label: 'Wood-Frame House (1st Floor)',
    pf: 2,
    reductionPct: '50%',
    notes: 'Stay in an interior room away from exterior walls and roof fallout dust.',
  },
  {
    id: 'wood-basement',
    label: 'House Basement (Below Grade)',
    pf: 10,
    reductionPct: '90%',
    notes: 'Surrounding earth blocks ~90% of gamma rays; stay in the corner farthest from windows.',
  },
  {
    id: 'brick-apartment',
    label: 'Brick / Masonry Building Center',
    pf: 20,
    reductionPct: '95%',
    notes: 'Middle floors away from ground and roof provide strong masonry attenuation.',
  },
  {
    id: 'concrete-core',
    label: 'Multi-Story Concrete Core / Garage',
    pf: 40,
    reductionPct: '97.5%',
    notes: 'Reinforced concrete stairwells and underground garages offer major fallout protection.',
  },
  {
    id: 'subway-bunker',
    label: 'Deep Subway / Hardened Bunker',
    pf: 200,
    reductionPct: '99.5%',
    notes: 'Heavy concrete + deep earth overburden reduces external fallout radiation by >99%.',
  },
];

const EARTH_RADIUS_KM = 6371;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = (b.lat - a.lat) * DEG_TO_RAD;
  const dLon = (b.lon - a.lon) * DEG_TO_RAD;
  const lat1 = a.lat * DEG_TO_RAD;
  const lat2 = b.lat * DEG_TO_RAD;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function initialBearingDeg(from: GeoPoint, to: GeoPoint): number {
  const lat1 = from.lat * DEG_TO_RAD;
  const lat2 = to.lat * DEG_TO_RAD;
  const dLon = (to.lon - from.lon) * DEG_TO_RAD;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * RAD_TO_DEG) + 360) % 360;
}

export function destinationPoint(
  origin: GeoPoint,
  bearingDeg: number,
  distanceKm: number
): GeoPoint {
  const δ = distanceKm / EARTH_RADIUS_KM;
  const θ = bearingDeg * DEG_TO_RAD;
  const φ1 = origin.lat * DEG_TO_RAD;
  const λ1 = origin.lon * DEG_TO_RAD;

  const sinφ2 =
    Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ);
  const φ2 = Math.asin(Math.max(-1, Math.min(1, sinφ2)));
  const λ2 =
    λ1 +
    Math.atan2(
      Math.sin(θ) * Math.sin(δ) * Math.cos(φ1),
      Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2)
    );

  let lon = ((λ2 * RAD_TO_DEG + 540) % 360) - 180;
  if (lon < -180) lon += 360;
  return {
    lat: Math.max(-85, Math.min(85, φ2 * RAD_TO_DEG)),
    lon,
  };
}

export function bearingToCompass(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
  return dirs[idx];
}

export function findNearestCity(point: GeoPoint): { city: GlobalCity; distanceKm: number } {
  let nearest = GLOBAL_CITIES[0];
  let bestDist = Infinity;
  for (const city of GLOBAL_CITIES) {
    const d = haversineKm(point, { lat: city.lat, lon: city.lon });
    if (d < bestDist) {
      bestDist = d;
      nearest = city;
    }
  }
  return { city: nearest, distanceKm: bestDist };
}

/**
 * Generates an oriented teardrop/elliptical plume polygon in GeoPoints for Canvas/SVG rendering.
 * `downwindBearingDeg` is the compass bearing the plume moves TOWARD.
 */
export function buildPlumePolygon(
  origin: GeoPoint,
  downwindBearingDeg: number,
  lengthKm: number,
  maxWidthKm: number,
  steps = 40
): GeoPoint[] {
  const pts: GeoPoint[] = [];
  const halfWidth = maxWidthKm / 2;
  const upwindTailKm = Math.max(1.5, Math.min(halfWidth * 0.65, lengthKm * 0.08));

  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    // Parametric cigar/teardrop shape: narrower near origin, widest around 38% downwind
    const cosT = Math.cos(t);
    const sinT = Math.sin(t);
    const along =
      cosT >= 0
        ? cosT * lengthKm
        : cosT * upwindTailKm;
    const widthFactor =
      cosT >= 0
        ? Math.sin(Math.acos(Math.max(-1, Math.min(1, cosT)))) *
          (0.65 + 0.45 * Math.sin(Math.min(1, along / Math.max(1, lengthKm)) * Math.PI))
        : Math.abs(sinT) * 0.55;
    const cross = Math.sign(sinT) * halfWidth * widthFactor;

    const dist = Math.hypot(along, cross);
    const localAngleRad = Math.atan2(cross, along);
    const bearing = (downwindBearingDeg + localAngleRad * RAD_TO_DEG + 360) % 360;
    pts.push(destinationPoint(origin, bearing, dist));
  }
  return pts;
}

/**
 * Computes whether a point is inside a plume contour and returns normalized intensity (0..1+)
 */
function evaluatePointInPlume(
  origin: GeoPoint,
  target: GeoPoint,
  downwindBearingDeg: number,
  lengthKm: number,
  maxWidthKm: number
): { alongKm: number; crossKm: number; normalizedExposure: number } {
  const distKm = haversineKm(origin, target);
  if (distKm < 0.05) {
    return { alongKm: 0, crossKm: 0, normalizedExposure: 1 };
  }
  const bearing = initialBearingDeg(origin, target);
  const deltaRad = (bearing - downwindBearingDeg) * DEG_TO_RAD;
  const alongKm = distKm * Math.cos(deltaRad);
  const crossKm = Math.abs(distKm * Math.sin(deltaRad));

  if (alongKm < -maxWidthKm * 0.35 || alongKm > lengthKm) {
    return { alongKm, crossKm, normalizedExposure: 0 };
  }

  const progress = Math.max(0, alongKm / Math.max(1, lengthKm));
  const localHalfWidth =
    (maxWidthKm / 2) *
    (alongKm < 0 ? 0.45 : Math.max(0.18, Math.sin(Math.pow(progress, 0.72) * Math.PI) * 1.05));

  if (crossKm > localHalfWidth) {
    return { alongKm, crossKm, normalizedExposure: 0 };
  }

  const crossFactor = Math.exp(-2.2 * Math.pow(crossKm / Math.max(0.5, localHalfWidth), 2));
  const alongFactor = Math.exp(-2.0 * Math.pow(progress, 1.35));
  return { alongKm, crossKm, normalizedExposure: crossFactor * alongFactor };
}

/**
 * 7-10 Rule radioactive fallout decay: R(t) = R_1 * t^(-1.2)
 * Every 7x increase in time reduces dose rate by ~10x.
 */
export function radiationAtHour(doseAtOneHourRadHr: number, elapsedHours: number): number {
  if (doseAtOneHourRadHr <= 0) return 0;
  const t = Math.max(0.25, elapsedHours);
  return doseAtOneHourRadHr * Math.pow(t, -1.2);
}

function estimateLocalPopDensity(point: GeoPoint, nearestCity: GlobalCity): number {
  const dist = haversineKm(point, { lat: nearestCity.lat, lon: nearestCity.lon });
  // Exponential urban decay away from city center
  const decay = Math.exp(-dist / 22);
  return Math.max(35, nearestCity.urbanDensity * decay + 45);
}

function computeZoneCasualties(
  center: GeoPoint,
  nearestCity: GlobalCity,
  blastZones: BlastZone[],
  plumeContours: FalloutPlumeContour[],
  mode: CatastropheMode
): { deaths: number; injuries: number; displaced: number; affected: number } {
  const baseDensity = estimateLocalPopDensity(center, nearestCity);
  let deaths = 0;
  let injuries = 0;
  let affected = 0;

  let prevArea = 0;
  const sortedZones = [...blastZones].sort((a, b) => a.radiusKm - b.radiusKm);
  const mortalityBySeverity: Record<BlastZone['severity'], { d: number; inj: number }> = {
    extreme: { d: 0.94, inj: 0.05 },
    severe: { d: 0.58, inj: 0.34 },
    moderate: { d: 0.14, inj: 0.48 },
    light: { d: 0.02, inj: 0.22 },
  };

  for (const zone of sortedZones) {
    const area = Math.PI * zone.radiusKm * zone.radiusKm;
    const ringArea = Math.max(0, area - prevArea);
    prevArea = area;
    // Density drops as ring expands outward from urban core
    const effectiveRadius = Math.max(1, zone.radiusKm * 0.72);
    const ringDensity = Math.max(
      25,
      baseDensity * Math.exp(-effectiveRadius / (mode === 'supervolcano' ? 85 : 28))
    );
    const ringPop = ringArea * ringDensity;
    const rates = mortalityBySeverity[zone.severity];
    deaths += ringPop * rates.d;
    injuries += ringPop * rates.inj;
    affected += ringPop;
  }

  // Add downwind fallout / tephra casualties (regional rural/suburban density)
  if (plumeContours.length > 0) {
    const outerPlume = plumeContours[plumeContours.length - 1];
    const plumeArea = Math.PI * (outerPlume.lengthKm * 0.5) * (outerPlume.maxWidthKm * 0.42);
    const regionalDensity = Math.min(340, Math.max(40, baseDensity * 0.09));
    const plumePop = plumeArea * regionalDensity;
    const falloutDeathRate = mode === 'supervolcano' ? 0.045 : 0.085;
    const falloutInjuryRate = mode === 'supervolcano' ? 0.18 : 0.24;
    deaths += plumePop * falloutDeathRate;
    injuries += plumePop * falloutInjuryRate;
    affected += plumePop;
  }

  const maxCap = mode === 'supervolcano' ? 950_000_000 : 120_000_000;
  deaths = Math.min(maxCap, Math.round(deaths));
  injuries = Math.min(maxCap, Math.round(injuries));
  affected = Math.min(maxCap * 2, Math.max(deaths + injuries, Math.round(affected)));
  const displaced = Math.max(0, Math.round(affected - deaths));

  return { deaths, injuries, displaced, affected };
}

function evaluatePointHazardExposure(
  pt: GeoPoint,
  strikes: StrikeNode[],
  plumeContours: FalloutPlumeContour[],
  downwindBearingDeg: number,
  outerHazardRadiusKm: number
): { maxPlumeExposure: number; minStrikeDistKm: number; insideBlast: boolean } {
  let maxPlumeExposure = 0;
  let minStrikeDistKm = Infinity;
  let insideBlast = false;
  const outerPlume = plumeContours[plumeContours.length - 1] ?? null;

  for (const strike of strikes) {
    const strikePt = { lat: strike.lat, lon: strike.lon };
    const dist = haversineKm(strikePt, pt);
    if (dist < minStrikeDistKm) minStrikeDistKm = dist;
    const strikeBlastRadius =
      outerHazardRadiusKm * Math.min(1.2, Math.max(0.4, Math.cbrt(Math.max(10, strike.yieldKt) / 800)));
    if (dist < Math.max(12, strikeBlastRadius * 1.15)) {
      insideBlast = true;
    }
    if (outerPlume && outerPlume.lengthKm > 5) {
      const scale = Math.min(1.2, Math.max(0.45, Math.pow(Math.max(10, strike.yieldKt) / 800, 0.35)));
      const strikeDownwind = strike.downwindBearingDeg ?? downwindBearingDeg;
      const ev = evaluatePointInPlume(
        strikePt,
        pt,
        strikeDownwind,
        outerPlume.lengthKm * scale,
        outerPlume.maxWidthKm * scale
      );
      if (ev.normalizedExposure > maxPlumeExposure) {
        maxPlumeExposure = ev.normalizedExposure;
      }
    }
  }

  return { maxPlumeExposure, minStrikeDistKm, insideBlast };
}

function buildEvacuationAndRefuges(
  userPoint: GeoPoint,
  groundZero: GeoPoint,
  downwindBearingDeg: number,
  nearestCity: GlobalCity,
  outerHazardRadiusKm: number,
  plumeLengthKm: number,
  strikes: StrikeNode[],
  plumeContours: FalloutPlumeContour[]
): {
  evacuationAzimuthDeg: number;
  waypoints: GeoPoint[];
  refuges: RefugeRecommendation[];
} {
  const rawDistToGZ = haversineKm(userPoint, groundZero);
  // If the user drops an impact far from their saved home pin (> 300 km, e.g. exploring another city/country),
  // compute safe locations & evacuation routes around the active impact zone instead of leaving them stranded at the old home pin.
  const isRemoteImpact = rawDistToGZ > 300;
  const evacOrigin: GeoPoint = isRemoteImpact ? groundZero : userPoint;
  const evacNearestCity: GlobalCity = isRemoteImpact
    ? findNearestCity(groundZero).city
    : nearestCity;
  const distToGZ = isRemoteImpact ? 0 : rawDistToGZ;
  const bearingTowardGZ = distToGZ > 0.5 ? initialBearingDeg(evacOrigin, groundZero) : null;
  const awayFromGZ =
    distToGZ < 0.5
      ? (downwindBearingDeg + 180) % 360
      : initialBearingDeg(groundZero, evacOrigin);

  const angleDiff = (a: number, b: number) => {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  };

  const safeDistanceKm = Math.max(
    42,
    Math.min(220, Math.max(outerHazardRadiusKm * 1.65, plumeLengthKm * 0.28))
  );

  // Pre-filter strikes to regional proximity (< 1000 km) so even 90+ global strike complexes run in < 2ms
  const relevantStrikes =
    strikes.length > 20
      ? strikes.filter((s) => haversineKm(evacOrigin, { lat: s.lat, lon: s.lon }) < 1000)
      : strikes;
  const activeStrikes = relevantStrikes.length > 0 ? relevantStrikes : strikes.slice(0, 6);

  // Full 36-direction compass sweep (every 10°):
  // - NEVER route back toward Ground Zero when user is outside GZ
  // - NEVER route into the active downwind fallout plume cone
  // - Strongly prefer staying on LAND (prevents routing coastal European cities into the sea)
  let bestAzimuth = (downwindBearingDeg + 90) % 360;
  let bestScore = -Infinity;

  for (let cand = 0; cand < 360; cand += 10) {
    const awayFromPlume = angleDiff(cand, downwindBearingDeg); // 0° = straight into plume, 90° = crosswind, 180° = upwind
    let score = 0;

    // 1. Strongly reward moving perpendicular (crosswind) or upwind, and penalize moving downwind (< 70° off plume)
    if (awayFromPlume < 55) {
      score -= 420 + (55 - awayFromPlume) * 6;
    } else if (awayFromPlume < 85) {
      score += awayFromPlume * 1.1;
    } else {
      // Crosswind (90°) and upwind (135°–180°) are both safe; cap bonus so upwind doesn't override GZ avoidance
      score += 110 + Math.min(45, (awayFromPlume - 85) * 0.5);
    }

    // 2. CRITICAL SAFETY RULE: Never route a downwind observer back toward Ground Zero!
    if (bearingTowardGZ !== null && distToGZ > 1.5) {
      const towardDiff = angleDiff(cand, bearingTowardGZ);
      if (towardDiff < 60) {
        score -= 650 + (60 - towardDiff) * 8;
      } else if (towardDiff < 85) {
        score -= (85 - towardDiff) * 3.5;
      } else {
        score += (180 - angleDiff(cand, awayFromGZ)) * 0.65;
      }
    }

    // 3. Evaluate 4 progressive waypoints along this bearing for land, blast clearance, and plume clearance
    const sampleFractions = [0.25, 0.5, 0.78, 1.0];
    let landHits = 0;
    for (const f of sampleFractions) {
      const wp = destinationPoint(evacOrigin, cand, safeDistanceKm * f);
      const onLand = isPointOnLand(wp);
      if (onLand) {
        landHits += 1;
        score += 55;
      } else {
        score -= 220;
      }

      const haz = evaluatePointHazardExposure(
        wp,
        activeStrikes,
        plumeContours,
        downwindBearingDeg,
        outerHazardRadiusKm
      );
      if (haz.insideBlast) {
        score -= 480;
      }
      if (haz.maxPlumeExposure > 0.015) {
        score -= 360 * (0.4 + haz.maxPlumeExposure);
      }
      // Reward waypoints that strictly increase distance from Ground Zero
      if (distToGZ > 1.5 && haversineKm(groundZero, wp) < distToGZ) {
        score -= 240;
      }
    }

    if (landHits === sampleFractions.length) {
      score += 80;
    }

    if (score > bestScore) {
      bestScore = score;
      bestAzimuth = cand;
    }
  }

  // Helper: find a strictly land-verified, blast-free, plume-free point near (bearing, dist),
  // stepping inward on narrow islands/peninsulas (UK, Greece, Italy, Japan) so points never land in water.
  const findVerifiedLandTarget = (
    baseBearing: number,
    desiredDistKm: number,
    angleOffsets: number[],
    enforceGzAvoidance: boolean
  ): { point: GeoPoint; bearing: number; distKm: number } => {
    const distMultipliers = [1.0, 0.82, 0.65, 0.48, 0.34, 0.22];
    for (const mult of distMultipliers) {
      const testDist = Math.max(16, Math.round(desiredDistKm * mult));
      for (const off of angleOffsets) {
        const testBearing = (baseBearing + off + 360) % 360;
        if (
          enforceGzAvoidance &&
          bearingTowardGZ !== null &&
          distToGZ > 2 &&
          angleDiff(testBearing, bearingTowardGZ) < 50
        ) {
          continue;
        }
        const testPt = destinationPoint(evacOrigin, testBearing, testDist);
        const haz = evaluatePointHazardExposure(
          testPt,
          activeStrikes,
          plumeContours,
          downwindBearingDeg,
          outerHazardRadiusKm
        );
        if (isPointOnLand(testPt) && !haz.insideBlast && haz.maxPlumeExposure < 0.02) {
          return { point: testPt, bearing: testBearing, distKm: testDist };
        }
      }
    }
    // Last-resort fallback: keep on land even if plume is broad (supervolcano)
    for (const mult of distMultipliers) {
      const testDist = Math.max(16, Math.round(desiredDistKm * mult));
      for (const off of [0, 20, -20, 40, -40, 60, -60]) {
        const testBearing = (baseBearing + off + 360) % 360;
        const testPt = destinationPoint(evacOrigin, testBearing, testDist);
        if (isPointOnLand(testPt)) {
          return { point: testPt, bearing: testBearing, distKm: testDist };
        }
      }
    }
    return {
      point: destinationPoint(evacOrigin, baseBearing, desiredDistKm),
      bearing: baseBearing,
      distKm: Math.round(desiredDistKm),
    };
  };

  // Build 4 progressive land-aware waypoints along the winning corridor
  const waypoints: GeoPoint[] = [evacOrigin];
  for (const frac of [0.28, 0.62, 1.0]) {
    const targetDist = safeDistanceKm * frac;
    const resolved = findVerifiedLandTarget(
      bestAzimuth,
      targetDist,
      [0, 15, -15, 30, -30, 45, -45],
      true
    );
    waypoints.push(resolved.point);
  }

  const sectorRefuges: RefugeRecommendation[] = [];
  const cityRefuges: RefugeRecommendation[] = [];

  // 1. REAL GEOGRAPHIC SAFE HUBS (using actual true lat/lon from GLOBAL_CITIES, strictly verified safe & clear)
  const safeCities: Array<{
    city: GlobalCity;
    distUser: number;
    bearingFromUser: number;
    offPlumeDeg: number;
    safetyScore: number;
  }> = [];

  for (const city of GLOBAL_CITIES) {
    if (city.id === evacNearestCity.id && haversineKm(evacOrigin, { lat: city.lat, lon: city.lon }) < 40) {
      continue;
    }
    const cityPt = { lat: city.lat, lon: city.lon };
    const distUser = haversineKm(evacOrigin, cityPt);
    if (distUser < 55 || distUser > 750) continue;

    const destHaz = evaluatePointHazardExposure(
      cityPt,
      activeStrikes,
      plumeContours,
      downwindBearingDeg,
      outerHazardRadiusKm
    );
    if (destHaz.insideBlast || destHaz.maxPlumeExposure > 0.015) continue;

    // Also verify the route midpoint doesn't cut directly through Ground Zero or the core plume!
    const bearingFromUser = initialBearingDeg(evacOrigin, cityPt);
    const midPt = destinationPoint(evacOrigin, bearingFromUser, distUser * 0.5);
    const midHaz = evaluatePointHazardExposure(
      midPt,
      activeStrikes,
      plumeContours,
      downwindBearingDeg,
      outerHazardRadiusKm
    );
    if (midHaz.insideBlast || midHaz.maxPlumeExposure > 0.08) continue;

    if (bearingTowardGZ !== null && distToGZ > 2 && angleDiff(bearingFromUser, bearingTowardGZ) < 42) {
      continue;
    }

    const bearingFromGZ = initialBearingDeg(groundZero, cityPt);
    const offPlumeDeg = angleDiff(bearingFromGZ, downwindBearingDeg);
    if (offPlumeDeg < 60 && plumeLengthKm > 30) continue;

    const safetyScore = Math.min(97, Math.round(78 + (offPlumeDeg / 180) * 16 + (distUser > 140 ? 3 : 0)));
    safeCities.push({ city, distUser, bearingFromUser, offPlumeDeg, safetyScore });
  }

  safeCities.sort((a, b) => a.distUser - b.distUser);

  // 2. LAND-VERIFIED CROSSWIND / UPWIND EVACUATION SECTORS (honest compass-based labels, verified on land & plume-free)
  const sectorConfigs = [
    {
      offsetCandidates: [0, 15, -15, 30, -30],
      distFactor: 0.72,
      kind: 'Elevated Terrain Corridor' as const,
      titlePrefix: 'Crosswind Safe Sector',
      baseScore: 95,
    },
    {
      offsetCandidates: [-25, 25, -40, 40, 0],
      distFactor: 1.0,
      kind: 'Upwind Regional Town' as const,
      titlePrefix: 'Upwind Inland Corridor',
      baseScore: 91,
    },
    {
      offsetCandidates: [20, -20, 35, -35, 10],
      distFactor: 0.44,
      kind: 'Subsurface / Hardened Refuge' as const,
      titlePrefix: 'Near Crosswind Staging Point',
      baseScore: 86,
    },
  ];

  sectorConfigs.forEach((cfg, idx) => {
    const desiredDist = Math.round(Math.max(22, safeDistanceKm * cfg.distFactor));
    const resolved = findVerifiedLandTarget(
      bestAzimuth,
      desiredDist,
      cfg.offsetCandidates,
      true
    );
    const dist = resolved.distKm;
    const chosenBearing = resolved.bearing;
    const chosenDest = resolved.point;

    const compass = bearingToCompass(chosenBearing);
    const offPlume = Math.round(angleDiff(chosenBearing, downwindBearingDeg));
    sectorRefuges.push({
      id: `refuge-sector-${idx}`,
      name: `${cfg.titlePrefix} (${dist} km ${compass})`,
      kind: cfg.kind,
      lat: chosenDest.lat,
      lon: chosenDest.lon,
      distanceKm: dist,
      bearingDeg: Math.round(chosenBearing),
      compass,
      driveMinutes: Math.round((dist / 52) * 60),
      walkHours: Math.round((dist / 4.2) * 10) / 10,
      safetyScore: cfg.baseScore,
      rationale:
        idx === 0
          ? `Verified land corridor ${offPlume}° off the ${bearingToCompass(downwindBearingDeg)} plume axis and moving away from Ground Zero.`
          : idx === 1
          ? `Outer land-verified sector clear of blast rings and active fallout track for multi-day sheltering.`
          : `Closest land-verified crosswind staging point if evacuation window before plume arrival is short.`,
    });
  });

  // Add up to 2 nearest REAL upwind/crosswind cities using their true coordinates
  safeCities.slice(0, 2).forEach((entry) => {
    const dist = Math.round(entry.distUser);
    cityRefuges.push({
      id: `refuge-city-${entry.city.id}`,
      name: `${entry.city.name}, ${entry.city.countryName}`,
      kind: 'Rural Safe Sector',
      lat: entry.city.lat,
      lon: entry.city.lon,
      distanceKm: dist,
      bearingDeg: Math.round(entry.bearingFromUser),
      compass: bearingToCompass(entry.bearingFromUser),
      driveMinutes: Math.round((dist / 65) * 60),
      walkHours: Math.round((dist / 4.2) * 10) / 10,
      safetyScore: entry.safetyScore,
      rationale: `Verified regional hub ${Math.round(entry.offPlumeDeg)}° off the ${bearingToCompass(downwindBearingDeg)} plume axis with medical and supply capacity.`,
    });
  });

  // Prioritize: SAFE 1 = primary crosswind corridor, SAFE 2-3 = nearest verified real safe cities (when available), then backup corridors
  const finalRefuges = [
    sectorRefuges[0],
    ...cityRefuges,
    ...sectorRefuges.slice(1),
  ]
    .filter(Boolean)
    .slice(0, 4);

  return {
    evacuationAzimuthDeg: Math.round(bestAzimuth),
    waypoints,
    refuges: finalRefuges,
  };
}

export function runCatastropheSimulation(params: {
  mode: CatastropheMode;
  userPoint: GeoPoint;
  customGroundZero: GeoPoint | null;
  customGroundZeroLabel?: string | null;
  nuclear: NuclearConfig;
  meteor: MeteorConfig;
  supervolcano: SupervolcanoConfig;
  wind: WindVector;
  regionalWindField?: RegionalWindNode[];
  elapsedHours: number;
  activeHostileScenario?: HostileAttackScenario | null;
}): SimulationResult {
  const {
    mode,
    userPoint,
    customGroundZero,
    customGroundZeroLabel = null,
    nuclear,
    meteor,
    supervolcano,
    wind,
    regionalWindField = [],
    elapsedHours,
    activeHostileScenario = null,
  } = params;
  const { city: nearestCity } = findNearestCity(userPoint);
  const doctrine = getCountryDoctrine(nearestCity.countryCode);

  // Meteorological wind direction is FROM -> plume travels TOWARD (dir + 180)
  const downwindBearingDeg = (wind.jetDirDeg + 180) % 360;
  const jetSpeedKmh = Math.max(12, wind.jetSpeedKmh);

  let groundZero: GeoPoint = { lat: nearestCity.lat, lon: nearestCity.lon };
  let groundZeroLabel = nearestCity.name;
  let strikes: StrikeNode[] = [];
  let responseStrikes: ResponseNode[] = [];
  let aggressorOrigin: GeoPoint | null = null;
  let defenderOrigin: GeoPoint | null = null;
  const effectiveScenario = mode === 'nuclear' ? activeHostileScenario : null;
  let blastZones: BlastZone[] = [];
  let plumeContours: FalloutPlumeContour[] = [];
  let tsunamiForecast: TsunamiForecast | null = null;
  let energyMegatons = 0;
  let craterDiameterKm: number | null = null;
  let seismicMagnitude: number | null = null;
  let globalCoolingC: number | null = null;
  let overpressurePsiAtUser = 0;
  let peakDoseRadHrAtUser = 0;
  let currentDoseRadHrAtUser = 0;
  let ashThicknessCmAtUser = 0;

  if (mode === 'nuclear') {
    let primaryYieldKt = Math.max(1, nuclear.yieldKt);
    let primaryBurstType = nuclear.burstType;

    if (effectiveScenario && effectiveScenario.incomingTargets.length > 0) {
      // Pick the incoming target nearest to the observer as primary ground zero for local telemetry
      let closestTarget = effectiveScenario.incomingTargets[0];
      let closestDist = Infinity;
      for (const t of effectiveScenario.incomingTargets) {
        const d = haversineKm(userPoint, { lat: t.lat, lon: t.lon });
        if (d < closestDist) {
          closestDist = d;
          closestTarget = t;
        }
      }
      groundZero = { lat: closestTarget.lat, lon: closestTarget.lon };
      groundZeroLabel = `${closestTarget.label} (${effectiveScenario.title})`;
      primaryYieldKt = closestTarget.yieldKt;
      primaryBurstType = closestTarget.burstType;
      responseStrikes = effectiveScenario.responseTargets;
      aggressorOrigin = effectiveScenario.aggressorOrigin;
      defenderOrigin = effectiveScenario.defenderOrigin;
      globalCoolingC = effectiveScenario.globalCoolingC;
    } else if (nuclear.scenarioId === 'direct-local' || nuclear.targetAnchor === 'user-location') {
      groundZero = userPoint;
      groundZeroLabel = 'Your Exact Coordinates';
    } else if (nuclear.targetAnchor === 'custom-pin' && customGroundZero) {
      groundZero = customGroundZero;
      groundZeroLabel =
        customGroundZeroLabel ||
        `Custom Ground Zero (${customGroundZero.lat.toFixed(2)}°, ${customGroundZero.lon.toFixed(2)}°)`;
    } else {
      groundZero = { lat: nearestCity.lat, lon: nearestCity.lon };
      groundZeroLabel = `${nearestCity.name} Metro Core`;
    }

    const Y = primaryYieldKt;
    energyMegatons = effectiveScenario?.globalEventMeta
      ? effectiveScenario.globalEventMeta.totalMegatons
      : effectiveScenario
      ? +(effectiveScenario.incomingTargets.reduce((sum, t) => sum + t.yieldKt, 0) / 1000).toFixed(2)
      : Y / 1000;
    const cubeY = Math.cbrt(Y);
    const isSurface = primaryBurstType === 'surface';

    // Glasstone & Dolan scaling equations (radii in km)
    const fireballKm = (isSurface ? 0.072 : 0.055) * Math.pow(Y, 0.4);
    const heavyBlast20PsiKm = (isSurface ? 0.22 : 0.28) * cubeY;
    const modBlast5PsiKm = (isSurface ? 0.48 : 0.66) * cubeY;
    const thermal3rdDegKm = (isSurface ? 0.72 : 0.92) * Math.pow(Y, 0.41);
    const lightBlast1PsiKm = (isSurface ? 1.25 : 1.72) * cubeY;

    craterDiameterKm = isSurface ? +(0.085 * Math.pow(Y, 0.3)).toFixed(2) : null;
    seismicMagnitude = +(4.0 + 0.67 * Math.log10(Math.max(1, Y))).toFixed(1);

    blastZones = [
      {
        id: 'fireball',
        label: 'Fireball / Vaporization',
        radiusKm: +fireballKm.toFixed(2),
        color: 'rgba(254, 240, 138, 0.55)',
        strokeColor: '#FEF08A',
        severity: 'extreme',
        description: 'Total vaporization; ground-level temperatures exceed 10,000,000 °C.',
      },
      {
        id: 'heavy-20psi',
        label: '20 psi Heavy Blast',
        radiusKm: +heavyBlast20PsiKm.toFixed(2),
        color: 'rgba(239, 68, 68, 0.36)',
        strokeColor: '#EF4444',
        severity: 'extreme',
        description: 'Heavily reinforced concrete structures demolished; near-100% fatalities.',
      },
      {
        id: 'mod-5psi',
        label: '5 psi Severe Collapse',
        radiusKm: +modBlast5PsiKm.toFixed(2),
        color: 'rgba(249, 115, 22, 0.25)',
        strokeColor: '#F97316',
        severity: 'severe',
        description: 'Most residential buildings collapse; widespread fires and severe injuries.',
      },
      {
        id: 'thermal',
        label: 'Thermal 3rd-Degree Burn',
        radiusKm: +thermal3rdDegKm.toFixed(2),
        color: 'rgba(245, 158, 11, 0.16)',
        strokeColor: '#F59E0B',
        severity: 'moderate',
        description: 'Exposed skin suffers full-thickness burns; mass ignition of dry materials.',
      },
      {
        id: 'light-1psi',
        label: '1 psi Glass & Shockwave',
        radiusKm: +lightBlast1PsiKm.toFixed(2),
        color: 'rgba(6, 182, 212, 0.10)',
        strokeColor: '#06B6D4',
        severity: 'light',
        description: 'Windows shatter violently causing flying-glass injuries; structural roofs damaged.',
      },
    ];

    // Surface bursts loft massive irradiated soil; airbursts produce drastically less local fallout.
    // In multi-strike scenarios containing surface bursts, compute full surface reference contours so
    // each strike scales cleanly by its own burstType without shrinking surface silos down to airburst scale.
    const scenarioHasSurfaceBurst = Boolean(
      effectiveScenario?.incomingTargets.some((t) => t.burstType === 'surface')
    );
    const falloutScale = isSurface || scenarioHasSurfaceBurst ? 1.0 : 0.16;
    const windStretch = Math.pow(jetSpeedKmh / 35, 0.65);
    const yieldPlumeFactor = Math.pow(Y / 100, 0.45);

    if (falloutScale > 0.05) {
      plumeContours = [
        {
          id: 'fallout-1000',
          label: 'Lethal Fallout (1,000+ rad/hr)',
          doseOrThicknessLabel: '1,000 rad/hr at H+1',
          lengthKm: +(34 * yieldPlumeFactor * windStretch * falloutScale).toFixed(1),
          maxWidthKm: +(7.5 * yieldPlumeFactor * falloutScale).toFixed(1),
          color: 'rgba(220, 38, 38, 0.34)',
          strokeColor: '#DC2626',
          baseDoseRadHr: 1000,
        },
        {
          id: 'fallout-100',
          label: 'Severe Fallout (100 rad/hr)',
          doseOrThicknessLabel: '100 rad/hr at H+1',
          lengthKm: +(95 * yieldPlumeFactor * windStretch * falloutScale).toFixed(1),
          maxWidthKm: +(21 * yieldPlumeFactor * falloutScale).toFixed(1),
          color: 'rgba(249, 115, 22, 0.24)',
          strokeColor: '#F97316',
          baseDoseRadHr: 100,
        },
        {
          id: 'fallout-10',
          label: 'Hazardous Fallout (10 rad/hr)',
          doseOrThicknessLabel: '10 rad/hr at H+1',
          lengthKm: +(215 * yieldPlumeFactor * windStretch * falloutScale).toFixed(1),
          maxWidthKm: +(48 * yieldPlumeFactor * falloutScale).toFixed(1),
          color: 'rgba(234, 179, 8, 0.16)',
          strokeColor: '#EAB308',
          baseDoseRadHr: 10,
        },
        {
          id: 'fallout-1',
          label: 'Elevated Fallout (1 rad/hr)',
          doseOrThicknessLabel: '1 rad/hr at H+1',
          lengthKm: +(390 * yieldPlumeFactor * windStretch * falloutScale).toFixed(1),
          maxWidthKm: +(86 * yieldPlumeFactor * falloutScale).toFixed(1),
          color: 'rgba(132, 204, 22, 0.10)',
          strokeColor: '#84CC16',
          baseDoseRadHr: 1,
        },
      ];
    }

    // Build strike list based on hostile scenario or manual scenario
    if (effectiveScenario && effectiveScenario.incomingTargets.length > 0) {
      strikes = effectiveScenario.incomingTargets.map((t, idx) => {
        const globalTiming = GLOBAL_DOOMSDAY_WAVE_MAP[t.id];
        let launchHr = 0.02;
        let detonationHr = 0.18 + (idx % 6) * 0.035;
        let wave: 1 | 2 | 3 | 4 = idx < 4 ? 1 : 2;

        if (globalTiming) {
          wave = globalTiming.wave;
          launchHr = globalTiming.launchHr;
          detonationHr = globalTiming.detonationHr;
        } else if (effectiveScenario.aggressorOrigin) {
          const flightDistKm = haversineKm(effectiveScenario.aggressorOrigin, {
            lat: t.lat,
            lon: t.lon,
          });
          // Realistic ballistic flight time (~10 to 28 minutes depending on range)
          const flightHr = Math.max(0.14, Math.min(0.45, flightDistKm / 21000));
          launchHr = idx < 3 ? 0.02 : 0.08 + (idx % 4) * 0.03;
          detonationHr = +(launchHr + flightHr).toFixed(3);
          wave = idx < 4 ? 1 : 2;
        }

        return {
          id: t.id,
          label: t.label,
          lat: t.lat,
          lon: t.lon,
          yieldKt: t.yieldKt,
          burstType: t.burstType,
          isPrimary: t.lat === groundZero.lat && t.lon === groundZero.lon,
          targetType: t.targetType,
          warheadCount: GLOBAL_DOOMSDAY_WARHEAD_MAP[t.id] ?? 1,
          wave,
          launchHr,
          detonationHr,
        };
      });
      // Ensure primary is first for downstream radius scaling
      strikes.sort((a, b) => (a.isPrimary ? -1 : b.isPrimary ? 1 : 0));
    } else {
      strikes = [
        {
          id: 'primary-strike',
          label: groundZeroLabel,
          lat: groundZero.lat,
          lon: groundZero.lon,
          yieldKt: Y,
          burstType: primaryBurstType,
          isPrimary: true,
          targetType: nuclear.scenarioId === 'counterforce' ? 'Strategic C2 / Military' : 'Primary Target',
          wave: 1,
          launchHr: 0,
          detonationHr: 0.02,
        },
      ];

      if (nuclear.scenarioId === 'counterforce' || nuclear.scenarioId === 'full-exchange' || nuclear.scenarioId === 'tactical-escalation') {
        const sameCountryCities = GLOBAL_CITIES.filter(
          (c) => c.countryCode === nearestCity.countryCode && c.id !== nearestCity.id
        );
        const regionalCities = GLOBAL_CITIES.filter(
          (c) => c.region === nearestCity.region && c.id !== nearestCity.id
        );
        const pool = sameCountryCities.length >= 3 ? sameCountryCities : regionalCities;
        const limit =
          nuclear.scenarioId === 'full-exchange'
            ? 8
            : nuclear.scenarioId === 'counterforce'
            ? 5
            : 3;

        pool
          .filter((c) =>
            nuclear.scenarioId === 'counterforce'
              ? c.strategicRole === 'military' || c.strategicRole === 'capital' || c.strategicRole === 'port'
              : true
          )
          .slice(0, limit)
          .forEach((c, idx) => {
            strikes.push({
              id: `strike-${c.id}`,
              label: c.name,
              lat: c.lat,
              lon: c.lon,
              yieldKt:
                nuclear.scenarioId === 'tactical-escalation'
                  ? Math.min(100, Y)
                  : doctrine.exchangeYieldKt,
              burstType: nuclear.scenarioId === 'counterforce' ? 'surface' : nuclear.burstType,
              isPrimary: false,
              targetType:
                c.strategicRole === 'military'
                  ? 'Military / Base'
                  : c.strategicRole === 'capital'
                  ? 'National C2'
                  : 'Metro / Port',
              wave: idx < 3 ? 1 : 2,
              launchHr: 0.02 + idx * 0.02,
              detonationHr: +(0.12 + idx * 0.055).toFixed(3),
            });
          });

        if (nuclear.scenarioId === 'full-exchange') {
          globalCoolingC = -6.5; // Stratospheric soot nuclear winter estimate
        } else if (nuclear.scenarioId === 'counterforce') {
          globalCoolingC = -1.8;
        }
      }
    }

    // Evaluate overpressure and fallout dose at user location (checking all active strikes)
    const distPrimary = haversineKm(groundZero, userPoint);
    if (distPrimary <= heavyBlast20PsiKm) {
      overpressurePsiAtUser = +(20 * Math.pow(heavyBlast20PsiKm / Math.max(0.1, distPrimary), 1.6)).toFixed(1);
    } else if (distPrimary <= modBlast5PsiKm) {
      const frac = (distPrimary - heavyBlast20PsiKm) / Math.max(0.1, modBlast5PsiKm - heavyBlast20PsiKm);
      overpressurePsiAtUser = +(20 - 15 * frac).toFixed(1);
    } else if (distPrimary <= lightBlast1PsiKm) {
      const frac = (distPrimary - modBlast5PsiKm) / Math.max(0.1, lightBlast1PsiKm - modBlast5PsiKm);
      overpressurePsiAtUser = +(5 - 4 * frac).toFixed(1);
    } else {
      overpressurePsiAtUser = +(Math.max(0, 1 * Math.pow(lightBlast1PsiKm / Math.max(0.1, distPrimary), 1.8))).toFixed(2);
    }

    // Assign each strike its own true spatially varying local wind direction & speed
    strikes = strikes.map((s) => {
      if (s.isPrimary) {
        return {
          ...s,
          downwindBearingDeg,
          windSpeedKmh: jetSpeedKmh,
        };
      }
      const localWind = sampleWindFieldAtPoint(
        { lat: s.lat, lon: s.lon },
        regionalWindField,
        wind
      );
      return {
        ...s,
        downwindBearingDeg: localWind.downwindBearingDeg,
        windSpeedKmh: localWind.speedKmh,
      };
    });

    // Check max fallout dose across all strikes using each strike's local wind vector
    for (const strike of strikes) {
      const sScale = strike.burstType === 'surface' ? 1.0 : 0.16;
      const sFactor = Math.pow(strike.yieldKt / 100, 0.45);
      const localSpeed = Math.max(12, strike.windSpeedKmh ?? jetSpeedKmh);
      const localStretch = Math.pow(localSpeed / 40, 0.55);
      const maxLen = 390 * sFactor * localStretch * sScale;
      const maxWid = 86 * sFactor * sScale;
      const evalPlume = evaluatePointInPlume(
        { lat: strike.lat, lon: strike.lon },
        userPoint,
        strike.downwindBearingDeg ?? downwindBearingDeg,
        maxLen,
        maxWid
      );
      if (evalPlume.normalizedExposure > 0) {
        const dose1hr = 1400 * evalPlume.normalizedExposure * sScale * Math.pow(strike.yieldKt / 300, 0.25);
        peakDoseRadHrAtUser += dose1hr;
      }
    }
    peakDoseRadHrAtUser = +peakDoseRadHrAtUser.toFixed(1);
    currentDoseRadHrAtUser = +radiationAtHour(peakDoseRadHrAtUser, Math.max(1, elapsedHours)).toFixed(2);
  } else if (mode === 'meteor') {
    if (meteor.targetAnchor === 'user-location') {
      groundZero = userPoint;
      groundZeroLabel = 'Your Exact Coordinates';
    } else if (meteor.targetAnchor === 'custom-pin' && customGroundZero) {
      groundZero = customGroundZero;
      groundZeroLabel =
        customGroundZeroLabel ||
        `Custom Impact (${customGroundZero.lat.toFixed(2)}°, ${customGroundZero.lon.toFixed(2)}°)`;
    } else {
      groundZero = { lat: nearestCity.lat, lon: nearestCity.lon };
      groundZeroLabel = `${nearestCity.name} Impact Basin`;
    }

    const densityMap: Record<MeteorConfig['composition'], number> = {
      ice: 1000,
      'porous-rock': 1500,
      'dense-rock': 3000,
      iron: 7800,
    };
    const rho = densityMap[meteor.composition];
    const radiusM = meteor.diameterM / 2;
    const volumeM3 = (4 / 3) * Math.PI * Math.pow(radiusM, 3);
    const massKg = volumeM3 * rho;
    const velocityMS = meteor.velocityKmS * 1000;
    const kineticEnergyJ = 0.5 * massKg * velocityMS * velocityMS;
    const megatons = kineticEnergyJ / 4.184e15;
    energyMegatons = +megatons.toFixed(2);

    const sinAngle = Math.sin(Math.max(10, meteor.angleDeg) * DEG_TO_RAD);
    const isAirburst = meteor.diameterM < 55 && meteor.composition !== 'iron';

    // Scaling approximations based on Collins, Melosh & Marcus (Earth Impact Effects)
    const craterKm = isAirburst
      ? 0
      : 0.015 * Math.pow(meteor.diameterM, 0.78) * Math.pow(rho / 2700, 0.33) * Math.pow(meteor.velocityKmS / 20, 0.44) * Math.pow(sinAngle, 0.33);
    craterDiameterKm = craterKm > 0 ? +craterKm.toFixed(2) : null;
    seismicMagnitude = +(Math.min(11.8, 0.67 * Math.log10(Math.max(1e12, kineticEnergyJ)) - 5.87)).toFixed(1);

    const cubeMt = Math.cbrt(Math.max(0.01, megatons));
    const craterRadiusKm = craterKm / 2;
    const heavy20PsiKm = Math.max(craterRadiusKm * 1.4, 2.2 * cubeMt);
    const mod5PsiKm = Math.max(heavy20PsiKm * 1.85, 5.4 * cubeMt);
    const thermalKm = Math.max(mod5PsiKm * 1.1, 4.8 * Math.pow(Math.max(0.05, megatons), 0.42));
    const light1PsiKm = Math.max(mod5PsiKm * 2.4, 14.5 * cubeMt);

    if (meteor.diameterM >= 800) {
      globalCoolingC = +(Math.max(-14, -1.8 * Math.pow(meteor.diameterM / 800, 0.85))).toFixed(1);
    }

    blastZones = [
      ...(craterRadiusKm > 0.05
        ? [
            {
              id: 'crater',
              label: 'Impact Crater',
              radiusKm: +craterRadiusKm.toFixed(2),
              color: 'rgba(254, 240, 138, 0.55)',
              strokeColor: '#FEF08A',
              severity: 'extreme' as const,
              description: `Excavated crater rim (${craterDiameterKm} km wide); instant vaporization.`,
            },
          ]
        : []),
      {
        id: 'meteor-20psi',
        label: '20 psi Extreme Shockwave',
        radiusKm: +heavy20PsiKm.toFixed(2),
        color: 'rgba(239, 68, 68, 0.35)',
        strokeColor: '#EF4444',
        severity: 'extreme',
        description: 'Reinforced concrete pulverized; hurricane-force supersonic shock front.',
      },
      {
        id: 'meteor-5psi',
        label: '5 psi Structural Collapse',
        radiusKm: +mod5PsiKm.toFixed(2),
        color: 'rgba(249, 115, 22, 0.24)',
        strokeColor: '#F97316',
        severity: 'severe',
        description: 'Widespread collapse of buildings and downed trees across the basin.',
      },
      {
        id: 'meteor-thermal',
        label: 'Thermal Flash / Firestorm',
        radiusKm: +thermalKm.toFixed(2),
        color: 'rgba(245, 158, 11, 0.16)',
        strokeColor: '#F59E0B',
        severity: 'moderate',
        description: 'Intense infrared pulse ignites clothing, dry timber, and urban structures.',
      },
      {
        id: 'meteor-1psi',
        label: '1 psi Airblast Perimeter',
        radiusKm: +light1PsiKm.toFixed(2),
        color: 'rgba(6, 182, 212, 0.10)',
        strokeColor: '#06B6D4',
        severity: 'light',
        description: 'Widespread window breakage, falling debris, and severe seismic shaking.',
      },
    ];

    // Impact ejecta / dust plume advected downwind
    if (!isAirburst && meteor.diameterM >= 90) {
      const windStretch = Math.pow(jetSpeedKmh / 35, 0.55);
      const ejectaScale = Math.pow(meteor.diameterM / 150, 0.72);
      plumeContours = [
        {
          id: 'ejecta-heavy',
          label: 'Heavy Ejecta & Hot Fallout',
          doseOrThicknessLabel: '> 25 cm debris',
          lengthKm: +(60 * ejectaScale * windStretch).toFixed(1),
          maxWidthKm: +(24 * ejectaScale).toFixed(1),
          color: 'rgba(234, 88, 12, 0.28)',
          strokeColor: '#EA580C',
          baseDoseRadHr: 30,
        },
        {
          id: 'ejecta-dust',
          label: 'Dense Atmospheric Dust Cloud',
          doseOrThicknessLabel: '2–25 cm ash/dust',
          lengthKm: +(210 * ejectaScale * windStretch).toFixed(1),
          maxWidthKm: +(75 * ejectaScale).toFixed(1),
          color: 'rgba(234, 179, 8, 0.14)',
          strokeColor: '#EAB308',
          baseDoseRadHr: 6,
        },
      ];
    }

    strikes = [
      {
        id: 'meteor-impact',
        label: groundZeroLabel,
        lat: groundZero.lat,
        lon: groundZero.lon,
        yieldKt: Math.round(megatons * 1000),
        burstType: isAirburst ? 'airburst' : 'surface',
        isPrimary: true,
        targetType: isAirburst ? 'Atmospheric Airburst' : 'Surface Impactor',
      },
    ];

    const distPrimary = haversineKm(groundZero, userPoint);
    if (distPrimary <= heavy20PsiKm) {
      overpressurePsiAtUser = +(20 * Math.pow(heavy20PsiKm / Math.max(0.2, distPrimary), 1.4)).toFixed(1);
    } else if (distPrimary <= mod5PsiKm) {
      const f = (distPrimary - heavy20PsiKm) / Math.max(0.1, mod5PsiKm - heavy20PsiKm);
      overpressurePsiAtUser = +(20 - 15 * f).toFixed(1);
    } else if (distPrimary <= light1PsiKm) {
      const f = (distPrimary - mod5PsiKm) / Math.max(0.1, light1PsiKm - mod5PsiKm);
      overpressurePsiAtUser = +(5 - 4 * f).toFixed(1);
    }

    if (plumeContours.length > 0) {
      const outer = plumeContours[plumeContours.length - 1];
      const evalPlume = evaluatePointInPlume(groundZero, userPoint, downwindBearingDeg, outer.lengthKm, outer.maxWidthKm);
      if (evalPlume.normalizedExposure > 0) {
        ashThicknessCmAtUser = +(45 * evalPlume.normalizedExposure * Math.pow(meteor.diameterM / 300, 0.5)).toFixed(1);
      }
    }

    // Offline Ocean Impact Megatsunami Modeling (Ward & Asphaug scaling)
    const impactInOcean = !isPointOnLand(groundZero);
    if (impactInOcean && !isAirburst && meteor.diameterM >= 60) {
      const cavityRadiusKm = +(Math.max(0.4, craterKm * 0.82)).toFixed(2);
      const waveSpeedKmh = 740; // ~205 m/s deep ocean gravity wave
      const refDistKm = Math.max(25, distPrimary);
      const deepWaterHeightM = +(
        Math.min(
          650,
          Math.max(
            0.8,
            18 * Math.pow(meteor.diameterM / 150, 1.35) * Math.pow(200 / refDistKm, 0.85) * Math.pow(rho / 3000, 0.35)
          )
        )
      ).toFixed(1);
      // Coastal shoaling amplification (~2.6x on continental shelf)
      const coastalRunupHeightM = +(Math.min(1200, deepWaterHeightM * 2.6)).toFixed(1);
      const maxThreatRadiusKm = Math.round(
        Math.min(4800, Math.max(180, 420 * Math.pow(meteor.diameterM / 150, 0.92)))
      );
      const inundationDistanceKm = +(
        Math.min(45, Math.max(0.4, coastalRunupHeightM * 0.085))
      ).toFixed(1);
      const arrivalMinutesAtUser =
        distPrimary <= maxThreatRadiusKm
          ? Math.max(1, Math.round((distPrimary / waveSpeedKmh) * 60))
          : null;

      const userElev = Math.max(1, nearestCity.elevationM);
      const userElevationRisk: TsunamiForecast['userElevationRisk'] =
        arrivalMinutesAtUser === null
          ? 'low'
          : coastalRunupHeightM >= userElev * 1.4
          ? 'extreme'
          : coastalRunupHeightM >= userElev * 0.65
          ? 'high'
          : 'moderate';

      tsunamiForecast = {
        isOceanImpact: true,
        cavityRadiusKm,
        deepWaterHeightM,
        coastalRunupHeightM,
        waveSpeedKmh,
        arrivalMinutesAtUser,
        inundationDistanceKm,
        maxThreatRadiusKm,
        userElevationRisk,
        summary:
          arrivalMinutesAtUser !== null
            ? `Ocean splashdown generates a ~${coastalRunupHeightM} m (${Math.round(
                coastalRunupHeightM * 3.281
              )} ft) coastal run-up wave traveling at ${waveSpeedKmh} km/h. Estimated arrival at your sector in ~${arrivalMinutesAtUser} min (inundation up to ${inundationDistanceKm} km inland).`
            : `Ocean splashdown generates a regional megatsunami (~${coastalRunupHeightM} m near-shore run-up) across coastlines within ${maxThreatRadiusKm.toLocaleString()} km; your location is beyond primary wave reach.`,
      };
    }
  } else {
    // Supervolcano mode
    const site =
      SUPERVOLCANO_SITES.find((s) => s.id === supervolcano.siteId) ?? SUPERVOLCANO_SITES[0];
    groundZero = { lat: site.lat, lon: site.lon };
    groundZeroLabel = `${site.name} (${site.country})`;

    const volRatio = Math.max(0.1, supervolcano.ashVolumeKm3 / 1000);
    energyMegatons = +(supervolcano.ashVolumeKm3 * 240).toFixed(0);
    seismicMagnitude = +(supervolcano.vei >= 8 ? 8.2 : 7.4);
    globalCoolingC = +(Math.max(-10, -1.6 - Math.pow(volRatio, 0.55) * 3.4)).toFixed(1);
    craterDiameterKm = +(28 * Math.pow(volRatio, 0.35)).toFixed(1);

    const pyroKm = +(site.pyroclasticRadiusKm * Math.pow(volRatio, 0.32)).toFixed(1);
    const extremeAshRingKm = +(pyroKm * 1.9).toFixed(1);
    const heavyAshRingKm = +(pyroKm * 3.8).toFixed(1);

    blastZones = [
      {
        id: 'pyroclastic',
        label: 'Pyroclastic Surge Zone',
        radiusKm: pyroKm,
        color: 'rgba(239, 68, 68, 0.42)',
        strokeColor: '#EF4444',
        severity: 'extreme',
        description: 'Superheated 600 °C ash/gas surges traveling >200 km/h; zero surface survival.',
      },
      {
        id: 'roof-collapse',
        label: 'Immediate Roof-Collapse Zone (>100 cm)',
        radiusKm: extremeAshRingKm,
        color: 'rgba(249, 115, 22, 0.25)',
        strokeColor: '#F97316',
        severity: 'severe',
        description: 'Wet volcanic ash exceeds roof structural load; complete grid, road, and water failure.',
      },
      {
        id: 'regional-tephra',
        label: 'Severe Regional Ash Blanket (>30 cm)',
        radiusKm: heavyAshRingKm,
        color: 'rgba(245, 158, 11, 0.14)',
        strokeColor: '#F59E0B',
        severity: 'moderate',
        description: 'Engines stall, respirators mandatory, agricultural land buried.',
      },
    ];

    const windStretch = Math.pow(jetSpeedKmh / 45, 0.6);
    const volScale = Math.pow(volRatio, 0.48);

    plumeContours = [
      {
        id: 'ash-100cm',
        label: 'Catastrophic Ashfall (>100 cm)',
        doseOrThicknessLabel: '> 100 cm tephra',
        lengthKm: +(520 * volScale * windStretch).toFixed(0),
        maxWidthKm: +(220 * volScale).toFixed(0),
        color: 'rgba(220, 38, 38, 0.30)',
        strokeColor: '#DC2626',
        baseDoseRadHr: 120,
      },
      {
        id: 'ash-30cm',
        label: 'Roof-Collapse Ashfall (>30 cm)',
        doseOrThicknessLabel: '30–100 cm tephra',
        lengthKm: +(1150 * volScale * windStretch).toFixed(0),
        maxWidthKm: +(480 * volScale).toFixed(0),
        color: 'rgba(249, 115, 22, 0.22)',
        strokeColor: '#F97316',
        baseDoseRadHr: 40,
      },
      {
        id: 'ash-10cm',
        label: 'Grid & Airway Failure (>10 cm)',
        doseOrThicknessLabel: '10–30 cm tephra',
        lengthKm: +(2100 * volScale * windStretch).toFixed(0),
        maxWidthKm: +(820 * volScale).toFixed(0),
        color: 'rgba(234, 179, 8, 0.14)',
        strokeColor: '#EAB308',
        baseDoseRadHr: 14,
      },
      {
        id: 'ash-1cm',
        label: 'Respiratory & Crop Ash (>1 cm)',
        doseOrThicknessLabel: '1–10 cm tephra',
        lengthKm: +(3400 * volScale * windStretch).toFixed(0),
        maxWidthKm: +(1300 * volScale).toFixed(0),
        color: 'rgba(148, 163, 184, 0.12)',
        strokeColor: '#94A3B8',
        baseDoseRadHr: 3,
      },
    ];

    strikes = [
      {
        id: site.id,
        label: site.name,
        lat: site.lat,
        lon: site.lon,
        yieldKt: Math.round(energyMegatons * 1000),
        burstType: 'surface',
        isPrimary: true,
        targetType: `VEI-${supervolcano.vei} Caldera`,
      },
    ];

    const distPrimary = haversineKm(groundZero, userPoint);
    if (distPrimary <= pyroKm) {
      ashThicknessCmAtUser = 450;
      overpressurePsiAtUser = 18;
    } else {
      const outer = plumeContours[plumeContours.length - 1];
      const evalPlume = evaluatePointInPlume(groundZero, userPoint, downwindBearingDeg, outer.lengthKm, outer.maxWidthKm);
      const radialAsh = distPrimary < heavyAshRingKm ? 140 * Math.exp(-distPrimary / (pyroKm * 1.4)) : 0;
      const plumeAsh = evalPlume.normalizedExposure > 0 ? 180 * evalPlume.normalizedExposure * Math.pow(volRatio, 0.4) : 0;
      ashThicknessCmAtUser = +(Math.max(radialAsh, plumeAsh)).toFixed(1);
    }
  }

  // Compute casualties across primary + secondary strikes
  const primaryCity = findNearestCity(groundZero).city;
  let totalDeaths = 0;
  let totalInjuries = 0;
  let totalDisplaced = 0;
  let totalAffected = 0;

  const baseCas = computeZoneCasualties(groundZero, primaryCity, blastZones, plumeContours, mode);
  totalDeaths += baseCas.deaths;
  totalInjuries += baseCas.injuries;
  totalDisplaced += baseCas.displaced;
  totalAffected += baseCas.affected;

  if (strikes.length > 1) {
    const baseYieldRef = Math.max(1, strikes[0]?.yieldKt ?? nuclear.yieldKt);
    for (const s of strikes.slice(1)) {
      const sc = findNearestCity({ lat: s.lat, lon: s.lon }).city;
      const ratio = Math.pow(s.yieldKt / baseYieldRef, 0.6);
      const mirvMul =
        effectiveScenario?.isGlobalAllOut && (s.warheadCount ?? 1) > 1
          ? Math.min(2.1, 1 + Math.log10(s.warheadCount ?? 1) * 0.48)
          : 1;
      const scaledZones = blastZones.map((z) => ({
        ...z,
        radiusKm: z.radiusKm * Math.cbrt(s.yieldKt / baseYieldRef),
      }));
      const scaledPlumes = plumeContours.map((p) => ({
        ...p,
        lengthKm: p.lengthKm * ratio,
        maxWidthKm: p.maxWidthKm * ratio,
      }));
      const c = computeZoneCasualties(
        { lat: s.lat, lon: s.lon },
        sc,
        scaledZones,
        scaledPlumes,
        'nuclear'
      );
      totalDeaths += Math.round(c.deaths * mirvMul);
      totalInjuries += Math.round(c.injuries * mirvMul);
      totalDisplaced += Math.round(c.displaced * mirvMul);
      totalAffected += Math.round(c.affected * mirvMul);
    }

    // Clamp planetary all-out immediate casualties to realistic published upper bounds (Toon/Robock/Xia & Plan A)
    if (effectiveScenario?.isGlobalAllOut) {
      totalDeaths = Math.max(360_000_000, Math.min(620_000_000, totalDeaths));
      totalInjuries = Math.max(320_000_000, Math.min(540_000_000, totalInjuries));
      totalAffected = Math.max(totalDeaths + totalInjuries + 900_000_000, Math.min(2_600_000_000, totalAffected));
      totalDisplaced = Math.max(0, totalAffected - totalDeaths);
    }
  }

  // Distance & bearing to user
  const distanceToGroundZeroKm = +haversineKm(groundZero, userPoint).toFixed(1);
  const bearingFromGroundZeroDeg = Math.round(initialBearingDeg(groundZero, userPoint));

  const shockwaveArrivalSec =
    distanceToGroundZeroKm <= (blastZones[blastZones.length - 1]?.radiusKm ?? 0) * 2.5
      ? Math.round((distanceToGroundZeroKm * 1000) / 343)
      : null;

  const falloutArrivalMin =
    (peakDoseRadHrAtUser > 0.5 || ashThicknessCmAtUser > 0.5) && distanceToGroundZeroKm > 2
      ? Math.round((distanceToGroundZeroKm / jetSpeedKmh) * 60)
      : null;

  // Determine survival status & safe-to-leave window
  let survivalStatus: SurvivalStatusLevel = 'outside-direct-zone';
  let survivalHeadline = 'Outside Immediate Lethal Zone';
  let survivalSummary =
    'Your coordinates lie clear of direct blast collapse and lethal downwind fallout tracks under current wind vectors. Monitor shifting upper-level winds and regional infrastructure disruptions.';
  let safeToExitHours = 0;
  let safeToExitLabel = 'Safe Now (Monitor Conditions)';
  let recommendedActionWindow = 'Maintain readiness; prepare 72-hour potable water and N95/P100 filtration.';

  const extremeRadius = blastZones.find((z) => z.severity === 'extreme')?.radiusKm ?? 0;
  const severeRadius = blastZones.find((z) => z.severity === 'severe')?.radiusKm ?? 0;

  if (distanceToGroundZeroKm <= Math.max(0.5, extremeRadius)) {
    survivalStatus = 'direct-impact';
    survivalHeadline = 'Direct Lethal Impact Zone';
    survivalSummary =
      mode === 'supervolcano'
        ? 'Inside the pyroclastic surge perimeter. Surface survival is not viable without prior evacuation before eruption onset.'
        : 'Inside the extreme blast/crater perimeter (>20 psi). Pre-impact evacuation or deep hardened subterranean shelter is required for survival.';
    safeToExitHours = 336;
    safeToExitLabel = 'Unsurvivable on Surface (14+ Days Hazard)';
    recommendedActionWindow = 'Evacuate immediately upon early warning; no surface shelter suffices.';
  } else if (distanceToGroundZeroKm <= severeRadius || peakDoseRadHrAtUser >= 50 || ashThicknessCmAtUser >= 25) {
    survivalStatus = 'shelter-immediately';
    survivalHeadline =
      mode === 'nuclear'
        ? 'Shelter Inside Immediately — Severe Fallout Risk'
        : mode === 'supervolcano'
        ? 'Shelter & Reinforce Roof — Heavy Ashfall'
        : 'Severe Structural Damage Zone';

    if (mode === 'nuclear' && peakDoseRadHrAtUser > 0) {
      // Solve R_1 * t^(-1.2) <= 0.5 rad/hr (emergency evacuation threshold)
      const hrs = Math.ceil(Math.pow(Math.max(1, peakDoseRadHrAtUser) / 0.5, 1 / 1.2));
      safeToExitHours = Math.max(24, Math.min(336, hrs));
      safeToExitLabel =
        safeToExitHours >= 72
          ? `T+${Math.round(safeToExitHours / 24)} Days (${safeToExitHours}h)`
          : `T+${safeToExitHours} Hours`;
      survivalSummary = `Peak H+1 dose rate estimated at ${peakDoseRadHrAtUser} rad/hr. Get inside dense concrete/basement shelter before fallout arrives${
        falloutArrivalMin ? ` (~${falloutArrivalMin} min)` : ''
      }. Radiation decays 90% every 7x time interval.`;
      recommendedActionWindow = `Remain sealed indoors until ${safeToExitLabel}, then evacuate crosswind toward ${bearingToCompass(
        (downwindBearingDeg + 90) % 360
      )} corridor.`;
    } else if (mode === 'supervolcano') {
      safeToExitHours = ashThicknessCmAtUser >= 80 ? 168 : 96;
      safeToExitLabel = `T+${Math.round(safeToExitHours / 24)} Days (Post-Ash Settling)`;
      survivalSummary = `Projected tephra depth of ${ashThicknessCmAtUser} cm threatens roof collapse and clogs vehicle air intakes. Seal windows, wear P100 masks, and clear roof loads safely.`;
      recommendedActionWindow = 'Shelter indoors during peak ashfall; avoid driving until ash stops falling.';
    } else {
      safeToExitHours = 24;
      safeToExitLabel = 'T+24 Hours (After Secondary Fires)';
      survivalSummary = `Estimated ${overpressurePsiAtUser} psi shockwave causes heavy structural failure. Duck and cover away from windows until airblast passes${
        shockwaveArrivalSec ? ` (${shockwaveArrivalSec}s)` : ''
      }, then exit unstable structures.`;
      recommendedActionWindow = 'Exit damaged structures once shockwave and falling debris subside.';
    }
  } else if (peakDoseRadHrAtUser >= 3 || ashThicknessCmAtUser >= 3 || overpressurePsiAtUser >= 1) {
    survivalStatus = 'evacuate-crosswind';
    survivalHeadline =
      mode === 'nuclear'
        ? 'Downwind Fallout Corridor — Shelter or Evacuate Crosswind'
        : mode === 'supervolcano'
        ? 'Moderate Ash Plume — Respiratory & Grid Hazard'
        : 'Shockwave & Flying Glass Perimeter';

    if (mode === 'nuclear' && peakDoseRadHrAtUser >= 3) {
      const hrs = Math.ceil(Math.pow(peakDoseRadHrAtUser / 0.5, 1 / 1.2));
      safeToExitHours = Math.max(12, Math.min(72, hrs));
      safeToExitLabel = `T+${safeToExitHours} Hours`;
      survivalSummary = `Moderate radioactive fallout (~${peakDoseRadHrAtUser} rad/hr at H+1) expected in ${
        falloutArrivalMin ?? 25
      } min. If you cannot clear the plume axis immediately, shelter indoors for ${safeToExitHours} hours.`;
      recommendedActionWindow = `Crosswind escape window before T+${falloutArrivalMin ?? 25} min, or shelter indoors until ${safeToExitLabel}.`;
    } else if (mode === 'supervolcano') {
      safeToExitHours = 48;
      safeToExitLabel = 'T+48 Hours (With N95/P100 Mask)';
      survivalSummary = `Expected tephra accumulation of ${ashThicknessCmAtUser} cm will disrupt power transformers, water filtration, and engines.`;
      recommendedActionWindow = 'Relocate crosswind before ash arrival or shelter with sealed HVAC.';
    } else {
      safeToExitHours = 6;
      safeToExitLabel = 'T+6 Hours (Inspect Hazards)';
      survivalSummary = `Shockwave (~${overpressurePsiAtUser} psi) will shatter windows and trigger debris hazards. Stay away from glass for ${
        shockwaveArrivalSec ?? 15
      } seconds after flash.`;
      recommendedActionWindow = 'Safe to relocate after shockwave and localized fires clear.';
    }
  } else if (tsunamiForecast && tsunamiForecast.arrivalMinutesAtUser !== null && (tsunamiForecast.userElevationRisk === 'extreme' || tsunamiForecast.userElevationRisk === 'high')) {
    survivalStatus = 'evacuate-crosswind';
    survivalHeadline = `Megatsunami Alert — Move to High Ground (${tsunamiForecast.coastalRunupHeightM} m Wave)`;
    survivalSummary = tsunamiForecast.summary;
    safeToExitHours = 24;
    safeToExitLabel = 'Evacuate Inland Immediately (T+24h Recede)';
    recommendedActionWindow = `Climb above ${Math.ceil(tsunamiForecast.coastalRunupHeightM * 1.5)} m elevation before T+${tsunamiForecast.arrivalMinutesAtUser} min.`;
  } else if (peakDoseRadHrAtUser > 0.2 || ashThicknessCmAtUser > 0.2 || strikes.length > 1) {
    survivalStatus = 'monitor-downwind';
    survivalHeadline = 'Peripheral Zone — Secondary & Wind-Shift Risk';
    survivalSummary =
      'Low immediate physical blast/fallout at your coordinates, but shifts in upper-atmosphere jet streams, power grid collapse, or multi-target escalation could change exposure rapidly.';
    safeToExitHours = 0;
    safeToExitLabel = 'Safe to Travel Now (Upwind Preferred)';
    recommendedActionWindow = 'Stock potable water, seal ventilation intakes, and monitor wind shifts.';
  }

  // Generate 7-10 Rule Decay / Clearance Timeline for Chart
  const timePoints = [1, 2, 6, 12, 24, 48, 72, 120, 168];
  let cumulative = 0;
  const decayTimeline: DecayPoint[] = timePoints.map((hr, idx) => {
    const prevHr = idx === 0 ? 0.5 : timePoints[idx - 1];
    const dose =
      mode === 'nuclear'
        ? +radiationAtHour(Math.max(0.2, peakDoseRadHrAtUser), hr).toFixed(2)
        : mode === 'supervolcano'
        ? +(Math.max(0.1, ashThicknessCmAtUser) * Math.exp(-hr / 42)).toFixed(2)
        : +(Math.max(0.1, ashThicknessCmAtUser + overpressurePsiAtUser * 0.5) * Math.exp(-hr / 18)).toFixed(2);
    cumulative += dose * (hr - prevHr) * 0.6;
    return {
      hours: hr,
      label: hr < 24 ? `T+${hr}h` : `T+${Math.round(hr / 24)}d`,
      doseRadHr: dose,
      cumulativeDoseRad: +cumulative.toFixed(1),
    };
  });

  const outerHazardRadius = blastZones[blastZones.length - 1]?.radiusKm ?? 20;
  const maxPlumeLength = plumeContours[plumeContours.length - 1]?.lengthKm ?? 0;

  const { evacuationAzimuthDeg, waypoints, refuges } = buildEvacuationAndRefuges(
    userPoint,
    groundZero,
    downwindBearingDeg,
    nearestCity,
    outerHazardRadius,
    maxPlumeLength,
    strikes,
    plumeContours
  );

  return {
    mode,
    groundZero,
    groundZeroLabel,
    userPoint,
    distanceToGroundZeroKm,
    bearingFromGroundZeroDeg,
    downwindBearingDeg,
    strikes,
    responseStrikes,
    aggressorOrigin,
    defenderOrigin,
    activeHostileScenario: effectiveScenario,
    blastZones,
    plumeContours,
    tsunamiForecast,
    estimatedDeaths: totalDeaths,
    estimatedInjuries: totalInjuries,
    estimatedDisplaced: totalDisplaced,
    affectedPopulation: totalAffected,
    survivalStatus,
    survivalHeadline,
    survivalSummary,
    shockwaveArrivalSec,
    falloutArrivalMin,
    peakDoseRadHrAtUser,
    currentDoseRadHrAtUser,
    ashThicknessCmAtUser,
    overpressurePsiAtUser,
    seismicMagnitude,
    globalCoolingC,
    craterDiameterKm,
    energyMegatons,
    safeToExitHours,
    safeToExitLabel,
    recommendedActionWindow,
    decayTimeline,
    evacuationAzimuthDeg,
    evacuationWaypoints: waypoints,
    refuges,
  };
}
