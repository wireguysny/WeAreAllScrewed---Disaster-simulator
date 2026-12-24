export type CatastropheMode = 'nuclear' | 'meteor' | 'supervolcano';

export type NuclearScenarioId =
  | 'nearest-city'
  | 'direct-local'
  | 'counterforce'
  | 'full-exchange'
  | 'tactical-escalation';

export type BurstType = 'surface' | 'airburst';

export type MeteorComposition = 'ice' | 'porous-rock' | 'dense-rock' | 'iron';

export type TargetAnchor = 'nearest-city' | 'user-location' | 'custom-pin';

export interface GeoPoint {
  lat: number;
  lon: number;
}

export interface GlobalCity {
  id: string;
  name: string;
  countryCode: string;
  countryName: string;
  region: string;
  lat: number;
  lon: number;
  metroPop: number;
  urbanDensity: number; // people per km^2 in urban core
  elevationM: number;
  strategicRole: 'capital' | 'military' | 'metro' | 'port';
  nearbyRefuges: string[];
}

export interface CountryDoctrine {
  countryCode: string;
  countryName: string;
  nuclearStatus:
    | 'Nuclear Weapons State'
    | 'NATO Nuclear Umbrella'
    | 'Extended Nuclear Deterrence'
    | 'Nuclear-Weapon-Free Zone'
    | 'Non-Nuclear State';
  doctrineName: string;
  publishedPosture: string;
  suspectedResponse: string;
  retaliationWindow: string;
  civilDefenseSystem: string;
  likelyTargetProfile: string[];
  counterforceWarheadKt: number;
  exchangeYieldKt: number;
}

export interface SupervolcanoSite {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  vei: number;
  ashVolumeKm3: number;
  lastMajorEruption: string;
  pyroclasticRadiusKm: number;
  notes: string;
}

export interface WindVector {
  surfaceSpeedKmh: number;
  surfaceDirDeg: number; // meteorological: direction wind blows FROM (0=N, 90=E, 180=S, 270=W)
  jetSpeedKmh: number;
  jetDirDeg: number; // upper altitude fallout/ash transport wind FROM
  source: 'live-open-meteo' | 'cached-live' | 'offline-climatology' | 'manual-override';
  updatedAt: string;
  bytesUsed: number;
}

export interface RegionalWindNode {
  lat: number;
  lon: number;
  surfaceSpeedKmh: number;
  surfaceDirDeg: number;
  jetSpeedKmh: number;
  jetDirDeg: number; // meteorological FROM bearing (0..359)
}

export interface NuclearConfig {
  scenarioId: NuclearScenarioId;
  yieldKt: number;
  burstType: BurstType;
  targetAnchor: TargetAnchor;
}

export interface MeteorConfig {
  presetId: string;
  diameterM: number;
  velocityKmS: number;
  angleDeg: number;
  composition: MeteorComposition;
  targetAnchor: TargetAnchor;
}

export interface SupervolcanoConfig {
  siteId: string;
  vei: number;
  ashVolumeKm3: number;
}

export interface BlastZone {
  id: string;
  label: string;
  radiusKm: number;
  color: string;
  strokeColor: string;
  severity: 'extreme' | 'severe' | 'moderate' | 'light';
  description: string;
}

export interface FalloutPlumeContour {
  id: string;
  label: string;
  doseOrThicknessLabel: string;
  lengthKm: number; // downwind length from ground zero
  maxWidthKm: number; // crosswind width
  color: string;
  strokeColor: string;
  baseDoseRadHr: number; // 1-hour reference dose rate (for nuclear) or ash cm (for volcano)
}

export interface StrikeNode {
  id: string;
  label: string;
  lat: number;
  lon: number;
  yieldKt: number;
  burstType: BurstType;
  isPrimary: boolean;
  targetType: string;
  downwindBearingDeg?: number;
  windSpeedKmh?: number;
  warheadCount?: number;
  wave?: 1 | 2 | 3 | 4;
  launchHr?: number;
  detonationHr?: number;
}

export type NuclearFactionId =
  | 'us-nato'
  | 'russia'
  | 'china'
  | 'uk-france'
  | 'india'
  | 'pakistan'
  | 'israel'
  | 'dprk'
  | 'iran-coalition';

export interface GlobalExchangeArc {
  id: string;
  from: GeoPoint;
  to: GeoPoint;
  faction: NuclearFactionId;
  wave: 1 | 2 | 3 | 4;
  label: string;
  deliverySystem: string;
  warheads: number;
  yieldKt: number;
}

export interface GlobalExchangePhase {
  wave: 1 | 2 | 3 | 4;
  window: string;
  title: string;
  summary: string;
  warheadsCommitted: number;
  actors: string;
}

