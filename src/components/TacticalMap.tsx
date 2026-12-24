import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  geoCircle,
  geoGraticule10,
  geoInterpolate,
  geoMercator,
  geoOrthographic,
  geoPath,
} from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas50m from 'world-atlas/countries-50m.json';
import {
  Crosshair,
  Globe,
  Layers,
  Map as MapIcon,
  MapPin,
  Minus,
  Navigation,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Satellite,
  Target,
} from 'lucide-react';
import {
  GeoPoint,
  NuclearFactionId,
  RegionalWindNode,
  SimulationResult,
  WindVector,
} from '../types/simulation';
import { GLOBAL_CITIES, SUPERVOLCANO_SITES } from '../data/globalData';
import {
  bearingToCompass,
  buildPlumePolygon,
  destinationPoint,
  haversineKm,
} from '../engine/physics';
import { sampleWindFieldAtPoint } from '../services/windService';

const FACTION_ARC_COLORS: Record<NuclearFactionId, { base: string; head: string }> = {
  'us-nato': { base: 'rgba(34, 211, 238, 0.52)', head: '#A5F3FC' },
  'uk-france': { base: 'rgba(96, 165, 250, 0.56)', head: '#BFDBFE' },
  russia: { base: 'rgba(239, 68, 68, 0.56)', head: '#FCA5A5' },
  china: { base: 'rgba(245, 158, 11, 0.56)', head: '#FDE68A' },
  dprk: { base: 'rgba(249, 115, 22, 0.62)', head: '#FED7AA' },
  india: { base: 'rgba(167, 139, 250, 0.62)', head: '#DDD6FE' },
  pakistan: { base: 'rgba(244, 63, 94, 0.62)', head: '#FECDD3' },
  israel: { base: 'rgba(250, 204, 21, 0.64)', head: '#FEF08A' },
  'iran-coalition': { base: 'rgba(52, 211, 153, 0.58)', head: '#A7F3D0' },
};

interface TacticalMapProps {
  result: SimulationResult;
  wind: WindVector;
  regionalWindField?: RegionalWindNode[];
  elapsedHours: number;
  lowDataMode?: boolean;
  isOnline?: boolean;
  onElapsedHoursChange?: (hrs: number) => void;
  onSetUserPoint: (pt: GeoPoint) => void;
  onSetCustomGroundZero: (pt: GeoPoint) => void;
  onMapPanRegion?: (center: GeoPoint) => void;
  mapFocusTrigger: {
    point: GeoPoint;
    zoom: number;
    nonce: number;
    forceProjection?: '2d' | '3d';
    fitWorld?: boolean;
    autoPlay?: boolean;
  } | null;
}

type MapClickMode = 'pan' | 'set-user' | 'set-target';
type ProjectionMode = '2d' | '3d';
type BaseMapStyle = 'vector' | 'satellite';

interface WindParticle {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  speedMul: number;
}

interface PlumeEmber {
  u: number;
  v: number;
  speed: number;
  size: number;
}

const EARTH_DEG_PER_KM = 1 / 111.32;

function isFinitePoint(pt: [number, number] | null): pt is [number, number] {
  return (
    pt !== null &&
    Number.isFinite(pt[0]) &&
    Number.isFinite(pt[1]) &&
    Math.abs(pt[0]) < 1e6 &&
    Math.abs(pt[1]) < 1e6
  );
}

function lonToTileX(lon: number, z: number): number {
  const clamped = Math.max(-179.99, Math.min(179.99, lon));
  return Math.floor(((clamped + 180) / 360) * Math.pow(2, z));
}

function latToTileY(lat: number, z: number): number {
  const clamped = Math.max(-85.05, Math.min(85.05, lat));
  const rad = (clamped * Math.PI) / 180;
  return Math.floor(
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) *
      Math.pow(2, z)
  );
}

function tileXToLon(x: number, z: number): number {
  return (x / Math.pow(2, z)) * 360 - 180;
}

