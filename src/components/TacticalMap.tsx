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
import { GeoPoint, RegionalWindNode, SimulationResult, WindVector } from '../types/simulation';
import { GLOBAL_CITIES, SUPERVOLCANO_SITES } from '../data/globalData';
import {
  bearingToCompass,
  buildPlumePolygon,
  destinationPoint,
  haversineKm,
} from '../engine/physics';
import { sampleWindFieldAtPoint } from '../services/windService';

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
  mapFocusTrigger: { point: GeoPoint; zoom: number; nonce: number } | null;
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
  const [showLayerMenu, setShowLayerMenu] = useState(false);

  // Live Impact Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackPhase, setPlaybackPhase] = useState<'idle' | 'shockwave' | 'plume'>('idle');
  const shockProgressRef = useRef<number>(0);
  const [shockSecondsReadout, setShockSecondsReadout] = useState<number>(0);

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

  // Respond to external focus requests
  useEffect(() => {
    if (mapFocusTrigger) {
      setCenter(mapFocusTrigger.point);
      setZoom(mapFocusTrigger.zoom);
    }
  }, [mapFocusTrigger]);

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

  // Precompute plume growth progress
  const plumeProgress = useMemo(() => {
    if (result.plumeContours.length === 0) return 0;
    const maxLen = result.plumeContours[result.plumeContours.length - 1].lengthKm;
    const travelKm = Math.max(15, elapsedHours * Math.max(18, wind.jetSpeedKmh));
    return Math.min(1, Math.max(0.18, travelKm / Math.max(25, maxLen)));
  }, [result.plumeContours, elapsedHours, wind.jetSpeedKmh]);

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

  // Live animated playback timer
  useEffect(() => {
    if (!isPlaying) return;
    let frameId = 0;
    let lastTime = performance.now();
    let hourAccumulator = elapsedHours;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (playbackPhase === 'shockwave') {
        shockProgressRef.current += dt * 0.27;
        const outerKm = Math.max(
          5,
          result.blastZones[result.blastZones.length - 1]?.radiusKm ?? 15
        );
        const totalShockSec = Math.round((outerKm * 1000) / 343);
        setShockSecondsReadout(Math.round(Math.min(1, shockProgressRef.current) * totalShockSec));

        if (shockProgressRef.current >= 1) {
          shockProgressRef.current = 1;
          setPlaybackPhase('plume');
          hourAccumulator = 1;
          onElapsedHoursChange?.(1);
        }
      } else if (playbackPhase === 'plume') {
        hourAccumulator += dt * 18;
        if (hourAccumulator >= 168) {
          onElapsedHoursChange?.(168);
          setIsPlaying(false);
          setPlaybackPhase('idle');
          return;
        }
        onElapsedHoursChange?.(Math.max(1, Math.round(hourAccumulator)));
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [isPlaying, playbackPhase, result.blastZones, onElapsedHoursChange]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      shockProgressRef.current = 0;
      setShockSecondsReadout(0);
      setPlaybackPhase('shockwave');
      onElapsedHoursChange?.(1);
      setIsPlaying(true);
    }
  };

  const handleResetPlayback = () => {
    setIsPlaying(false);
    setPlaybackPhase('idle');
    shockProgressRef.current = 0;
    setShockSecondsReadout(0);
    onElapsedHoursChange?.(6);
  };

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

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const drawFrame = () => {
      const animClock = performance.now() / 1000;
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

          if (!reducedMotion) {
            p.x += vx * p.speedMul;
            p.y += vy * p.speedMul;
            p.age += 1;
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

      // 3. Volumetric Fallout / Ash Plume + Drifting Radioactive Embers (Per-Strike Real Local Wind)
      if (showPlume && result.plumeContours.length > 0) {
        const reversedPlumes = [...result.plumeContours].reverse();
        for (const strike of result.strikes) {
          const strikeDownwind = strike.downwindBearingDeg ?? result.downwindBearingDeg;
          const strikeSpeedRatio = strike.isPrimary
            ? 1
            : Math.pow(Math.max(12, strike.windSpeedKmh ?? wind.jetSpeedKmh) / Math.max(12, wind.jetSpeedKmh), 0.5);
          const strikeScale = strike.isPrimary
            ? 1
            : Math.min(
                1,
                Math.pow(strike.yieldKt / Math.max(100, result.strikes[0]?.yieldKt || 300), 0.45)
              );

          for (const contour of reversedPlumes) {
            const activeLen = contour.lengthKm * plumeProgress * strikeScale * strikeSpeedRatio;
            const activeWid =
              contour.maxWidthKm * Math.min(1, plumeProgress * 1.15) * strikeScale;
            if (activeLen < 1.5) continue;

            const polyPts = buildPlumePolygon(
              { lat: strike.lat, lon: strike.lon },
              strikeDownwind,
              activeLen,
              activeWid,
              36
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
            ctx.lineWidth = strike.isPrimary ? 1.2 : 0.7;
            ctx.stroke();
          }
        }

        // Animated downwind glowing embers inside primary plume
        const outerContour = result.plumeContours[result.plumeContours.length - 1];
        if (outerContour) {
          const maxLen = outerContour.lengthKm * plumeProgress;
          const maxWid = outerContour.maxWidthKm * Math.min(1, plumeProgress * 1.15);
          if (maxLen > 4) {
            const perpBearing = (result.downwindBearingDeg + 90) % 360;
            for (const ember of embersRef.current) {
              if (!reducedMotion) {
                ember.u += ember.speed;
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

      // 4. Volumetric Blast Zones & Incandescent Ground Zero Thermal Bloom
      if (showBlast && result.blastZones.length > 0) {
        const reversedZones = [...result.blastZones].reverse();
        for (const strike of result.strikes) {
          const strikeRadiusFactor = strike.isPrimary
            ? 1
            : Math.cbrt(strike.yieldKt / Math.max(15, result.strikes[0]?.yieldKt || 300));

          for (const zone of reversedZones) {
            const radiusDeg = zone.radiusKm * strikeRadiusFactor * EARTH_DEG_PER_KM;
            if (!Number.isFinite(radiusDeg) || radiusDeg <= 0.001) continue;
            const circle = geoCircle()
              .center([strike.lon, strike.lat])
              .radius(Math.min(45, radiusDeg))();

            ctx.beginPath();
            path(circle);
            ctx.fillStyle = zone.color;
            ctx.fill();
            ctx.strokeStyle = zone.strokeColor;
            ctx.lineWidth = strike.isPrimary ? 1.45 : 0.8;
            ctx.stroke();

            if (strike.isPrimary && projectionMode === '2d') {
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

          const sXY = projection([strike.lon, strike.lat]);
          if (isFinitePoint(sXY)) {
            const pulse = reducedMotion ? 0 : Math.sin(animClock * 3.4) * 2.5;
            const bloomR = Math.max(6, (strike.isPrimary ? 26 : 13) + pulse);
            const core = ctx.createRadialGradient(sXY[0], sXY[1], 1, sXY[0], sXY[1], bloomR);
            core.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
            core.addColorStop(0.28, 'rgba(254, 240, 138, 0.72)');
            core.addColorStop(0.62, 'rgba(249, 115, 22, 0.28)');
            core.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = core;
            ctx.beginPath();
            ctx.arc(sXY[0], sXY[1], bloomR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 4.5 Animated Ocean Megatsunami Wavefront Ripples
      if (result.tsunamiForecast?.isOceanImpact) {
        const maxR = result.tsunamiForecast.maxThreatRadiusKm;
        const rings = [
          { frac: 1.0, alpha: 0.08, stroke: 'rgba(56, 189, 248, 0.55)' },
          { frac: 0.55, alpha: 0.13, stroke: 'rgba(14, 165, 233, 0.72)' },
          { frac: 0.25, alpha: 0.18, stroke: 'rgba(34, 211, 238, 0.9)' },
        ];
        for (const ring of rings) {
          const rDeg = Math.min(45, maxR * ring.frac * EARTH_DEG_PER_KM);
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

        if (!reducedMotion) {
          for (let k = 0; k < 2; k++) {
            const phase = (animClock * 0.22 + k * 0.5) % 1;
            const rDeg = Math.min(45, maxR * phase * EARTH_DEG_PER_KM);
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

      // 4.8 Live Playback Thermal Flash & Expanding Shockwave Ring
      if (playbackPhase === 'shockwave' && shockProgressRef.current > 0) {
        const p = shockProgressRef.current;
        const outerKm = Math.max(
          5,
          result.tsunamiForecast?.isOceanImpact
            ? result.tsunamiForecast.maxThreatRadiusKm * 0.65
            : result.blastZones[result.blastZones.length - 1]?.radiusKm ?? 15
        );

        if (p < 0.3) {
          const gz = projection([result.groundZero.lon, result.groundZero.lat]);
          if (isFinitePoint(gz)) {
            const flashAlpha = (1 - p / 0.3) * 0.95;
            const flashRad = 22 + (p / 0.3) * 120;
            const grad = ctx.createRadialGradient(gz[0], gz[1], 2, gz[0], gz[1], flashRad);
            grad.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha.toFixed(3)})`);
            grad.addColorStop(0.4, `rgba(254, 240, 138, ${(flashAlpha * 0.72).toFixed(3)})`);
            grad.addColorStop(0.75, `rgba(249, 115, 22, ${(flashAlpha * 0.32).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(gz[0], gz[1], flashRad, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        const activeRadiusKm = outerKm * p;
        const waveDeg = Math.min(45, activeRadiusKm * EARTH_DEG_PER_KM);
        if (waveDeg > 0.002) {
          const waveCircle = geoCircle()
            .center([result.groundZero.lon, result.groundZero.lat])
            .radius(waveDeg)();
          ctx.beginPath();
          path(waveCircle);
          ctx.strokeStyle = result.tsunamiForecast?.isOceanImpact
            ? `rgba(125, 211, 252, ${(1 - p * 0.35).toFixed(2)})`
            : `rgba(254, 249, 195, ${(1 - p * 0.3).toFixed(2)})`;
          ctx.lineWidth = 3.2;
          ctx.stroke();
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
          ctx.lineDashOffset = reducedMotion ? 0 : -animClock * 16;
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

      // 7. Animated Ballistic Missile Arcs & Glowing Warhead Trails
      if (showTrajectories && result.activeHostileScenario) {
        ctx.save();
        const drawAnimatedArc = (
          from: GeoPoint,
          to: GeoPoint,
          baseColor: string,
          headColor: string,
          phaseOffset: number
        ) => {
          ctx.beginPath();
          path({
            type: 'LineString',
            coordinates: [
              [from.lon, from.lat],
              [to.lon, to.lat],
            ],
          });
          ctx.strokeStyle = baseColor;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          if (reducedMotion) return;
          const interp = geoInterpolate([from.lon, from.lat], [to.lon, to.lat]);
          const prog = (animClock * 0.24 + phaseOffset) % 1;
          const tailStart = Math.max(0, prog - 0.16);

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
            ctx.lineWidth = 2.4;
            ctx.stroke();
          }

          const headXY = projection(interp(prog));
          if (isFinitePoint(headXY)) {
            ctx.beginPath();
            ctx.arc(headXY[0], headXY[1], 3.2, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(headXY[0], headXY[1], 7, 0, Math.PI * 2);
            ctx.fillStyle = baseColor;
            ctx.fill();
          }
        };

        if (result.aggressorOrigin) {
          result.strikes.forEach((strike, idx) => {
            drawAnimatedArc(
              result.aggressorOrigin!,
              { lat: strike.lat, lon: strike.lon },
              'rgba(239, 68, 68, 0.55)',
              '#FCA5A5',
              idx * 0.17
            );
          });
        }

        if (result.defenderOrigin && result.responseStrikes.length > 0) {
          result.responseStrikes.forEach((resp, idx) => {
            drawAnimatedArc(
              result.defenderOrigin!,
              { lat: resp.lat, lon: resp.lon },
              'rgba(34, 211, 238, 0.65)',
              '#A5F3FC',
              0.42 + idx * 0.19
            );
          });
        }
        ctx.restore();
      }

      // 8. Response Targets, Secondary Strikes, Ground Zero & User Location
      if (result.responseStrikes.length > 0) {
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
        const xy = projection([strike.lon, strike.lat]);
        if (!isFinitePoint(xy)) continue;
        ctx.beginPath();
        ctx.arc(xy[0], xy[1], 5, 0, Math.PI * 2);
        ctx.fillStyle = '#EF4444';
        ctx.fill();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        if (result.activeHostileScenario) {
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
        const rot = reducedMotion ? 0 : animClock * 0.45;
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

      if (!reducedMotion) {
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
    plumeProgress,
    showBlast,
    showPlume,
    showWind,
    showEvac,
    showTrajectories,
    isPlaying,
    playbackPhase,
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
    setZoom((z) => Math.max(1.0, Math.min(85, z * factor)));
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
        setZoom(Math.max(1.0, Math.min(85, pinchRef.current.startZoom * ratio)));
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

        {/* Live Impact Playback Controls */}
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
                Play Impact
              </>
            )}
          </button>
          {(isPlaying || playbackPhase !== 'idle') && (
            <button
              type="button"
              onClick={handleResetPlayback}
              title="Reset playback"
              className="p-1.5 text-slate-400 hover:text-slate-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Live Playback Telemetry Banner */}
      {isPlaying && (
        <div className="absolute top-14 left-3 z-10 bg-[#060911]/94 border border-amber-500/55 px-3 py-1.5 text-[11px] font-mono tabular-nums text-amber-200">
          {playbackPhase === 'shockwave'
            ? `SHOCKWAVE EXPANDING · T+${shockSecondsReadout}s`
            : `FALLOUT / PLUME PROGRESSION · MET T+${elapsedHours}h`}
        </div>
      )}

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
        <div className="absolute bottom-11 left-3 z-10 pointer-events-none flex flex-col gap-0.5 font-mono text-[10px] text-slate-300">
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

      {/* Right-Side Zoom & Focus Controls */}
      <div className="absolute bottom-14 right-3 flex flex-col gap-1 z-10">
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
          onClick={() => setZoom((z) => Math.max(1, z / 1.45))}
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
        </div>
      </div>
    </div>
  );
};