export interface GlobalEventMeta {
  totalWarheadsDeployed: number;
  totalMegatons: number;
  sootTg: number;
  nuclearWinterFamineRisk: string;
  participatingPowers: Array<{
    name: string;
    arsenalCommitted: string;
    primaryAssets: string;
    faction: NuclearFactionId;
  }>;
  phases: GlobalExchangePhase[];
  sourcesSummary: string;
}

export interface ResponseNode {
  id: string;
  label: string;
  country: string;
  lat: number;
  lon: number;
  yieldKt: number;
  deliverySystem: string;
  targetType: string;
}

export interface HostileAttackScenario {
  id: string;
  countryCode: string;
  title: string;
  aggressorName: string;
  aggressorOrigin: GeoPoint;
  defenderOrigin: GeoPoint;
  likelihoodLabel: string;
  triggerSummary: string;
  incomingTargets: Array<{
    id: string;
    label: string;
    lat: number;
    lon: number;
    yieldKt: number;
    burstType: BurstType;
    targetType: string;
  }>;
  responseHeadline: string;
  responseTimeline: string;
  responseDescription: string;
  responseTargets: ResponseNode[];
  globalCoolingC: number;
  isGlobalAllOut?: boolean;
  exchangeArcs?: GlobalExchangeArc[];
  globalEventMeta?: GlobalEventMeta;
}

export interface DecayPoint {
  hours: number;
  label: string;
  doseRadHr: number; // or ash concentration index
  cumulativeDoseRad: number;
}

export interface RefugeRecommendation {
  id: string;
  name: string;
  kind: 'Upwind Regional Town' | 'Elevated Terrain Corridor' | 'Subsurface / Hardened Refuge' | 'Rural Safe Sector';
  lat: number;
  lon: number;
  distanceKm: number;
  bearingDeg: number;
  compass: string;
  driveMinutes: number;
  walkHours: number;
  safetyScore: number;
  rationale: string;
}

export type SurvivalStatusLevel =
  | 'direct-impact'
  | 'shelter-immediately'
  | 'evacuate-crosswind'
  | 'monitor-downwind'
  | 'outside-direct-zone';

export type ShelterType =
  | 'outdoors'
  | 'wood-house'
  | 'wood-basement'
  | 'brick-apartment'
  | 'concrete-core'
  | 'subway-bunker';

export interface TsunamiForecast {
  isOceanImpact: boolean;
  cavityRadiusKm: number;
  deepWaterHeightM: number;
  coastalRunupHeightM: number;
  waveSpeedKmh: number;
  arrivalMinutesAtUser: number | null;
  inundationDistanceKm: number;
  maxThreatRadiusKm: number;
  userElevationRisk: 'extreme' | 'high' | 'moderate' | 'low';
  summary: string;
}

export interface SimulationResult {
  mode: CatastropheMode;
  groundZero: GeoPoint;
  groundZeroLabel: string;
  userPoint: GeoPoint;
  distanceToGroundZeroKm: number;
  bearingFromGroundZeroDeg: number;
  downwindBearingDeg: number; // direction plume moves TOWARD
  strikes: StrikeNode[];
  responseStrikes: ResponseNode[];
  aggressorOrigin: GeoPoint | null;
  defenderOrigin: GeoPoint | null;
  activeHostileScenario: HostileAttackScenario | null;
  blastZones: BlastZone[];
  plumeContours: FalloutPlumeContour[];
  tsunamiForecast: TsunamiForecast | null;
  // Casualty forecasts
  estimatedDeaths: number;
  estimatedInjuries: number;
  estimatedDisplaced: number;
  affectedPopulation: number;
  // User location specific impact
  survivalStatus: SurvivalStatusLevel;
  survivalHeadline: string;
  survivalSummary: string;
  shockwaveArrivalSec: number | null;
  falloutArrivalMin: number | null;
  peakDoseRadHrAtUser: number; // rad/hr at H+1 or peak arrival
  currentDoseRadHrAtUser: number; // at selected elapsedHours
  ashThicknessCmAtUser: number;
  overpressurePsiAtUser: number;
  seismicMagnitude: number | null;
  globalCoolingC: number | null;
  craterDiameterKm: number | null;
  energyMegatons: number;
  // Safe-to-leave forecast
  safeToExitHours: number;
  safeToExitLabel: string;
  recommendedActionWindow: string;
  decayTimeline: DecayPoint[];
  // Evacuation route & shelters
  evacuationAzimuthDeg: number;
  evacuationWaypoints: GeoPoint[];
  refuges: RefugeRecommendation[];
}