function tileYToLat(y: number, z: number): number {
  const n = Math.PI - (2 * Math.PI * y) / Math.pow(2, z);
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

function getTileUrl(_style: BaseMapStyle, z: number, x: number, y: number): string {
  const n = Math.pow(2, z);
  const wx = ((x % n) + n) % n;
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${wx}`;
}

// Procedural deep-space starfield for 3D orbital globe backdrop
const STARFIELD = Array.from({ length: 130 }, (_, i) => ({
  xf: ((i * 7919 + 101) % 1000) / 1000,
  yf: ((i * 6271 + 313) % 1000) / 1000,
  r: i % 9 === 0 ? 1.5 : i % 3 === 0 ? 1.0 : 0.65,
  a: 0.25 + ((i * 37) % 60) / 100,
}));

export const TacticalMap: React.FC<TacticalMapProps> = ({
  result,
  wind,
  regionalWindField = [],
  elapsedHours,
  lowDataMode = false,
  isOnline = true,
  onElapsedHoursChange,
  onSetUserPoint,
  onSetCustomGroundZero,
  onMapPanRegion,
  mapFocusTrigger,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [size, setSize] = useState({ width: 900, height: 560 });
  const [center, setCenter] = useState<GeoPoint>(result.groundZero);
  const [zoom, setZoom] = useState<number>(6.2);
  const [clickMode, setClickMode] = useState<MapClickMode>('pan');
  const [projectionMode, setProjectionMode] = useState<ProjectionMode>('2d');
  // Default to zero-error high-res 50m Offline Vector with Bathymetry + City Lights; Satellite is 1-click opt-in
  const [baseStyle, setBaseStyle] = useState<BaseMapStyle>('vector');

  const [showBlast, setShowBlast] = useState(true);
  const [showPlume, setShowPlume] = useState(true);
  const [showWind, setShowWind] = useState(true);
  const [showEvac, setShowEvac] = useState(true);
  const [showTrajectories, setShowTrajectories] = useState(true);
  const [animateMotion, setAnimateMotion] = useState(true);
  const [showLayerMenu, setShowLayerMenu] = useState(false);

  // 72-Hour Continuous Timeline Playback State
  const MAX_TIMELINE_HOURS = 72;
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 2 | 4>(1);
  const simTimeRef = useRef<number>(Math.min(MAX_TIMELINE_HOURS, Math.max(0, elapsedHours)));
  const [simTimeDisplay, setSimTimeDisplay] = useState<number>(
    Math.min(MAX_TIMELINE_HOURS, Math.max(0, elapsedHours))
  );
  const lastReportedHourRef = useRef<number>(Math.max(1, Math.round(elapsedHours)));
  const lastAutoPlayNonceRef = useRef<number>(0);
  const [scrubNonce, setScrubNonce] = useState<number>(0);

  const [hoverProbe, setHoverProbe] = useState<{
    lat: number;
    lon: number;
    distKm: number;
  } | null>(null);

  // Bounded in-memory raster tile cache (only used when user explicitly selects Satellite)
  const tileCacheRef = useRef<Map<string, HTMLImageElement | 'loading' | 'error'>>(new Map());

  const activeBaseStyle: BaseMapStyle =
    projectionMode === '3d' || lowDataMode || !isOnline ? 'vector' : baseStyle;

  // Decode high-resolution 50m offline TopoJSON once
  const worldGeo = useMemo(() => {
    const topo = worldAtlas50m as unknown as Topology<{
      countries: GeometryCollection;
      land: GeometryCollection;
    }>;
    const land = feature(topo, topo.objects.land);
    const borders = mesh(topo, topo.objects.countries, (a, b) => a !== b);
    const graticule = geoGraticule10();
    return { land, borders, graticule };
  }, []);

  // Respond to external focus requests (including full-world 2D reset & scenario auto-play)
  useEffect(() => {
    if (mapFocusTrigger) {
      if (mapFocusTrigger.forceProjection) {
        setProjectionMode(mapFocusTrigger.forceProjection);
      }
      if (mapFocusTrigger.fitWorld) {
        setBaseStyle('vector');
        setCenter({ lat: 20, lon: 12 });
        const baseScale = Math.max(60, Math.min(size.width, size.height) * 0.28);
        const worldScale = Math.min(
          (size.width / (2 * Math.PI)) * 0.96,
          (size.height / Math.PI) * 0.86
        );
        const fitZoom = Math.max(0.55, Math.min(1.6, worldScale / baseScale));
        setZoom(fitZoom);
      } else {
        setCenter(mapFocusTrigger.point);
        setZoom(mapFocusTrigger.zoom);
      }

      if (
        mapFocusTrigger.autoPlay &&
        mapFocusTrigger.nonce !== lastAutoPlayNonceRef.current
      ) {
        lastAutoPlayNonceRef.current = mapFocusTrigger.nonce;
        simTimeRef.current = 0;
        setSimTimeDisplay(0);
        lastReportedHourRef.current = 1;
        onElapsedHoursChange?.(1);
        setIsPlaying(true);
      }
    }
  }, [mapFocusTrigger, size.width, size.height, onElapsedHoursChange]);

  // Debounce viewport region changes so panning to another continent refreshes the live regional wind field
  useEffect(() => {
    if (!onMapPanRegion) return;
    const timer = window.setTimeout(() => {
      onMapPanRegion({ lat: +center.lat.toFixed(2), lon: +center.lon.toFixed(2) });
    }, 550);
    return () => window.clearTimeout(timer);
  }, [center.lat, center.lon, onMapPanRegion]);

  // Measure responsive container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 50 && height > 50) {
          setSize({ width: Math.floor(width), height: Math.floor(height) });
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build active projection (2D Mercator OR 3D Orthographic Globe)
  const projection = useMemo(() => {
    if (projectionMode === '3d') {
      const baseRadius = Math.max(80, Math.min(size.width, size.height) * 0.43);
      const globeScale = baseRadius * Math.max(0.85, Math.min(4.8, 0.72 + zoom * 0.24));
      return geoOrthographic()
        .scale(globeScale)
        .translate([size.width / 2, size.height / 2])
        .rotate([-center.lon, -center.lat, 0])
        .clipAngle(90);
    }
    const baseScale = Math.max(60, Math.min(size.width, size.height) * 0.28);
    const scale = baseScale * zoom;
    const proj = geoMercator().scale(scale).translate([size.width / 2, size.height / 2]);
    const projectedCenter = proj([center.lon, center.lat]);
    if (isFinitePoint(projectedCenter)) {
      proj.translate([
        size.width - projectedCenter[0],
        size.height - projectedCenter[1],
      ]);
    }
    return proj;
  }, [projectionMode, size.width, size.height, center.lat, center.lon, zoom]);

  // Pre-render the static 50m vector geography, bathymetry glow & NASA Black Marble city lights onto an offscreen canvas
  // This avoids re-projecting 50,000+ vertices 60 times/sec while making the map ultra crisp!
  useEffect(() => {
    if (!baseCanvasRef.current) {
      baseCanvasRef.current = document.createElement('canvas');
    }
    const off = baseCanvasRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    off.width = Math.max(1, size.width * dpr);
    off.height = Math.max(1, size.height * dpr);
    const bctx = off.getContext('2d');
    if (!bctx) return;

    bctx.save();
    bctx.scale(dpr, dpr);
    const path = geoPath(projection, bctx);

    if (projectionMode === '3d') {
      const spaceGrad = bctx.createRadialGradient(
        size.width * 0.5,
        size.height * 0.5,
        40,
        size.width * 0.5,
        size.height * 0.5,
        Math.max(size.width, size.height) * 0.72
      );
      spaceGrad.addColorStop(0, '#071326');
      spaceGrad.addColorStop(0.55, '#040710');
      spaceGrad.addColorStop(1, '#020308');
      bctx.fillStyle = spaceGrad;
      bctx.fillRect(0, 0, size.width, size.height);

      for (const s of STARFIELD) {
        bctx.fillStyle = `rgba(226, 232, 240, ${s.a.toFixed(2)})`;
        bctx.fillRect(s.xf * size.width, s.yf * size.height, s.r, s.r);
      }

      const r = Math.max(40, projection.scale());
      const cx = size.width / 2;
      const cy = size.height / 2;

      const atmo = bctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 1.14);
      atmo.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
      atmo.addColorStop(0.45, 'rgba(14, 165, 233, 0.14)');
      atmo.addColorStop(1, 'rgba(14, 165, 233, 0)');
      bctx.fillStyle = atmo;
      bctx.beginPath();
      bctx.arc(cx, cy, r * 1.14, 0, Math.PI * 2);
      bctx.fill();

      const oceanGrad = bctx.createRadialGradient(
        cx - r * 0.28,
        cy - r * 0.28,
        r * 0.1,
        cx,
        cy,
        r
      );
      oceanGrad.addColorStop(0, '#0F294A');
      oceanGrad.addColorStop(0.55, '#07162E');
      oceanGrad.addColorStop(1, '#030914');
      bctx.beginPath();
      path({ type: 'Sphere' });
      bctx.fillStyle = oceanGrad;
      bctx.fill();
      bctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      bctx.lineWidth = 1.25;
      bctx.stroke();

      bctx.beginPath();
      path({ type: 'Sphere' });
      bctx.clip();
    } else {
      const ocean2d = bctx.createRadialGradient(
        size.width * 0.5,
        size.height * 0.48,
        30,
        size.width * 0.5,
        size.height * 0.5,
        Math.max(size.width, size.height) * 0.78
      );
      ocean2d.addColorStop(0, '#0A1C34');
      ocean2d.addColorStop(0.65, '#061121');
      ocean2d.addColorStop(1, '#040811');
      bctx.fillStyle = ocean2d;
      bctx.fillRect(0, 0, size.width, size.height);
    }

    // Graticule lines
    bctx.beginPath();
    path(worldGeo.graticule);
    bctx.strokeStyle =
      projectionMode === '3d'
        ? 'rgba(56, 189, 248, 0.16)'
        : 'rgba(56, 189, 248, 0.12)';
    bctx.lineWidth = 0.65;
    bctx.stroke();

    // Bathymetric continental shelf glow around 50m coastlines
    bctx.beginPath();
    path(worldGeo.land);
    bctx.lineJoin = 'round';
    bctx.strokeStyle = 'rgba(14, 165, 233, 0.16)';
    bctx.lineWidth = projectionMode === '3d' ? 5 : 7;
    bctx.stroke();
    bctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    bctx.lineWidth = 2.4;
    bctx.stroke();

    // Rich dark-emerald-slate landmass gradient
    const landGrad = bctx.createLinearGradient(0, 0, size.width, size.height);
    landGrad.addColorStop(0, '#192942');
    landGrad.addColorStop(0.5, '#132035');
    landGrad.addColorStop(1, '#0E1729');
    bctx.fillStyle = landGrad;
    bctx.fill();

    // Illuminated coastline edge
    bctx.strokeStyle = 'rgba(103, 185, 235, 0.52)';
    bctx.lineWidth = 0.95;
    bctx.stroke();

    // Subtle topographic hatch clipped inside land (gives crisp radar terrain texture)
    if (projectionMode === '2d' && activeBaseStyle === 'vector') {
      bctx.save();
      bctx.beginPath();
      path(worldGeo.land);
      bctx.clip();
      bctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
      bctx.lineWidth = 1;
      for (let x = -size.height; x < size.width + size.height; x += 28) {
        bctx.beginPath();
        bctx.moveTo(x, 0);
        bctx.lineTo(x + size.height * 0.5, size.height);
        bctx.stroke();
      }
      bctx.restore();
    }

    // 50m Country borders
    bctx.beginPath();
    path(worldGeo.borders);
    bctx.strokeStyle = 'rgba(88, 126, 171, 0.48)';
    bctx.lineWidth = 0.75;
    bctx.stroke();

    // NASA Black Marble City Night-Light Blooms
    if (activeBaseStyle === 'vector') {
      for (const city of GLOBAL_CITIES) {
        const xy = projection([city.lon, city.lat]);
        if (
          !isFinitePoint(xy) ||
          xy[0] < -20 ||
          xy[0] > size.width + 20 ||
          xy[1] < -20 ||
          xy[1] > size.height + 20
        ) {
          continue;
        }
        const popScale = Math.min(1, Math.sqrt(city.metroPop / 22_000_000));
        const glowR = Math.max(3, (5 + popScale * 13) * (projectionMode === '3d' ? 0.85 : 1));
        const cg = bctx.createRadialGradient(xy[0], xy[1], 0.5, xy[0], xy[1], glowR);
        cg.addColorStop(0, `rgba(254, 240, 138, ${(0.62 + popScale * 0.3).toFixed(2)})`);
        cg.addColorStop(0.42, `rgba(245, 158, 11, ${(0.26 + popScale * 0.18).toFixed(2)})`);
        cg.addColorStop(1, 'rgba(245, 158, 11, 0)');
        bctx.fillStyle = cg;
        bctx.beginPath();
        bctx.arc(xy[0], xy[1], glowR, 0, Math.PI * 2);
        bctx.fill();
      }
    }

    bctx.restore();
  }, [size, projection, projectionMode, activeBaseStyle, worldGeo]);

  // Sync external elapsedHours updates when not actively playing
  useEffect(() => {
    if (!isPlaying && Math.abs(elapsedHours - lastReportedHourRef.current) >= 1) {
      const clamped = Math.min(MAX_TIMELINE_HOURS, Math.max(0, elapsedHours));
      simTimeRef.current = clamped;
      setSimTimeDisplay(clamped);
      lastReportedHourRef.current = Math.max(1, Math.round(clamped));
    }
  }, [elapsedHours, isPlaying]);

  // Wind particles & plume embers
  const particlesRef = useRef<WindParticle[]>([]);
  const embersRef = useRef<PlumeEmber[]>([]);
  useEffect(() => {
    const count = 120;
    const arr: WindParticle[] = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * size.width,
        y: Math.random() * size.height,
        age: Math.random() * 60,
        maxAge: 52 + Math.random() * 58,
        speedMul: 0.65 + Math.random() * 0.7,
      });
    }
    particlesRef.current = arr;

    if (embersRef.current.length === 0) {
      const embers: PlumeEmber[] = [];
      for (let i = 0; i < 42; i++) {
        embers.push({
          u: Math.random(),
          v: (Math.random() * 2 - 1) * 0.78,
          speed: 0.0022 + Math.random() * 0.003,
          size: 1.1 + Math.random() * 1.4,
        });
      }
      embersRef.current = embers;
    }
  }, [size.width, size.height]);

  // 72-Hour Continuous Two-Stage Unfolding Playback Clock
  // Stage 1 (0–2.2h): slow dramatic cadence so missile arcs, sequential waves, flashes & blast rings unfold legibly
  // Stage 2 (2.2–72h): smooth accelerated drift so 72 hours of fallout landing & 7-10 radiation decay play out visibly
  useEffect(() => {
    if (!isPlaying) return;
    let frameId = 0;
    let lastTime = performance.now();
    let lastUiSync = lastTime;
    const isMultiWave = result.strikes.length > 1 || Boolean(result.activeHostileScenario);

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const cur = simTimeRef.current;
      let rateHrPerSec: number;
      if (isMultiWave) {
        if (cur < 0.5) rateHrPerSec = 0.11;
        else if (cur < 2.2) rateHrPerSec = 0.26;
        else if (cur < 12) rateHrPerSec = 1.9;
        else rateHrPerSec = 4.6;
      } else {
        if (cur < 0.25) rateHrPerSec = 0.065;
        else if (cur < 2.0) rateHrPerSec = 0.55;
        else if (cur < 12) rateHrPerSec = 2.2;
        else rateHrPerSec = 5.0;
      }

      const next = Math.min(MAX_TIMELINE_HOURS, cur + dt * rateHrPerSec * playbackSpeed);
      simTimeRef.current = next;

      // Throttle React HUD state updates to ~12 Hz while canvas renders smoothly at 60 fps
      if (now - lastUiSync >= 80 || next >= MAX_TIMELINE_HOURS) {
        lastUiSync = now;
        setSimTimeDisplay(next);
        const reportedHr = Math.max(1, Math.round(next));
        if (reportedHr !== lastReportedHourRef.current) {
          lastReportedHourRef.current = reportedHr;
          onElapsedHoursChange?.(reportedHr);
        }
      }

      if (next >= MAX_TIMELINE_HOURS) {
        setIsPlaying(false);
        return;
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [isPlaying, playbackSpeed, result.strikes.length, result.activeHostileScenario, onElapsedHoursChange]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (simTimeRef.current >= MAX_TIMELINE_HOURS - 0.1 || simTimeRef.current === 6) {
        simTimeRef.current = 0;
        setSimTimeDisplay(0);
        lastReportedHourRef.current = 1;
        onElapsedHoursChange?.(1);
      }
      setIsPlaying(true);
    }
  };

  const handleResetPlayback = () => {
    setIsPlaying(false);
    simTimeRef.current = 0;
    setSimTimeDisplay(0);
    setScrubNonce((n) => n + 1);
    lastReportedHourRef.current = 1;
    onElapsedHoursChange?.(1);
  };

  const handleScrubTime = (nextHours: number) => {
    const clamped = Math.max(0, Math.min(MAX_TIMELINE_HOURS, nextHours));
    simTimeRef.current = clamped;
    setSimTimeDisplay(clamped);
    setScrubNonce((n) => n + 1);
    const reportedHr = Math.max(1, Math.round(clamped));
    if (reportedHr !== lastReportedHourRef.current) {
      lastReportedHourRef.current = reportedHr;
      onElapsedHoursChange?.(reportedHr);
    }
  };

  const formatSimClock = (hrs: number): string => {
    if (hrs < 1) {
      return `T+${Math.round(hrs * 60)}m`;
    }
    if (hrs < 24) {
      const h = Math.floor(hrs);
      const m = Math.floor((hrs - h) * 60);
      return `T+${h}h ${String(m).padStart(2, '0')}m`;
    }
    return `T+${Math.floor(hrs)}h (${(hrs / 24).toFixed(1)}d)`;
  };

  const timelinePhaseInfo = useMemo(() => {
    const t = simTimeDisplay;
    const isGlobal = Boolean(result.activeHostileScenario?.isGlobalAllOut);
    const isHostile = Boolean(result.activeHostileScenario);
    const detonatedCount = result.strikes.filter((s) => t >= (s.detonationHr ?? 0.02)).length;
    const decayPct =
      t < 1
        ? 100
        : Math.max(0.4, Math.min(100, Math.pow(Math.max(1, t), -1.2) * 100));
    const maxWind = Math.max(24, wind.jetSpeedKmh);
    const estReachKm =
      detonatedCount === 0
        ? 0
        : Math.round(Math.min(3400, Math.max(0, t - 0.1) * maxWind * 0.62));

    let phaseLabel = '72H FALLOUT FOOTPRINT COMPLETE';
    if (isGlobal) {
      if (t < 0.02) phaseLabel = 'DEFCON 1 · GLOBAL LAUNCH WARNING';
      else if (t < 0.26) phaseLabel = 'WAVE 1 · NATO–RUSSIA OPENING SALVO';
      else if (t < 0.72) phaseLabel = 'WAVE 2 · FULL STRATEGIC TRIAD EXCHANGE';
      else if (t < 1.32) phaseLabel = 'WAVE 3 · INDO-PACIFIC, CHINA & DPRK';
      else if (t < 2.05) phaseLabel = 'WAVE 4 · SOUTH ASIA & MIDDLE EAST CASCADE';
      else if (t < 24) phaseLabel = 'DAY 1 · CONTINENTAL FALLOUT PLUMES DRIFTING';
      else if (t < 48) phaseLabel = 'DAY 2 · HEMISPHERIC FALLOUT LANDING';
      else phaseLabel = 'DAY 3 (72H) · FALLOUT FOOTPRINT & NUCLEAR WINTER';
    } else if (isHostile) {
      if (t < 0.02) phaseLabel = 'EARLY WARNING · INCOMING SALVO';
      else if (t < 0.45) phaseLabel = 'INCOMING IMPACTS & BLAST EXPANSION';
      else if (t < 1.1) phaseLabel = 'RETALIATORY LAUNCH & INITIAL FALLOUT';
      else if (t < 24) phaseLabel = 'DAY 1 · HEAVY FALLOUT LANDING DOWNWIND';
      else if (t < 48) phaseLabel = 'DAY 2 · REGIONAL FALLOUT DEPOSITION';
      else phaseLabel = 'DAY 3 (72H) · EXTENDED FALLOUT FOOTPRINT';
    } else {
      if (t < 0.02) phaseLabel = 'PRE-IMPACT · COUNTDOWN';
      else if (t < 0.2) phaseLabel = 'DETONATION FLASH & BLAST RINGS EXPANDING';
      else if (t < 6) phaseLabel = 'MUSHROOM CLOUD & LETHAL CORE FALLOUT';
      else if (t < 24) phaseLabel = 'DAY 1 · DOWNWIND FALLOUT / ASH LANDING';
      else if (t < 48) phaseLabel = 'DAY 2 · LONG-RANGE FALLOUT DEPOSITION';
      else phaseLabel = 'DAY 3 (72H) · 72-HOUR FALLOUT FOOTPRINT';
    }

    return { detonatedCount, totalStrikes: result.strikes.length, decayPct, estReachKm, phaseLabel };
  }, [simTimeDisplay, result.activeHostileScenario, result.strikes, wind.jetSpeedKmh]);

  // Dynamic Scale Bar Calculation (2D Mode)
  const scaleBar = useMemo(() => {
    if (projectionMode === '3d') return null;
    const p1 = projection([center.lon, center.lat]);
    const p2 = projection([center.lon + 1, center.lat]);
    if (!isFinitePoint(p1) || !isFinitePoint(p2)) return null;
    const pxPerDegLon = Math.abs(p2[0] - p1[0]);
    const kmPerDegLon = 111.32 * Math.max(0.15, Math.cos((center.lat * Math.PI) / 180));
    const pxPerKm = pxPerDegLon / kmPerDegLon;
    if (!Number.isFinite(pxPerKm) || pxPerKm <= 0) return null;
    const targetKm = 90 / pxPerKm;
    const niceSteps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
    const km = niceSteps.find((s) => s >= targetKm) ?? 5000;
    const widthPx = Math.max(36, Math.min(130, Math.round(km * pxPerKm)));
    return { km, widthPx };
  }, [projection, projectionMode, center.lat, center.lon]);

  // Main 60fps Foreground Animation & Overlay Render Loop (fast composite over cached offscreen base!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, size.width * dpr);
    canvas.height = Math.max(1, size.height * dpr);

    const shouldAnimate = animateMotion || isPlaying;
    let rafId = 0;
    let lastFrameMs = performance.now();

    const drawFrame = () => {
      const nowMs = performance.now();
      const dtScale = Math.min(2.5, Math.max(0.2, (nowMs - lastFrameMs) / 16.667));
      lastFrameMs = nowMs;
      const animClock = nowMs / 1000;
      ctx.save();
      ctx.scale(dpr, dpr);

      const path = geoPath(projection, ctx);

      // 1. Instant blit of cached 50m ocean + bathymetry + landmasses + city lights
      if (baseCanvasRef.current && baseCanvasRef.current.width > 0) {
        ctx.drawImage(baseCanvasRef.current, 0, 0, size.width, size.height);
      } else {
        ctx.fillStyle = '#060911';
        ctx.fillRect(0, 0, size.width, size.height);
      }

      // 1.5 Optional Opt-In Online Streets / Satellite Raster Tiles (no CORS taint, safe bounds)
      if (projectionMode === '2d' && activeBaseStyle !== 'vector' && projection.invert) {
        const scale = projection.scale();
        const tileZoom = Math.max(
          2,
          Math.min(13, Math.round(Math.log2((2 * Math.PI * scale) / 256)))
        );
        const topLeft = projection.invert([0, 0]);
        const bottomRight = projection.invert([size.width, size.height]);

        if (isFinitePoint(topLeft) && isFinitePoint(bottomRight)) {
          const nTiles = Math.pow(2, tileZoom);
          const minX = Math.max(0, lonToTileX(Math.min(topLeft[0], bottomRight[0]), tileZoom) - 1);
          const maxX = Math.min(
            nTiles - 1,
            lonToTileX(Math.max(topLeft[0], bottomRight[0]), tileZoom) + 1
          );
          const minY = Math.max(0, latToTileY(Math.max(topLeft[1], bottomRight[1]), tileZoom) - 1);
          const maxY = Math.min(
            nTiles - 1,
            latToTileY(Math.min(topLeft[1], bottomRight[1]), tileZoom) + 1
          );

          const tileCount = (maxX - minX + 1) * (maxY - minY + 1);
          if (tileCount > 0 && tileCount <= 36) {
            for (let tx = minX; tx <= maxX; tx++) {
              for (let ty = minY; ty <= maxY; ty++) {
                const key = `${activeBaseStyle}:${tileZoom}:${tx}:${ty}`;
                const cached = tileCacheRef.current.get(key);

                if (!cached) {
                  if (tileCacheRef.current.size > 140) {
                    const firstKey = tileCacheRef.current.keys().next().value;
                    if (firstKey) tileCacheRef.current.delete(firstKey);
                  }
                  tileCacheRef.current.set(key, 'loading');
                  const img = new Image();
                  img.referrerPolicy = 'no-referrer';
                  img.onload = () => {
                    tileCacheRef.current.set(key, img);
                  };
                  img.onerror = () => {
                    tileCacheRef.current.set(key, 'error');
                  };
                  img.src = getTileUrl(activeBaseStyle, tileZoom, tx, ty);
                } else if (
                  cached instanceof HTMLImageElement &&
                  cached.complete &&
                  cached.naturalWidth > 0
                ) {
                  const p0 = projection([tileXToLon(tx, tileZoom), tileYToLat(ty, tileZoom)]);
                  const p1 = projection([
                    tileXToLon(tx + 1, tileZoom),
                    tileYToLat(ty + 1, tileZoom),
                  ]);
                  if (
                    isFinitePoint(p0) &&
                    isFinitePoint(p1) &&
                    p1[0] > p0[0] &&
                    p1[1] > p0[1] &&
                    p1[0] - p0[0] < size.width * 1.5
                  ) {
                    ctx.drawImage(
                      cached,
                      p0[0],
                      p0[1],
                      p1[0] - p0[0] + 0.65,
                      p1[1] - p0[1] + 0.65
                    );
                  }
                }
              }
            }

            if (activeBaseStyle === 'satellite') {
              ctx.fillStyle = 'rgba(5, 11, 22, 0.42)';
              ctx.fillRect(0, 0, size.width, size.height);
            } else {
              ctx.fillStyle = 'rgba(5, 10, 20, 0.14)';
              ctx.fillRect(0, 0, size.width, size.height);
            }
          }
        }
      }

      // Clip overlays to globe sphere in 3D mode
      if (projectionMode === '3d') {
        ctx.save();
        ctx.beginPath();
        path({ type: 'Sphere' });
        ctx.clip();
      }

      // 2. Spatially Varying Live Wind Streamlines (2D Mode)
      if (showWind && projectionMode === '2d') {
        const defaultRad = ((result.downwindBearingDeg - 90) * Math.PI) / 180;
        const defaultSpeedPx = Math.min(2.6, Math.max(0.6, wind.jetSpeedKmh / 44));

        ctx.lineCap = 'round';
        for (const p of particlesRef.current) {
          let rad = defaultRad;
          let speedPx = defaultSpeedPx;

          if (projection.invert) {
            const inv = projection.invert([p.x, p.y]);
            if (isFinitePoint(inv) && inv[1] >= -80 && inv[1] <= 80) {
              const localW = sampleWindFieldAtPoint(
                { lat: inv[1], lon: inv[0] },
                regionalWindField,
                wind
              );
              rad = ((localW.downwindBearingDeg - 90) * Math.PI) / 180;
              speedPx = Math.min(2.8, Math.max(0.55, localW.speedKmh / 42));
            }
          }

          const vx = Math.cos(rad) * speedPx;
          const vy = Math.sin(rad) * speedPx;
          const alpha = Math.sin((p.age / p.maxAge) * Math.PI) * 0.44;
          const tx = p.x - vx * 18 * p.speedMul;
          const ty = p.y - vy * 18 * p.speedMul;
          const wg = ctx.createLinearGradient(tx, ty, p.x, p.y);
          wg.addColorStop(0, 'rgba(34, 211, 238, 0)');
          wg.addColorStop(1, `rgba(56, 189, 248, ${alpha.toFixed(3)})`);
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = wg;
          ctx.lineWidth = 1.35;
          ctx.stroke();

          // Subtle directional arrowhead at streamline tip so flow direction is unmistakable
          if (alpha > 0.14) {
            const headLen = 4.2;
            const leftAngle = rad + Math.PI * 0.78;
            const rightAngle = rad - Math.PI * 0.78;
            ctx.beginPath();
            ctx.moveTo(p.x + Math.cos(leftAngle) * headLen, p.y + Math.sin(leftAngle) * headLen);
            ctx.lineTo(p.x, p.y);
            ctx.lineTo(p.x + Math.cos(rightAngle) * headLen, p.y + Math.sin(rightAngle) * headLen);
            ctx.strokeStyle = `rgba(125, 211, 252, ${(alpha * 0.9).toFixed(3)})`;
            ctx.lineWidth = 1.05;
            ctx.stroke();
          }

          if (shouldAnimate) {
            p.x += vx * p.speedMul * dtScale;
            p.y += vy * p.speedMul * dtScale;
            p.age += dtScale;
            if (
              p.age >= p.maxAge ||
              p.x < -20 ||
              p.x > size.width + 20 ||
              p.y < -20 ||
              p.y > size.height + 20
            ) {
              p.x = Math.random() * size.width;
              p.y = Math.random() * size.height;
              p.age = 0;
            }
          }
        }
      }

      const isGlobalAllOut = Boolean(result.activeHostileScenario?.isGlobalAllOut);
      const simTime = simTimeRef.current;

      // 2.5 Stratospheric Soot / Nuclear Winter Belt Veil in Global All-Out Event (builds T+2h → T+72h)
      if (isGlobalAllOut && projectionMode === '2d' && simTime > 1.5) {
        const sootFactor = Math.min(1, Math.max(0.08, (simTime - 1.5) / 48));
        const northTop = projection([center.lon, 68]);
        const northBot = projection([center.lon, 18]);
        if (isFinitePoint(northTop) && isFinitePoint(northBot)) {
          const y1 = Math.min(northTop[1], northBot[1]);
          const y2 = Math.max(northTop[1], northBot[1]);
          const sootGrad = ctx.createLinearGradient(0, y1, 0, y2);
          sootGrad.addColorStop(0, 'rgba(180, 83, 9, 0)');
          sootGrad.addColorStop(0.28, `rgba(220, 38, 38, ${(0.11 * sootFactor).toFixed(3)})`);
          sootGrad.addColorStop(0.65, `rgba(245, 158, 11, ${(0.13 * sootFactor).toFixed(3)})`);
          sootGrad.addColorStop(1, 'rgba(180, 83, 9, 0)');
          ctx.fillStyle = sootGrad;
          ctx.fillRect(0, y1, size.width, Math.max(10, y2 - y1));
        }
      }

      // 3. Progressive 72-Hour Fallout Deposition Landing Zones & Dose Contours (Per-Strike Real Local Wind)
      if (showPlume && result.plumeContours.length > 0) {
        const reversedPlumes = isGlobalAllOut
          ? [result.plumeContours[result.plumeContours.length - 1], result.plumeContours[1] ?? result.plumeContours[0]].filter(Boolean)
          : [...result.plumeContours].reverse();
        const polySteps = isGlobalAllOut ? 16 : 36;

        for (const strike of result.strikes) {
          const detHr = strike.detonationHr ?? 0.02;
          const hoursSinceDet = simTime - detHr;
          // Plume only begins drifting downwind once detonation has occurred
          if (hoursSinceDet <= 0.03) continue;

          const sCheck = projection([strike.lon, strike.lat]);
          if (
            isGlobalAllOut &&
            (!isFinitePoint(sCheck) ||
              sCheck[0] < -260 ||
              sCheck[0] > size.width + 260 ||
              sCheck[1] < -260 ||
              sCheck[1] > size.height + 260)
          ) {
            continue;
          }

          const strikeDownwind = strike.downwindBearingDeg ?? result.downwindBearingDeg;
          const strikeWindKmh = Math.max(18, strike.windSpeedKmh ?? wind.jetSpeedKmh);
          const burstFalloutMul =
            result.mode === 'nuclear'
              ? strike.burstType === 'surface'
                ? 1.0
                : 0.24
              : 1.0;
          const strikeSpeedRatio = Math.pow(strikeWindKmh / Math.max(18, wind.jetSpeedKmh), 0.5);
          const mirvPlumeMul =
            isGlobalAllOut && (strike.warheadCount ?? 1) >= 80
              ? 1.45
              : isGlobalAllOut && (strike.warheadCount ?? 1) >= 20
              ? 1.15
              : 1.0;
          const strikeScale = strike.isPrimary
            ? burstFalloutMul * mirvPlumeMul
            : Math.min(
                1.5,
                Math.pow(strike.yieldKt / Math.max(100, result.strikes[0]?.yieldKt || 300), 0.42) *
                  burstFalloutMul *
                  mirvPlumeMul
              );

          // Real-time physical downwind transport distance (km) over the 72-hour window
          const windAdvectKm = hoursSinceDet * strikeWindKmh * 0.68;

          // Layer 3A: 72-Hour Extended Fallout Landing / Deposition Cloud (grows continuously 1h → 72h)
          if (hoursSinceDet > 0.12) {
            const max72hCapKm =
              result.mode === 'supervolcano'
                ? 4200
                : isGlobalAllOut
                ? Math.min(2700, 1250 * strikeScale + 650)
                : Math.min(3100, 1850 * Math.max(0.45, strikeScale) + 600);
            const landingLenKm = Math.min(max72hCapKm, windAdvectKm * Math.max(0.55, strikeScale));
            const landingWidKm = Math.min(
              landingLenKm * 0.34,
              Math.max(14, (result.plumeContours[result.plumeContours.length - 1]?.maxWidthKm ?? 60) * strikeScale * (0.45 + Math.min(1.65, Math.sqrt(hoursSinceDet / 6))))
            );

            if (landingLenKm > 4) {
              const landPts = buildPlumePolygon(
                { lat: strike.lat, lon: strike.lon },
                strikeDownwind,
                landingLenKm,
                landingWidKm,
                polySteps
              );
              ctx.beginPath();
              let lStarted = false;
              for (const gp of landPts) {
                const xy = projection([gp.lon, gp.lat]);
                if (!isFinitePoint(xy)) continue;
                if (!lStarted) {
                  ctx.moveTo(xy[0], xy[1]);
                  lStarted = true;
                } else {
                  ctx.lineTo(xy[0], xy[1]);
                }
              }
              if (lStarted) {
                ctx.closePath();
                ctx.fillStyle =
                  result.mode === 'supervolcano'
                    ? 'rgba(148, 163, 184, 0.14)'
                    : isGlobalAllOut
                    ? 'rgba(234, 179, 8, 0.085)'
                    : 'rgba(163, 230, 53, 0.095)';
                ctx.fill();
                ctx.save();
                ctx.setLineDash([4, 4]);
                ctx.strokeStyle =
                  result.mode === 'supervolcano'
                    ? 'rgba(203, 213, 225, 0.38)'
                    : isGlobalAllOut
                    ? 'rgba(250, 204, 21, 0.24)'
                    : 'rgba(163, 230, 53, 0.45)';
                ctx.lineWidth = strike.isPrimary ? 1.15 : 0.65;
                ctx.stroke();
                ctx.restore();
              }
            }
          }

          // 7-10 Radiation Decay Visual Modulation (inner hot radiation fades subtly over 72h while deposition stays mapped)
          const decayAlpha =
            result.mode === 'nuclear'
              ? Math.max(0.36, Math.min(1.0, Math.pow(Math.max(1, hoursSinceDet), -0.26)))
              : 1.0;

          // Layer 3B: Glasstone-Dolan Dose-Rate Contours expanding cleanly at real wind speed
          for (const contour of reversedPlumes) {
            const fullLen = contour.lengthKm * strikeScale * strikeSpeedRatio;
            const activeLen = Math.min(fullLen, windAdvectKm * 1.12);
            const growFrac = Math.min(1, activeLen / Math.max(1, fullLen));
            const activeWid = contour.maxWidthKm * strikeScale * Math.min(1, Math.pow(growFrac, 0.72));
            if (activeLen < 1.5) continue;

            const polyPts = buildPlumePolygon(
              { lat: strike.lat, lon: strike.lon },
              strikeDownwind,
              activeLen,
              activeWid,
              polySteps
            );

            ctx.beginPath();
            let started = false;
            for (const gp of polyPts) {
              const xy = projection([gp.lon, gp.lat]);
              if (!isFinitePoint(xy)) continue;
              if (!started) {
                ctx.moveTo(xy[0], xy[1]);
                started = true;
              } else {
                ctx.lineTo(xy[0], xy[1]);
              }
            }
            if (!started) continue;
            ctx.closePath();

            ctx.save();
            ctx.globalAlpha = decayAlpha;
            if (isGlobalAllOut) {
              ctx.fillStyle = contour.color;
              ctx.fill();
              ctx.strokeStyle = contour.strokeColor;
              ctx.lineWidth = 0.6;
              ctx.stroke();
            } else {
              const pOrigin = projection([strike.lon, strike.lat]);
              const pTipGeo = destinationPoint(
                { lat: strike.lat, lon: strike.lon },
                strikeDownwind,
                activeLen
              );
              const pTip = projection([pTipGeo.lon, pTipGeo.lat]);

              if (
                isFinitePoint(pOrigin) &&
                isFinitePoint(pTip) &&
                Math.hypot(pTip[0] - pOrigin[0], pTip[1] - pOrigin[1]) > 8
              ) {
                const pg = ctx.createLinearGradient(pOrigin[0], pOrigin[1], pTip[0], pTip[1]);
                pg.addColorStop(0, contour.color);
                pg.addColorStop(0.72, contour.color);
                pg.addColorStop(1, 'rgba(245, 158, 11, 0.04)');
                ctx.fillStyle = pg;
              } else {
                ctx.fillStyle = contour.color;
              }
              ctx.fill();
              ctx.strokeStyle = contour.strokeColor;
              ctx.lineWidth = strike.isPrimary ? 1.2 : 0.75;
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        // Animated downwind glowing fallout embers inside primary plume (once primary detonates)
        const primaryStrike = result.strikes[0];
        const primaryHours = simTime - (primaryStrike?.detonationHr ?? 0.02);
        const outerContour = result.plumeContours[result.plumeContours.length - 1];
        if (outerContour && primaryHours > 0.08) {
          const primaryWindKmh = Math.max(18, primaryStrike?.windSpeedKmh ?? wind.jetSpeedKmh);
          const maxLen = Math.min(2600, Math.max(outerContour.lengthKm * 0.2, primaryHours * primaryWindKmh * 0.68));
          const maxWid = Math.min(maxLen * 0.34, outerContour.maxWidthKm * (0.5 + Math.min(1.5, Math.sqrt(primaryHours / 6))));
          if (maxLen > 4) {
            const perpBearing = (result.downwindBearingDeg + 90) % 360;
            for (const ember of embersRef.current) {
              if (shouldAnimate) {
                ember.u += ember.speed * dtScale;
                if (ember.u > 1) {
                  ember.u = 0.02;
                  ember.v = (Math.random() * 2 - 1) * 0.78;
                }
              }
              const alongKm = ember.u * maxLen;
              const widthEnvelope = Math.sin(Math.pow(ember.u, 0.72) * Math.PI);
              const offsetKm = ember.v * (maxWid * 0.45) * widthEnvelope;
              const centerPt = destinationPoint(
                result.groundZero,
                result.downwindBearingDeg,
                alongKm
              );
              const emberGeo =
                offsetKm >= 0
                  ? destinationPoint(centerPt, perpBearing, offsetKm)
                  : destinationPoint(centerPt, (perpBearing + 180) % 360, -offsetKm);
              const xy = projection([emberGeo.lon, emberGeo.lat]);
              if (!isFinitePoint(xy)) continue;
              const alpha = Math.sin(ember.u * Math.PI) * 0.72;
              ctx.fillStyle =
                result.mode === 'supervolcano'
                  ? `rgba(226, 232, 240, ${alpha.toFixed(2)})`
                  : `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(xy[0], xy[1], ember.size, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // 4. Chronological Expanding Blast Zones, Detonation Flashes & Thermal Blooms
      if (showBlast && result.blastZones.length > 0) {
        const reversedZones = [...result.blastZones].reverse();
        const useTacticalWorldRings = isGlobalAllOut && zoom < 2.2;

        for (let sIdx = 0; sIdx < result.strikes.length; sIdx++) {
          const strike = result.strikes[sIdx];
          const detHr = strike.detonationHr ?? 0.02;
          const hoursSinceDet = simTime - detHr;
          if (hoursSinceDet < 0) continue;

          const sXY = projection([strike.lon, strike.lat]);
          if (
            !isFinitePoint(sXY) ||
            (isGlobalAllOut &&
              (sXY[0] < -60 || sXY[0] > size.width + 60 || sXY[1] < -60 || sXY[1] > size.height + 60))
          ) {
            continue;
          }

          // Blast rings rapidly expand from 0 → 100% over first ~3.5 min after detonation
          const ringGrow = Math.min(1, Math.max(0.08, hoursSinceDet / 0.06));
          const mirvBoost = isGlobalAllOut
            ? Math.min(16, 4 + Math.log10(Math.max(1, strike.warheadCount ?? 1)) * 5.6)
            : 0;

          if (!useTacticalWorldRings) {
            const strikeRadiusFactor = strike.isPrimary
              ? 1
              : Math.cbrt(strike.yieldKt / Math.max(15, result.strikes[0]?.yieldKt || 300));

            for (const zone of reversedZones) {
              const radiusDeg = zone.radiusKm * strikeRadiusFactor * ringGrow * EARTH_DEG_PER_KM;
              if (!Number.isFinite(radiusDeg) || radiusDeg <= 0.001) continue;
              const circle = geoCircle()
                .center([strike.lon, strike.lat])
                .radius(Math.min(45, radiusDeg))();

              ctx.beginPath();
              path(circle);
              ctx.fillStyle = zone.color;
              ctx.fill();
              ctx.strokeStyle = zone.strokeColor;
              ctx.lineWidth = strike.isPrimary ? 1.5 : 0.9;
              ctx.stroke();

              if (strike.isPrimary && projectionMode === '2d' && ringGrow >= 0.9) {
                const edgePt = destinationPoint(
                  { lat: strike.lat, lon: strike.lon },
                  45,
                  zone.radiusKm
                );
                const centerXY = projection([strike.lon, strike.lat]);
                const edgeXY = projection([edgePt.lon, edgePt.lat]);
                if (
                  isFinitePoint(centerXY) &&
                  isFinitePoint(edgeXY) &&
                  Math.hypot(edgeXY[0] - centerXY[0], edgeXY[1] - centerXY[1]) > 38
                ) {
                  ctx.font = '600 9px "IBM Plex Mono", monospace';
                  const tag = `${zone.label.split(' ')[0]} · ${zone.radiusKm}km`;
                  ctx.fillStyle = 'rgba(6, 9, 17, 0.8)';
                  const tw = ctx.measureText(tag).width;
                  ctx.fillRect(edgeXY[0] - 3, edgeXY[1] - 9, tw + 6, 12);
                  ctx.fillStyle = zone.strokeColor;
                  ctx.fillText(tag, edgeXY[0], edgeXY[1]);
                }
              }
            }
          } else {
            // World-scale 3-tier concentric blast rings so blast envelopes stay unmistakable even zoomed out to full 2D planet
            const outerR = (10 + mirvBoost * 1.15) * ringGrow;
            const midR = outerR * 0.62;
            const innerR = outerR * 0.32;

            ctx.beginPath();
            ctx.arc(sXY[0], sXY[1], outerR, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.58)';
            ctx.lineWidth = 0.85;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(sXY[0], sXY[1], midR, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
            ctx.lineWidth = 0.9;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(sXY[0], sXY[1], innerR, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(254, 240, 138, 0.68)';
            ctx.fill();
          }

          // Incandescent Thermal Flash & Expanding Mach Shockwave Ring on detonation (first ~14 min)
          if (hoursSinceDet >= 0 && hoursSinceDet < 0.24) {
            const flashP = Math.min(1, hoursSinceDet / 0.14);
            const flashAlpha = (1 - flashP) * 0.92;
            const flashR = (isGlobalAllOut ? 14 + mirvBoost * 1.6 : 24) + flashP * (isGlobalAllOut ? 34 : 115);
            const fGrad = ctx.createRadialGradient(sXY[0], sXY[1], 1, sXY[0], sXY[1], flashR);
            fGrad.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha.toFixed(3)})`);
            fGrad.addColorStop(0.35, `rgba(254, 240, 138, ${(flashAlpha * 0.72).toFixed(3)})`);
            fGrad.addColorStop(0.75, `rgba(249, 115, 22, ${(flashAlpha * 0.3).toFixed(3)})`);
            fGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
            ctx.fillStyle = fGrad;
            ctx.beginPath();
            ctx.arc(sXY[0], sXY[1], flashR, 0, Math.PI * 2);
            ctx.fill();

            // Crisp expanding shockwave ring
            const shockP = Math.min(1, hoursSinceDet / 0.24);
            const shockRingR = (isGlobalAllOut ? 10 + mirvBoost : 18) + shockP * (isGlobalAllOut ? 42 : 120);
            ctx.beginPath();
            ctx.arc(sXY[0], sXY[1], shockRingR, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(254, 249, 195, ${((1 - shockP) * 0.85).toFixed(3)})`;
            ctx.lineWidth = isGlobalAllOut ? 1.6 : 2.6;
            ctx.stroke();
          }

          const pulse = !shouldAnimate ? 0 : Math.sin(animClock * 3.4 + sIdx * 0.4) * 1.8;
          const bloomR = Math.max(
            5,
            ((strike.isPrimary ? 20 : isGlobalAllOut ? 7 + mirvBoost * 0.75 : 12) + pulse) * ringGrow
          );
          const core = ctx.createRadialGradient(sXY[0], sXY[1], 1, sXY[0], sXY[1], bloomR);
          core.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
          core.addColorStop(0.26, 'rgba(254, 240, 138, 0.76)');
          core.addColorStop(0.58, 'rgba(239, 68, 68, 0.34)');
          core.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(sXY[0], sXY[1], bloomR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4.5 Animated Ocean Megatsunami Wavefront Ripples (expands once impact detonates)
      if (result.tsunamiForecast?.isOceanImpact && simTime >= (result.strikes[0]?.detonationHr ?? 0.02)) {
        const maxR = result.tsunamiForecast.maxThreatRadiusKm;
        const hrsPostImpact = Math.max(0.05, simTime - (result.strikes[0]?.detonationHr ?? 0.02));
        const waveGrowth = Math.min(1, (hrsPostImpact * result.tsunamiForecast.waveSpeedKmh) / Math.max(50, maxR));
        const rings = [
          { frac: 1.0, alpha: 0.08, stroke: 'rgba(56, 189, 248, 0.55)' },
          { frac: 0.55, alpha: 0.13, stroke: 'rgba(14, 165, 233, 0.72)' },
          { frac: 0.25, alpha: 0.18, stroke: 'rgba(34, 211, 238, 0.9)' },
        ];
        for (const ring of rings) {
          const rDeg = Math.min(45, maxR * ring.frac * Math.max(0.15, waveGrowth) * EARTH_DEG_PER_KM);
          if (rDeg <= 0.01) continue;
          const circle = geoCircle()
            .center([result.groundZero.lon, result.groundZero.lat])
            .radius(rDeg)();
          ctx.beginPath();
          path(circle);
          ctx.fillStyle = `rgba(14, 165, 233, ${ring.alpha})`;
          ctx.fill();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = ring.stroke;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        if (shouldAnimate) {
          for (let k = 0; k < 2; k++) {
            const phase = (animClock * 0.22 + k * 0.5) % 1;
            const rDeg = Math.min(45, maxR * Math.max(0.25, waveGrowth) * phase * EARTH_DEG_PER_KM);
            if (rDeg > 0.05) {
              const ripple = geoCircle()
                .center([result.groundZero.lon, result.groundZero.lat])
                .radius(rDeg)();
              ctx.beginPath();
              path(ripple);
              ctx.strokeStyle = `rgba(125, 211, 252, ${((1 - phase) * 0.72).toFixed(2)})`;
              ctx.lineWidth = 2.2;
              ctx.stroke();
            }
          }
        }
      }

      // 5. Global City Labels & Supervolcano Markers
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      for (const city of GLOBAL_CITIES) {
        const xy = projection([city.lon, city.lat]);
        if (
          !isFinitePoint(xy) ||
          xy[0] < -20 ||
          xy[0] > size.width + 20 ||
          xy[1] < -20 ||
          xy[1] > size.height + 20
        ) {
          continue;
        }
        const showLabel =
          zoom >= 3.2 || city.metroPop >= 12_000_000 || city.strategicRole === 'capital';
        if (!showLabel && zoom < 2.2) continue;

        ctx.fillStyle =
          activeBaseStyle === 'vector'
            ? 'rgba(254, 240, 138, 0.88)'
            : 'rgba(148, 163, 184, 0.8)';
        ctx.beginPath();
        ctx.arc(xy[0], xy[1], 1.7, 0, Math.PI * 2);
        ctx.fill();

        if (
          (activeBaseStyle === 'vector' || activeBaseStyle === 'satellite') &&
          (zoom >= 3.0 || city.metroPop >= 15_000_000)
        ) {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
          ctx.fillText(city.name, xy[0] + 5, xy[1] + 3);
        }
      }

      if (result.mode === 'supervolcano') {
        for (const site of SUPERVOLCANO_SITES) {
          const xy = projection([site.lon, site.lat]);
          if (!isFinitePoint(xy)) continue;
          ctx.beginPath();
          ctx.moveTo(xy[0], xy[1] - 6.5);
          ctx.lineTo(xy[0] + 6, xy[1] + 5);
          ctx.lineTo(xy[0] - 6, xy[1] + 5);
          ctx.closePath();
          ctx.fillStyle =
            site.name === result.groundZeroLabel.split(' (')[0]
              ? '#EF4444'
              : 'rgba(245, 158, 11, 0.85)';
          ctx.fill();
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      // 6. Evacuation Corridor & Safe Haven Targets
      if (showEvac && result.evacuationWaypoints.length >= 2) {
        ctx.save();
        ctx.beginPath();
        let evacStarted = false;
        result.evacuationWaypoints.forEach((wp) => {
          const xy = projection([wp.lon, wp.lat]);
          if (!isFinitePoint(xy)) return;
          if (!evacStarted) {
            ctx.moveTo(xy[0], xy[1]);
            evacStarted = true;
          } else {
            ctx.lineTo(xy[0], xy[1]);
          }
        });
        if (evacStarted) {
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.28)';
          ctx.lineWidth = 5.5;
          ctx.stroke();

          ctx.setLineDash([7, 5]);
          ctx.lineDashOffset = !shouldAnimate ? 0 : -animClock * 16;
          ctx.strokeStyle = '#67E8F9';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        result.refuges.slice(0, 3).forEach((ref, i) => {
          const xy = projection([ref.lon, ref.lat]);
          if (!isFinitePoint(xy)) return;
          ctx.beginPath();
          ctx.arc(xy[0], xy[1], i === 0 ? 6 : 4.2, 0, Math.PI * 2);
          ctx.fillStyle = i === 0 ? '#10B981' : '#06B6D4';
          ctx.fill();
          ctx.strokeStyle = '#ECFEFF';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          if (i === 0 || zoom >= 4.5) {
            ctx.font = '600 10px "IBM Plex Mono", monospace';
            const tag = `SAFE ${i + 1}: ${ref.name}`;
            const tw = ctx.measureText(tag).width;
            ctx.fillStyle = 'rgba(6, 9, 17, 0.9)';
            ctx.fillRect(xy[0] + 9, xy[1] - 11, tw + 8, 16);
            ctx.strokeStyle =
              i === 0 ? 'rgba(16, 185, 129, 0.78)' : 'rgba(34, 211, 238, 0.55)';
            ctx.lineWidth = 1;
            ctx.strokeRect(xy[0] + 9, xy[1] - 11, tw + 8, 16);
            ctx.fillStyle = i === 0 ? '#6EE7B7' : '#A5F3FC';
            ctx.fillText(tag, xy[0] + 13, xy[1] + 1);
          }
        });
        ctx.restore();
      }

      // 7. Wave-Synchronized Ballistic Missile Arcs & Warhead Flight
      if (showTrajectories && result.activeHostileScenario) {
        ctx.save();
        const drawTimedArc = (
          from: GeoPoint,
          to: GeoPoint,
          baseColor: string,
          headColor: string,
          launchHr: number,
          impactHr: number,
          phaseOffset: number
        ) => {
          // If simTime is before this wave's launch, don't draw yet
          if (simTime < launchHr) return;

          const inFlight = simTime <= impactHr;
          const postImpactAge = Math.max(0, simTime - impactHr);
          // During late fallout hours (>T+18h), soften missile tracks so the 72h fallout cloud stands out clearly
          const trackAlpha = inFlight
            ? 0.95
            : Math.max(0.18, 0.58 - postImpactAge * 0.025);

          ctx.save();
          ctx.globalAlpha = trackAlpha;
          ctx.beginPath();
          path({
            type: 'LineString',
            coordinates: [
              [from.lon, from.lat],
              [to.lon, to.lat],
            ],
          });
          ctx.strokeStyle = baseColor;
          ctx.lineWidth = inFlight ? 1.65 : 1.05;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          if (!shouldAnimate && !inFlight) return;

          const interp = geoInterpolate([from.lon, from.lat], [to.lon, to.lat]);
          // When in flight, exact physical progress along the timeline; when paused in post-impact overview (simTime <= 8h), subtle looping radar replay
          if (!inFlight && (isPlaying || simTime > 8)) return;

          const prog = inFlight
            ? Math.max(0, Math.min(1, (simTime - launchHr) / Math.max(0.02, impactHr - launchHr)))
            : (animClock * 0.24 + phaseOffset) % 1;
          const tailStart = Math.max(0, prog - 0.18);

          const steps = 10;
          ctx.beginPath();
          let started = false;
          for (let s = 0; s <= steps; s++) {
            const u = tailStart + ((prog - tailStart) * s) / steps;
            const xy = projection(interp(u));
            if (!isFinitePoint(xy)) continue;
            if (!started) {
              ctx.moveTo(xy[0], xy[1]);
              started = true;
            } else {
              ctx.lineTo(xy[0], xy[1]);
            }
          }
          if (started) {
            ctx.strokeStyle = headColor;
            ctx.lineWidth = inFlight ? 2.8 : 2.1;
            ctx.stroke();
          }

          const headXY = projection(interp(prog));
          if (isFinitePoint(headXY)) {
            ctx.beginPath();
            ctx.arc(headXY[0], headXY[1], inFlight ? 3.8 : 2.8, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(headXY[0], headXY[1], inFlight ? 8.5 : 6.2, 0, Math.PI * 2);
            ctx.fillStyle = baseColor;
            ctx.fill();
          }
        };

        if (
          result.activeHostileScenario.exchangeArcs &&
          result.activeHostileScenario.exchangeArcs.length > 0
        ) {
          const waveTiming: Record<1 | 2 | 3 | 4, [number, number]> = {
            1: [0.02, 0.24],
            2: [0.26, 0.68],
            3: [0.72, 1.32],
            4: [1.32, 1.92],
          };
          result.activeHostileScenario.exchangeArcs.forEach((arc, idx) => {
            const palette = FACTION_ARC_COLORS[arc.faction] ?? FACTION_ARC_COLORS.russia;
            const [wStart, wEnd] = waveTiming[arc.wave] ?? [0.02, 0.3];
            const jitter = (idx % 6) * 0.022;
            drawTimedArc(
              arc.from,
              arc.to,
              palette.base,
              palette.head,
              wStart + jitter * 0.5,
              wEnd + jitter,
              (arc.wave - 1) * 0.22 + (idx % 7) * 0.13
            );
          });
        } else {
          if (result.aggressorOrigin) {
            result.strikes.forEach((strike, idx) => {
              drawTimedArc(
                result.aggressorOrigin!,
                { lat: strike.lat, lon: strike.lon },
                'rgba(239, 68, 68, 0.6)',
                '#FCA5A5',
                strike.launchHr ?? 0.02,
                strike.detonationHr ?? 0.22,
                idx * 0.17
              );
            });
          }

          if (result.defenderOrigin && result.responseStrikes.length > 0) {
            result.responseStrikes.forEach((resp, idx) => {
              const rLaunch = 0.32 + idx * 0.025;
              drawTimedArc(
                result.defenderOrigin!,
                { lat: resp.lat, lon: resp.lon },
                'rgba(34, 211, 238, 0.68)',
                '#A5F3FC',
                rLaunch,
                rLaunch + 0.38,
                0.42 + idx * 0.19
              );
            });
          }
        }
        ctx.restore();
      }

      // 8. Response Targets, Secondary Strikes, Ground Zero & User Location
      if (result.responseStrikes.length > 0 && !isGlobalAllOut && simTime >= 0.32) {
        for (const resp of result.responseStrikes) {
          const xy = projection([resp.lon, resp.lat]);
          if (
            !isFinitePoint(xy) ||
            xy[0] < -40 ||
            xy[0] > size.width + 40 ||
            xy[1] < -40 ||
            xy[1] > size.height + 40
          ) {
            continue;
          }
          ctx.beginPath();
          ctx.arc(xy[0], xy[1], 9, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(6, 182, 212, 0.25)';
          ctx.fill();
          ctx.strokeStyle = '#22D3EE';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(xy[0], xy[1] - 4.5);
          ctx.lineTo(xy[0] + 4.5, xy[1]);
          ctx.lineTo(xy[0], xy[1] + 4.5);
          ctx.lineTo(xy[0] - 4.5, xy[1]);
          ctx.closePath();
          ctx.fillStyle = '#ECFEFF';
          ctx.fill();

          ctx.font = '600 9.5px "IBM Plex Mono", monospace';
          const rLabel = `RESP: ${resp.label.split(' (')[0]}`;
          const tw = ctx.measureText(rLabel).width;
          ctx.fillStyle = 'rgba(6, 9, 17, 0.9)';
          ctx.fillRect(xy[0] + 9, xy[1] - 9, tw + 8, 14);
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
          ctx.lineWidth = 0.9;
          ctx.strokeRect(xy[0] + 9, xy[1] - 9, tw + 8, 14);
          ctx.fillStyle = '#A5F3FC';
          ctx.fillText(rLabel, xy[0] + 13, xy[1] + 1);
        }
      }

      for (const strike of result.strikes) {
        if (strike.isPrimary) continue;
        const detHr = strike.detonationHr ?? 0.02;
        const xy = projection([strike.lon, strike.lat]);
        if (!isFinitePoint(xy)) continue;

        if (simTime < detHr) {
          // Subtle radar target lock cross before detonation if missile wave has launched
          if (simTime >= (strike.launchHr ?? 0)) {
            ctx.beginPath();
            ctx.arc(xy[0], xy[1], 4, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
          continue;
        }

        const dotR = isGlobalAllOut
          ? (strike.warheadCount ?? 1) >= 80
            ? 4.2
            : 2.8
          : 5;
        ctx.beginPath();
        ctx.arc(xy[0], xy[1], dotR, 0, Math.PI * 2);
        ctx.fillStyle = '#EF4444';
        ctx.fill();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = isGlobalAllOut ? 0.9 : 1.2;
        ctx.stroke();

        if (result.activeHostileScenario && (!isGlobalAllOut || zoom >= 3.6)) {
          ctx.font = '600 9.5px "IBM Plex Mono", monospace';
          const sLabel = strike.label.split(' (')[0];
          const tw = ctx.measureText(sLabel).width;
          ctx.fillStyle = 'rgba(6, 9, 17, 0.88)';
          ctx.fillRect(xy[0] + 7, xy[1] - 8, tw + 6, 13);
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(xy[0] + 7, xy[1] - 8, tw + 6, 13);
          ctx.fillStyle = '#FCA5A5';
          ctx.fillText(sLabel, xy[0] + 10, xy[1] + 1.5);
        }
      }

      const gzXY = projection([result.groundZero.lon, result.groundZero.lat]);
      if (isFinitePoint(gzXY)) {
        ctx.save();
        ctx.translate(gzXY[0], gzXY[1]);
        const rot = !shouldAnimate ? 0 : animClock * 0.45;
        ctx.rotate(rot);
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.lineWidth = 1.4;
        for (let q = 0; q < 4; q++) {
          ctx.beginPath();
          ctx.arc(0, 0, 14, q * (Math.PI / 2) + 0.22, q * (Math.PI / 2) + 1.12);
          ctx.stroke();
        }
        ctx.restore();

        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gzXY[0] - 18, gzXY[1]);
        ctx.lineTo(gzXY[0] - 7, gzXY[1]);
        ctx.moveTo(gzXY[0] + 7, gzXY[1]);
        ctx.lineTo(gzXY[0] + 18, gzXY[1]);
        ctx.moveTo(gzXY[0], gzXY[1] - 18);
        ctx.lineTo(gzXY[0], gzXY[1] - 7);
        ctx.moveTo(gzXY[0], gzXY[1] + 7);
        ctx.lineTo(gzXY[0], gzXY[1] + 18);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(gzXY[0], gzXY[1], 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }

      const userXY = projection([result.userPoint.lon, result.userPoint.lat]);
      if (isFinitePoint(userXY)) {
        const uGlow = ctx.createRadialGradient(
          userXY[0],
          userXY[1],
          2,
          userXY[0],
          userXY[1],
          16
        );
        uGlow.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
        uGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = uGlow;
        ctx.beginPath();
        ctx.arc(userXY[0], userXY[1], 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(userXY[0], userXY[1], 6.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(6, 182, 212, 0.32)';
        ctx.fill();
        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(userXY[0], userXY[1], 2.8, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        ctx.font = '600 10px "IBM Plex Mono", monospace';
        const label = 'YOUR LOCATION';
        const lw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(6, 9, 17, 0.92)';
        ctx.fillRect(userXY[0] - lw / 2 - 5, userXY[1] - 26, lw + 10, 15);
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 1;
        ctx.strokeRect(userXY[0] - lw / 2 - 5, userXY[1] - 26, lw + 10, 15);
        ctx.fillStyle = '#ECFEFF';
        ctx.fillText(label, userXY[0] - lw / 2, userXY[1] - 15);
      }

      if (projectionMode === '3d') {
        ctx.restore();
      }

      // 9. Precision Wind Compass Rose
      const compassX = size.width - 42;
      const compassY = 48;
      ctx.beginPath();
      ctx.arc(compassX, compassY, 24, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(9, 14, 25, 0.88)';
      ctx.fill();
      ctx.strokeStyle = '#243652';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 1;
      for (let d = 0; d < 360; d += 45) {
        const dr = (d * Math.PI) / 180;
        const r1 = d % 90 === 0 ? 18 : 20.5;
        ctx.beginPath();
        ctx.moveTo(compassX + Math.cos(dr) * r1, compassY + Math.sin(dr) * r1);
        ctx.lineTo(compassX + Math.cos(dr) * 23.5, compassY + Math.sin(dr) * 23.5);
        ctx.stroke();
      }

      const wRad = ((result.downwindBearingDeg - 90) * Math.PI) / 180;
      const ax = compassX + Math.cos(wRad) * 14;
      const ay = compassY + Math.sin(wRad) * 14;
      const bx = compassX - Math.cos(wRad) * 11;
      const by = compassY - Math.sin(wRad) * 11;

      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(ax, ay);
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ax, ay, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = '#ECFEFF';
      ctx.fill();

      ctx.font = '600 9px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText('N', compassX - 3, compassY - 27);

      ctx.restore();

      if (shouldAnimate) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [
    size,
    projection,
    projectionMode,
    activeBaseStyle,
    result,
    wind,
    regionalWindField,
    showBlast,
    showPlume,
    showWind,
    showEvac,
    showTrajectories,
    animateMotion,
    isPlaying,
    scrubNonce,
    zoom,
  ]);

  // Pointer & Pinch-Zoom Interaction
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    startCenter: GeoPoint;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    startCenter: center,
  });

  const pinchRef = useRef<{ dist: number; startZoom: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startCenter: { ...center },
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect && projection.invert) {
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const inv = projection.invert([mx, my]);
      if (isFinitePoint(inv)) {
        const pt = { lat: inv[1], lon: inv[0] };
        setHoverProbe({
          lat: pt.lat,
          lon: pt.lon,
          distKm: +haversineKm(result.groundZero, pt).toFixed(1),
        });
      }
    }

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 4) {
      dragRef.current.moved = true;
    }

    if (dragRef.current.moved && clickMode === 'pan') {
      if (projectionMode === '3d') {
        const degPerPx = 115 / Math.max(120, projection.scale());
        const newLon =
          (((dragRef.current.startCenter.lon - dx * degPerPx) + 540) % 360) - 180;
        const newLat = Math.max(
          -80,
          Math.min(80, dragRef.current.startCenter.lat + dy * degPerPx)
        );
        setCenter({ lat: newLat, lon: newLon });
      } else {
        const baseScale = Math.min(size.width, size.height) * 0.28 * zoom;
        const degPerPxLon = 180 / Math.PI / baseScale;
        const cosLat = Math.max(
          0.2,
          Math.cos((dragRef.current.startCenter.lat * Math.PI) / 180)
        );
        const newLon =
          (((dragRef.current.startCenter.lon - dx * degPerPxLon) + 540) % 360) - 180;
        const newLat = Math.max(
          -80,
          Math.min(80, dragRef.current.startCenter.lat + dy * degPerPxLon * cosLat)
        );
        setCenter({ lat: newLat, lon: newLon });
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;

    if (!wasMoved && clickMode !== 'pan' && projection.invert && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const inv = projection.invert([e.clientX - rect.left, e.clientY - rect.top]);
      if (isFinitePoint(inv)) {
        const clicked: GeoPoint = {
          lat: +Math.max(-80, Math.min(80, inv[1])).toFixed(4),
          lon: +inv[0].toFixed(4),
        };
        if (clickMode === 'set-user') {
          onSetUserPoint(clicked);
          setClickMode('pan');
        } else if (clickMode === 'set-target') {
          onSetCustomGroundZero(clicked);
          setClickMode('pan');
        }
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.22 : 1 / 1.22;
    setZoom((z) => Math.max(0.55, Math.min(85, z * factor)));
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (!pinchRef.current) {
        pinchRef.current = { dist, startZoom: zoom };
      } else {
        const ratio = dist / Math.max(10, pinchRef.current.dist);
        setZoom(Math.max(0.55, Math.min(85, pinchRef.current.startZoom * ratio)));
      }
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-h-[380px] lg:min-h-0 bg-[#040811] border border-[#1E2D45] overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          dragRef.current.active = false;
          setHoverProbe(null);
        }}
        onWheel={handleWheel}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ width: size.width, height: size.height, touchAction: 'none' }}
        className={`block ${
          clickMode === 'pan' ? 'cursor-crosshair' : 'cursor-cell'
        }`}
      />

      {/* Top-Left Tactical Toolbar */}
      <div className="absolute top-3 left-3 right-16 flex flex-wrap items-center gap-1.5 z-10">
        <div className="flex items-center bg-[#090E19]/92 border border-[#1E2D45] p-0.5">
          <button
            type="button"
            onClick={() => setClickMode('pan')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              clickMode === 'pan'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/45'
                : 'text-slate-400 hover:text-slate-100 border border-transparent'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            Pan
          </button>
          <button
            type="button"
            onClick={() => setClickMode('set-user')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              clickMode === 'set-user'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/45'
                : 'text-slate-400 hover:text-slate-100 border border-transparent'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            Pin Me
          </button>
          <button
            type="button"
            onClick={() => setClickMode('set-target')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              clickMode === 'set-target'
                ? 'bg-red-500/20 text-red-200 border border-red-500/45'
                : 'text-slate-400 hover:text-slate-100 border border-transparent'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            Drop Impact
          </button>
        </div>

        {/* 2D Map vs 3D Orbital Globe Switch */}
        <div className="flex items-center bg-[#090E19]/92 border border-[#1E2D45] p-0.5">
          <button
            type="button"
            onClick={() => setProjectionMode('2d')}
            className={`flex items-center gap-1 px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              projectionMode === '2d'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/45'
                : 'text-slate-400 hover:text-slate-100 border border-transparent'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            2D Map
          </button>
          <button
            type="button"
            onClick={() => setProjectionMode('3d')}
            className={`flex items-center gap-1 px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              projectionMode === '3d'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/45'
                : 'text-slate-400 hover:text-slate-100 border border-transparent'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            3D Globe
          </button>
        </div>

        {/* Base Imagery Selector */}
        {projectionMode === '2d' && !lowDataMode && isOnline && (
          <div className="hidden sm:flex items-center bg-[#090E19]/92 border border-[#1E2D45] p-0.5">
            {(
              [
                { id: 'vector', label: 'Tactical' },
                { id: 'satellite', label: 'Satellite' },
              ] as Array<{ id: BaseMapStyle; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBaseStyle(opt.id)}
                className={`flex items-center gap-1 px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  baseStyle === opt.id
                    ? 'bg-slate-800 text-cyan-200 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                {opt.id === 'satellite' && <Satellite className="w-3 h-3" />}
                {opt.label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowLayerMenu((v) => !v)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#090E19]/92 border border-[#1E2D45] text-xs font-medium text-slate-300 hover:text-white hover:border-cyan-500/50 transition-colors whitespace-nowrap"
        >
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          Layers
        </button>

        {/* Live 72-Hour Playback Controls */}
        <div className="flex items-center bg-[#090E19]/92 border border-[#1E2D45] p-0.5">
          <button
            type="button"
            onClick={handleTogglePlay}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              isPlaying
                ? 'bg-amber-500/20 text-amber-200 border border-amber-500/50'
                : 'text-cyan-200 hover:bg-cyan-500/15 border border-transparent'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Play 72h
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleResetPlayback}
            title="Reset timeline to T+0"
            className="p-1.5 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Placement Guidance Banner */}
      {clickMode !== 'pan' && (
        <div className="absolute top-14 left-3 z-10 bg-[#090E19]/95 border border-cyan-500/50 px-3 py-1.5 text-xs text-cyan-100 font-mono">
          {clickMode === 'set-user'
            ? 'Click or tap anywhere on the map to set your location'
            : 'Click or tap anywhere on the map to drop Ground Zero'}
        </div>
      )}

      {/* Collapsible Layer Controls */}
      {showLayerMenu && (
        <div className="absolute top-14 left-3 z-20 w-56 bg-[#090E19]/96 border border-[#1E2D45] p-3 space-y-2 text-xs">
          <div className="text-slate-400 font-mono text-[11px] pb-1 border-b border-[#1E2D45]">
            Tactical Overlays
          </div>
          {[
            { label: 'Blast & Thermal Rings', checked: showBlast, toggle: () => setShowBlast((v) => !v) },
            { label: 'Fallout / Ash Plume', checked: showPlume, toggle: () => setShowPlume((v) => !v) },
            { label: 'Jet-Stream Wind Field', checked: showWind, toggle: () => setShowWind((v) => !v) },
            { label: 'Evacuation Corridor', checked: showEvac, toggle: () => setShowEvac((v) => !v) },
            { label: 'Attack & Response Arcs', checked: showTrajectories, toggle: () => setShowTrajectories((v) => !v) },
            { label: 'Live Map Animation', checked: animateMotion, toggle: () => setAnimateMotion((v) => !v) },
          ].map((item) => (
            <label
              key={item.label}
              className="flex items-center justify-between gap-2 text-slate-200 cursor-pointer py-0.5"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={item.toggle}
                className="accent-cyan-500 w-3.5 h-3.5"
              />
            </label>
          ))}

          {projectionMode === '2d' && !lowDataMode && isOnline && (
            <div className="pt-2 border-t border-[#1E2D45] sm:hidden space-y-1">
              <div className="text-[11px] font-mono text-slate-400">Map Imagery</div>
              <div className="grid grid-cols-2 gap-1">
                {(['vector', 'satellite'] as BaseMapStyle[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setBaseStyle(st)}
                    className={`py-1 text-[11px] border ${
                      baseStyle === st
                        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                        : 'text-slate-400 border-[#1E2D45]'
                    }`}
                  >
                    {st === 'vector' ? 'Tactical' : 'Satellite'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dynamic Calibrated Scale Bar */}
      {scaleBar && (
        <div className="absolute bottom-[98px] sm:bottom-[90px] left-3 z-10 pointer-events-none flex flex-col gap-0.5 font-mono text-[10px] text-slate-300">
          <div className="flex items-center justify-between gap-2">
            <span>0</span>
            <span>
              {scaleBar.km} km ({Math.round(scaleBar.km * 0.621)} mi)
            </span>
          </div>
          <div
            style={{ width: scaleBar.widthPx }}
            className="h-1.5 border-x border-b border-cyan-400/80 bg-[#060911]/60"
          />
        </div>
      )}

      {/* Active Global All-Out Nuclear Event HUD Overlay */}
      {result.activeHostileScenario?.isGlobalAllOut && result.activeHostileScenario.globalEventMeta && (
        <div className="absolute top-14 left-3 z-10 pointer-events-none bg-[#090407]/90 border border-red-500/60 px-3 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono">
          <span className="text-red-400 font-bold tracking-wide uppercase">
            ● GLOBAL ALL-OUT EXCHANGE
          </span>
          <span className="text-amber-300">
            {result.activeHostileScenario.globalEventMeta.totalWarheadsDeployed.toLocaleString()} WARHEADS
          </span>
          <span className="text-slate-300">
            {result.activeHostileScenario.globalEventMeta.totalMegatons.toLocaleString()} MT
          </span>
          <span className="text-cyan-300">
            {result.globalCoolingC}°C NUCLEAR WINTER ({result.activeHostileScenario.globalEventMeta.sootTg} Tg SOOT)
          </span>
        </div>
      )}

      {/* Interactive 72-Hour Scenario Unfolding & Fallout Timeline Bar */}
      <div className="absolute bottom-8 left-3 right-14 z-10 bg-[#060A13]/94 border border-[#1E2D45] px-2.5 py-2 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] sm:text-[11px] font-mono tabular-nums">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider border transition-colors shrink-0 ${
                isPlaying
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/60'
                  : 'bg-cyan-500/15 text-cyan-200 border-cyan-500/50 hover:bg-cyan-500/25'
              }`}
            >
              {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {isPlaying ? 'Pause' : 'Play 72h'}
            </button>
            <button
              type="button"
              onClick={() =>
                setPlaybackSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))
              }
              title="Change playback speed"
              className="px-1.5 py-0.5 text-[10px] text-slate-300 bg-[#0B111E] border border-[#1E2D45] hover:border-cyan-500/50 transition-colors shrink-0"
            >
              {playbackSpeed}×
            </button>
            <span className="text-amber-300 font-bold shrink-0">
              {formatSimClock(simTimeDisplay)}
            </span>
            <span className="text-slate-200 truncate hidden md:inline">
              {timelinePhaseInfo.phaseLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-slate-400 shrink-0">
            <span>
              DETONATED{' '}
              <span className="text-red-300 font-semibold">
                {timelinePhaseInfo.detonatedCount}/{timelinePhaseInfo.totalStrikes}
              </span>
            </span>
            {timelinePhaseInfo.estReachKm > 0 && (
              <span className="hidden sm:inline">
                FALLOUT REACH{' '}
                <span className="text-amber-300 font-semibold">
                  ~{timelinePhaseInfo.estReachKm.toLocaleString()} km
                </span>
              </span>
            )}
            {result.mode === 'nuclear' && simTimeDisplay >= 1 && (
              <span className="hidden lg:inline">
                7-10 DECAY{' '}
                <span className="text-cyan-300 font-semibold">
                  {timelinePhaseInfo.decayPct < 10
                    ? timelinePhaseInfo.decayPct.toFixed(1)
                    : Math.round(timelinePhaseInfo.decayPct)}
                  %
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="range"
            aria-label="72-hour impact and fallout timeline"
            min={0}
            max={MAX_TIMELINE_HOURS}
            step={0.05}
            value={simTimeDisplay}
            onChange={(e) => {
              setIsPlaying(false);
              handleScrubTime(Number(e.target.value));
            }}
            className="flex-1 telemetry-slider"
          />
          <div className="hidden sm:flex items-center gap-1 shrink-0 font-mono text-[10px]">
            {(
              [
                { label: '0m', hrs: 0 },
                { label: '15m', hrs: 0.25 },
                { label: '1h', hrs: 1 },
                { label: '6h', hrs: 6 },
                { label: '24h', hrs: 24 },
                { label: '48h', hrs: 48 },
                { label: '72h', hrs: 72 },
              ] as const
            ).map((tick) => {
              const active = Math.abs(simTimeDisplay - tick.hrs) < (tick.hrs < 1 ? 0.12 : 1.5);
              return (
                <button
                  key={tick.label}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    handleScrubTime(tick.hrs);
                  }}
                  className={`px-1.5 py-0.5 border transition-colors ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/60'
                      : 'bg-[#0B111E] text-slate-400 border-[#1E2D45] hover:text-slate-100'
                  }`}
                >
                  {tick.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right-Side Zoom & Focus Controls */}
      <div className="absolute bottom-10 right-3 flex flex-col gap-1 z-10">
        <button
          type="button"
          title="Zoom in"
          onClick={() => setZoom((z) => Math.min(85, z * 1.45))}
          className="w-9 h-9 flex items-center justify-center bg-[#090E19]/92 border border-[#1E2D45] text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          title="Zoom out"
          onClick={() => setZoom((z) => Math.max(0.55, z / 1.45))}
          className="w-9 h-9 flex items-center justify-center bg-[#090E19]/92 border border-[#1E2D45] text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 transition-colors"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          title="Center on your location"
          onClick={() => {
            setCenter(result.userPoint);
            setZoom(result.mode === 'supervolcano' ? 3.5 : 8.5);
          }}
          className="w-9 h-9 flex items-center justify-center bg-[#090E19]/92 border border-[#1E2D45] text-cyan-300 hover:border-cyan-400 transition-colors"
        >
          <Navigation className="w-4 h-4" />
        </button>
        <button
          type="button"
          title="Toggle 3D Orbital Globe"
          onClick={() => {
            setProjectionMode((m) => (m === '3d' ? '2d' : '3d'));
            setCenter({ lat: 24, lon: result.groundZero.lon });
            setZoom(1.4);
          }}
          className="w-9 h-9 flex items-center justify-center bg-[#090E19]/92 border border-[#1E2D45] text-slate-300 hover:border-cyan-500/60 transition-colors"
        >
          <Globe className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom HUD */}
      <div className="absolute bottom-0 inset-x-0 bg-[#060911]/92 border-t border-[#1E2D45] px-3 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-slate-300">
        <div className="flex items-center gap-3 min-w-0">
          {hoverProbe ? (
            <>
              <span>
                LAT {hoverProbe.lat.toFixed(3)}° · LON {hoverProbe.lon.toFixed(3)}°
              </span>
              <span className="text-slate-500">/</span>
              <span className="text-cyan-300">{hoverProbe.distKm} km from GZ</span>
            </>
          ) : (
            <>
              <span>
                YOU {result.userPoint.lat.toFixed(2)}°, {result.userPoint.lon.toFixed(2)}°
              </span>
              <span className="text-slate-500">/</span>
              <span>
                WIND TO {bearingToCompass(result.downwindBearingDeg)} ({wind.jetSpeedKmh} km/h)
              </span>
            </>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-3 text-slate-400">
          {result.activeHostileScenario?.isGlobalAllOut ? (
            <>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-0.5 bg-cyan-400" />
                US/NATO
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-0.5 bg-red-500" />
                Russia
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-0.5 bg-amber-400" />
                China
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-0.5 bg-violet-400" />
                India/Pak
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-0.5 bg-yellow-300" />
                Mid-East
              </span>
            </>
          ) : (
            <>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 bg-red-500/75 border border-red-400" />
                Incoming Attack
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 bg-cyan-400/35 border border-cyan-300" />
                National Response
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 bg-amber-500/55 border border-amber-400" />
                Fallout / Ash
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-0.5 bg-cyan-400" />
                Escape Route
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
