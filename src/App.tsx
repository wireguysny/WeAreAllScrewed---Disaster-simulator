import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Heart, LocateFixed, Share2, SlidersHorizontal, WifiOff } from 'lucide-react';
import {
  BurstType,
  CatastropheMode,
  GeoPoint,
  GlobalCity,
  HostileAttackScenario,
  MeteorConfig,
  NuclearConfig,
  RegionalWindNode,
  ShelterType,
  SupervolcanoConfig,
  WindVector,
} from './types/simulation';
import {
  SUPERVOLCANO_SITES,
  getCountryDoctrine,
  getHostileScenariosForCountry,
} from './data/globalData';
import {
  GLOBAL_DOOMSDAY_SCENARIO,
  GLOBAL_DOOMSDAY_SCENARIO_ID,
} from './data/globalDoomsdayScenario';
import {
  findNearestCity,
  findNearestOceanPoint,
  haversineKm,
  isPointOnLand,
  runCatastropheSimulation,
} from './engine/physics';
import {
  fetchLightweightWind,
  fetchRegionalWindField,
  getOfflineClimatologicalWind,
} from './services/windService';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { TacticalMap } from './components/TacticalMap';
import { ControlSidebar } from './components/ControlSidebar';
import { TelemetryDeck } from './components/TelemetryDeck';
import { DirectHitPanel } from './components/DirectHitPanel';
import { ImpactScaleVisualizer } from './components/ImpactScaleVisualizer';
import { PWAInstallModal } from './components/PWAInstallModal';
import { ShareResultModal } from './components/ShareResultModal';
import { MethodologyDisclaimer } from './components/MethodologyDisclaimer';
import { ContributionsSection } from './components/ContributionsSection';

const STORAGE_KEY = 'waas_user_prefs_v1';

type ActiveSection = 'command' | 'direct-hit' | 'scenarios' | 'evacuation';

const VALID_SHELTERS: ShelterType[] = [
  'outdoors',
  'wood-house',
  'wood-basement',
  'brick-apartment',
  'concrete-core',
  'subway-bunker',
];

function parseInitialUrlParams() {
  if (typeof window === 'undefined') return null;
  const p = new URLSearchParams(window.location.search);
  const lat = Number(p.get('lat'));
  const lon = Number(p.get('lon'));
  const gzlat = Number(p.get('gzlat'));
  const gzlon = Number(p.get('gzlon'));
  const modeParam = p.get('mode');
  const yieldParam = Number(p.get('yield'));
  const burstParam = p.get('burst');
  const diamParam = Number(p.get('diam'));
  const volcParam = p.get('volc');
  const scenParam = p.get('scen');
  const shelterParam = p.get('shelter');

  return {
    userPoint:
      p.has('lat') && p.has('lon') && Number.isFinite(lat) && Number.isFinite(lon)
        ? { lat: Math.max(-80, Math.min(80, lat)), lon: Math.max(-180, Math.min(180, lon)) }
        : null,
    groundZero:
      p.has('gzlat') && p.has('gzlon') && Number.isFinite(gzlat) && Number.isFinite(gzlon)
        ? { lat: Math.max(-80, Math.min(80, gzlat)), lon: Math.max(-180, Math.min(180, gzlon)) }
        : null,
    mode:
      modeParam === 'nuclear' || modeParam === 'meteor' || modeParam === 'supervolcano'
        ? (modeParam as CatastropheMode)
        : null,
    yieldKt:
      p.has('yield') && Number.isFinite(yieldParam)
        ? Math.max(1, Math.min(50000, yieldParam))
        : null,
    burstType:
      burstParam === 'surface' || burstParam === 'airburst'
        ? (burstParam as BurstType)
        : null,
    diameterM:
      p.has('diam') && Number.isFinite(diamParam)
        ? Math.max(20, Math.min(10000, diamParam))
        : null,
    volcanoSiteId:
      volcParam && SUPERVOLCANO_SITES.some((s) => s.id === volcParam)
        ? volcParam
        : null,
    hostileScenarioId: scenParam || null,
    shelterType:
      shelterParam && VALID_SHELTERS.includes(shelterParam as ShelterType)
        ? (shelterParam as ShelterType)
        : null,
  };
}

function loadSavedPrefs(): { userPoint: GeoPoint; shelterType: ShelterType } {
  let userPoint: GeoPoint = { lat: 40.86, lon: -74.22 };
  let shelterType: ShelterType = 'wood-basement';
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        userPoint?: GeoPoint;
        shelterType?: ShelterType;
      };
      if (
        parsed.userPoint &&
        Number.isFinite(parsed.userPoint.lat) &&
        Number.isFinite(parsed.userPoint.lon)
      ) {
        userPoint = parsed.userPoint;
      }
      if (parsed.shelterType && VALID_SHELTERS.includes(parsed.shelterType)) {
        shelterType = parsed.shelterType;
      }
    }
  } catch {
    // ignore storage errors
  }
  return { userPoint, shelterType };
}

export default function App() {
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();

  const initialUrl = useMemo(() => parseInitialUrlParams(), []);
  const savedPrefs = useMemo(() => loadSavedPrefs(), []);

  const [activeSection, setActiveSection] = useState<ActiveSection>('command');
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  const [mode, setMode] = useState<CatastropheMode>(initialUrl?.mode ?? 'nuclear');
  const [userPoint, setUserPoint] = useState<GeoPoint>(
    initialUrl?.userPoint ?? savedPrefs.userPoint
  );
  const [shelterType, setShelterType] = useState<ShelterType>(
    initialUrl?.shelterType ?? savedPrefs.shelterType
  );
  const [customGroundZero, setCustomGroundZero] = useState<GeoPoint | null>(
    initialUrl?.groundZero ?? null
  );
  const [customGroundZeroLabel, setCustomGroundZeroLabel] = useState<string | null>(
    initialUrl?.groundZero ? 'Shared Target Coordinates' : null
  );
  const [activeHostileScenarioId, setActiveHostileScenarioId] = useState<string | null>(
    initialUrl?.hostileScenarioId ?? null
  );

  const [nuclear, setNuclear] = useState<NuclearConfig>(() => ({
    scenarioId: 'nearest-city',
    yieldKt: initialUrl?.yieldKt ?? 800,
    burstType: initialUrl?.burstType ?? 'surface',
    targetAnchor: initialUrl?.groundZero ? 'custom-pin' : 'nearest-city',
  }));

  const [meteor, setMeteor] = useState<MeteorConfig>(() => ({
    presetId: 'city-killer',
    diameterM: initialUrl?.diameterM ?? 150,
    velocityKmS: 20,
    angleDeg: 45,
    composition: 'dense-rock',
    targetAnchor: initialUrl?.groundZero ? 'custom-pin' : 'nearest-city',
  }));

  const [supervolcano, setSupervolcano] = useState<SupervolcanoConfig>(() => {
    const site =
      SUPERVOLCANO_SITES.find((s) => s.id === initialUrl?.volcanoSiteId) ??
      SUPERVOLCANO_SITES[0];
    return {
      siteId: site.id,
      vei: site.vei,
      ashVolumeKm3: site.ashVolumeKm3,
    };
  });

  const [lowDataMode, setLowDataMode] = useState<boolean>(false);
  const [wind, setWind] = useState<WindVector>(() =>
    getOfflineClimatologicalWind(initialUrl?.userPoint ?? savedPrefs.userPoint)
  );
  const [regionalWindField, setRegionalWindField] = useState<RegionalWindNode[]>([]);
  const [mapViewCenter, setMapViewCenter] = useState<GeoPoint | null>(null);
  const [totalBytesUsed, setTotalBytesUsed] = useState<number>(0);
  const [elapsedHours, setElapsedHours] = useState<number>(6);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [mapFocusTrigger, setMapFocusTrigger] = useState<{
    point: GeoPoint;
    zoom: number;
    nonce: number;
    forceProjection?: '2d' | '3d';
    fitWorld?: boolean;
    autoPlay?: boolean;
  } | null>(() =>
    initialUrl?.hostileScenarioId === GLOBAL_DOOMSDAY_SCENARIO_ID
      ? {
          point: { lat: 20, lon: 12 },
          zoom: 0.9,
          nonce: 1,
          forceProjection: '2d',
          fitWorld: true,
          autoPlay: true,
        }
      : null
  );

  // Persist user coordinates and shelter profile locally for instant offline reload
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ userPoint, shelterType }));
    } catch {
      // ignore storage errors
    }
  }, [userPoint, shelterType]);

  const { city: nearestCity, distanceKm: distanceToCityKm } = useMemo(
    () => findNearestCity(userPoint),
    [userPoint]
  );

  const doctrine = useMemo(
    () => getCountryDoctrine(nearestCity.countryCode),
    [nearestCity.countryCode]
  );

  const hostileScenarios = useMemo(
    () => getHostileScenariosForCountry(nearestCity.countryCode, nearestCity),
    [nearestCity]
  );

  const activeHostileScenario = useMemo(() => {
    if (activeHostileScenarioId === GLOBAL_DOOMSDAY_SCENARIO_ID) {
      return GLOBAL_DOOMSDAY_SCENARIO;
    }
    return hostileScenarios.find((s) => s.id === activeHostileScenarioId) ?? null;
  }, [hostileScenarios, activeHostileScenarioId]);

  // If user switches to another country and had a country-specific scenario active, switch cleanly to that country's primary scenario
  useEffect(() => {
    if (
      activeHostileScenarioId &&
      activeHostileScenarioId !== GLOBAL_DOOMSDAY_SCENARIO_ID &&
      !hostileScenarios.some((s) => s.id === activeHostileScenarioId)
    ) {
      setActiveHostileScenarioId(hostileScenarios[0]?.id ?? null);
    }
  }, [hostileScenarios, activeHostileScenarioId]);

  // Fetch ultra-lightweight wind vector for the active detonation Ground Zero (with stale-request protection)
  const windRequestIdRef = useRef(0);
  const regionalWindRequestIdRef = useRef(0);

  const windAnchorPoint = useMemo<GeoPoint>(() => {
    if (mode === 'supervolcano') {
      const site =
        SUPERVOLCANO_SITES.find((s) => s.id === supervolcano.siteId) ??
        SUPERVOLCANO_SITES[0];
      return { lat: site.lat, lon: site.lon };
    }
    if (mode === 'nuclear' && activeHostileScenario && activeHostileScenario.incomingTargets.length > 0) {
      let closest = activeHostileScenario.incomingTargets[0];
      let bestDist = Infinity;
      for (const t of activeHostileScenario.incomingTargets) {
        const d = haversineKm(userPoint, { lat: t.lat, lon: t.lon });
        if (d < bestDist) {
          bestDist = d;
          closest = t;
        }
      }
      return { lat: closest.lat, lon: closest.lon };
    }
    if (
      customGroundZero &&
      ((mode === 'nuclear' && nuclear.targetAnchor === 'custom-pin') ||
        (mode === 'meteor' && meteor.targetAnchor === 'custom-pin'))
    ) {
      return customGroundZero;
    }
    if (mode === 'nuclear' && (nuclear.scenarioId === 'direct-local' || nuclear.targetAnchor === 'user-location')) {
      return userPoint;
    }
    return { lat: nearestCity.lat, lon: nearestCity.lon };
  }, [
    mode,
    supervolcano.siteId,
    activeHostileScenario,
    customGroundZero,
    nuclear.targetAnchor,
    nuclear.scenarioId,
    meteor.targetAnchor,
    userPoint,
    nearestCity.lat,
    nearestCity.lon,
  ]);

  // Build spatial sample points (active strike nodes + 3x3 regional grid, or 16-point planetary grid for global exchange)
  const regionalWindSamplePoints = useMemo<GeoPoint[]>(() => {
    if (mode === 'nuclear' && activeHostileScenario?.isGlobalAllOut) {
      return [
        { lat: 45, lon: -100 },
        { lat: 38, lon: -77 },
        { lat: 51, lon: 0 },
        { lat: 52, lon: 13 },
        { lat: 56, lon: 38 },
        { lat: 55, lon: 75 },
        { lat: 52, lon: 135 },
        { lat: 40, lon: 116 },
        { lat: 35, lon: 139 },
        { lat: 28, lon: 77 },
        { lat: 33, lon: 73 },
        { lat: 35, lon: 51 },
        { lat: 32, lon: 35 },
        { lat: -25, lon: 135 },
        { lat: -23, lon: -46 },
        { lat: 21, lon: -158 },
      ];
    }

    const pts: GeoPoint[] = [];
    if (mode === 'nuclear' && activeHostileScenario) {
      for (const t of activeHostileScenario.incomingTargets) {
        pts.push({ lat: t.lat, lon: t.lon });
      }
    }
    const gridCenter = mapViewCenter ?? windAnchorPoint;
    const latStep = 7.5;
    const lonStep = 11.5;
    for (const dLat of [-latStep, 0, latStep]) {
      for (const dLon of [-lonStep, 0, lonStep]) {
        const lat = Math.max(-72, Math.min(72, gridCenter.lat + dLat));
        let lon = gridCenter.lon + dLon;
        if (lon > 179) lon -= 360;
        if (lon < -179) lon += 360;
        pts.push({ lat: +lat.toFixed(2), lon: +lon.toFixed(2) });
      }
    }
    return pts;
  }, [
    mode,
    activeHostileScenario,
    windAnchorPoint.lat,
    windAnchorPoint.lon,
    mapViewCenter?.lat,
    mapViewCenter?.lon,
  ]);

  const syncWind = useCallback(
    async (targetPt: GeoPoint, offlineOnly: boolean, forceRefresh = false) => {
      const reqId = ++windRequestIdRef.current;
      const vec = await fetchLightweightWind(targetPt, offlineOnly, forceRefresh);
      if (reqId !== windRequestIdRef.current) return; // ignore stale response after rapid location switch
      setWind(vec);
      if (vec.bytesUsed > 0) {
        setTotalBytesUsed((prev) => prev + vec.bytesUsed);
      }
    },
    []
  );

  const syncRegionalWind = useCallback(
    async (pts: GeoPoint[], offlineOnly: boolean, forceRefresh = false) => {
      const reqId = ++regionalWindRequestIdRef.current;
      const { nodes, bytesUsed } = await fetchRegionalWindField(pts, offlineOnly, forceRefresh);
      if (reqId !== regionalWindRequestIdRef.current) return;
      setRegionalWindField(nodes);
      if (bytesUsed > 0) {
        setTotalBytesUsed((prev) => prev + bytesUsed);
      }
    },
    []
  );

  useEffect(() => {
    void syncWind(windAnchorPoint, lowDataMode, false);
  }, [windAnchorPoint.lat, windAnchorPoint.lon, lowDataMode, syncWind]);

  useEffect(() => {
    void syncRegionalWind(regionalWindSamplePoints, lowDataMode, false);
  }, [regionalWindSamplePoints, lowDataMode, syncRegionalWind]);

  // Run physics simulation reactively
  const simulationResult = useMemo(
    () =>
      runCatastropheSimulation({
        mode,
        userPoint,
        customGroundZero,
        customGroundZeroLabel,
        nuclear,
        meteor,
        supervolcano,
        wind,
        regionalWindField,
        elapsedHours,
        activeHostileScenario,
      }),
    [
      mode,
      userPoint,
      customGroundZero,
      customGroundZeroLabel,
      nuclear,
      meteor,
      supervolcano,
      wind,
      regionalWindField,
      elapsedHours,
      activeHostileScenario,
    ]
  );

  const focusMap = useCallback((point: GeoPoint, zoom = 6.5) => {
    setMapFocusTrigger({ point, zoom, nonce: Date.now() });
  }, []);

  const handleMapPanRegion = useCallback((pt: GeoPoint) => {
    setMapViewCenter((prev) => {
      if (prev && Math.hypot(prev.lat - pt.lat, prev.lon - pt.lon) < 5) {
        return prev;
      }
      return pt;
    });
  }, []);

  const handleTestOceanImpact = useCallback(() => {
    const oceanPt = findNearestOceanPoint(userPoint);
    setActiveHostileScenarioId(null);
    setMode('meteor');
    setCustomGroundZero(oceanPt);
    setCustomGroundZeroLabel('Offshore Ocean Splashdown');
    setMeteor((prev) => ({
      ...prev,
      presetId: prev.diameterM < 250 ? 'regional-killer' : prev.presetId,
      diameterM: Math.max(300, prev.diameterM),
      targetAnchor: 'custom-pin',
    }));
    setActiveSection('command');
    focusMap(
      {
        lat: (userPoint.lat + oceanPt.lat) / 2,
        lon: (userPoint.lon + oceanPt.lon) / 2,
      },
      4.2
    );
  }, [userPoint, focusMap]);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams();
    params.set('lat', userPoint.lat.toFixed(3));
    params.set('lon', userPoint.lon.toFixed(3));
    params.set('mode', mode);
    params.set('shelter', shelterType);
    if (mode === 'nuclear') {
      params.set('yield', String(nuclear.yieldKt));
      params.set('burst', nuclear.burstType);
    } else if (mode === 'meteor') {
      params.set('diam', String(meteor.diameterM));
    } else {
      params.set('volc', supervolcano.siteId);
    }
    if (customGroundZero) {
      params.set('gzlat', customGroundZero.lat.toFixed(3));
      params.set('gzlon', customGroundZero.lon.toFixed(3));
    }
    if (activeHostileScenarioId) {
      params.set('scen', activeHostileScenarioId);
    }
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  }, [
    userPoint,
    mode,
    shelterType,
    nuclear.yieldKt,
    nuclear.burstType,
    meteor.diameterM,
    supervolcano.siteId,
    customGroundZero,
    activeHostileScenarioId,
  ]);

  const handleActivateHostileScenario = useCallback(
    (scenario: HostileAttackScenario) => {
      setMode('nuclear');
      setActiveHostileScenarioId(scenario.id);
      // Frame the attacked country cleanly and start 72-hour unfolding playback from T+0
      const avgLat =
        scenario.incomingTargets.reduce((s, t) => s + t.lat, 0) /
        Math.max(1, scenario.incomingTargets.length);
      const avgLon =
        scenario.incomingTargets.reduce((s, t) => s + t.lon, 0) /
        Math.max(1, scenario.incomingTargets.length);
      const lonSpan =
        Math.max(...scenario.incomingTargets.map((t) => t.lon)) -
        Math.min(...scenario.incomingTargets.map((t) => t.lon));
      setMapFocusTrigger({
        point: { lat: avgLat, lon: avgLon },
        zoom: lonSpan > 60 ? 1.5 : lonSpan > 25 ? 2.8 : 4.6,
        nonce: Date.now(),
        autoPlay: true,
      });
    },
    []
  );

  const handleShowGlobalExchange = useCallback(() => {
    if (activeHostileScenario?.isGlobalAllOut) {
      setMapFocusTrigger({
        point: { lat: 20, lon: 12 },
        zoom: 0.9,
        nonce: Date.now(),
        forceProjection: '2d',
        fitWorld: true,
      });
      return;
    }
    const midLat = 36;
    const midLon = activeHostileScenario
      ? (activeHostileScenario.defenderOrigin.lon + activeHostileScenario.aggressorOrigin.lon) / 2
      : 0;
    focusMap({ lat: midLat, lon: midLon }, 1.25);
  }, [activeHostileScenario, focusMap]);

  const handleActivateMotherFckerScenario = useCallback(() => {
    setMode('nuclear');
    if (activeSection !== 'command' && activeSection !== 'scenarios') {
      setActiveSection('command');
    }
    setActiveHostileScenarioId(GLOBAL_DOOMSDAY_SCENARIO_ID);
    setCustomGroundZero(null);
    setCustomGroundZeroLabel(null);
    setMapViewCenter({ lat: 20, lon: 12 });
    setMapFocusTrigger({
      point: { lat: 20, lon: 12 },
      zoom: 0.9,
      nonce: Date.now(),
      forceProjection: '2d',
      fitWorld: true,
      autoPlay: true,
    });
    setMobileControlsOpen(false);
  }, [activeSection]);

  const handleSelectCity = (city: GlobalCity) => {
    // Place user in nearby metro suburbs (~14 km out) on verified land so coastal European cities stay ashore
    const offsets: Array<[number, number]> = [
      [0.11, -0.12],
      [0.11, 0.12],
      [-0.11, -0.12],
      [-0.11, 0.12],
      [0.04, 0.0],
    ];
    let suburbanPt: GeoPoint = { lat: city.lat, lon: city.lon };
    for (const [dLat, dLon] of offsets) {
      const cand: GeoPoint = {
        lat: +(city.lat + dLat).toFixed(4),
        lon: +(city.lon + dLon).toFixed(4),
      };
      if (isPointOnLand(cand)) {
        suburbanPt = cand;
        break;
      }
    }
    setUserPoint(suburbanPt);
    setCustomGroundZero(null);
    setMapViewCenter(null);
    setLocationError(null);
    focusMap({ lat: city.lat, lon: city.lon }, 6.8);
  };

  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is unavailable in this browser. Search a city or tap "Pin Me" on the map.');
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt: GeoPoint = {
          lat: +pos.coords.latitude.toFixed(4),
          lon: +pos.coords.longitude.toFixed(4),
        };
        setUserPoint(pt);
        setCustomGroundZero(null);
        setLocating(false);
        focusMap(pt, 7.2);
      },
      () => {
        setLocating(false);
        setLocationError('Location permission denied. Search any global city or tap "Pin Me" on the map.');
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );
  };

  const handleModeChange = (nextMode: CatastropheMode) => {
    setMode(nextMode);
    if (nextMode === 'supervolcano') {
      const site =
        SUPERVOLCANO_SITES.find((s) => s.id === supervolcano.siteId) ??
        SUPERVOLCANO_SITES[0];
      focusMap({ lat: site.lat, lon: site.lon }, 2.6);
    } else {
      focusMap(userPoint, 6.5);
    }
  };

  const handleSupervolcanoChange = (next: SupervolcanoConfig) => {
    setSupervolcano(next);
    const site = SUPERVOLCANO_SITES.find((s) => s.id === next.siteId);
    if (site) {
      focusMap({ lat: site.lat, lon: site.lon }, 2.6);
    }
  };

  const handleSetCustomGroundZero = (pt: GeoPoint) => {
    setActiveHostileScenarioId(null);
    setCustomGroundZero(pt);
    setCustomGroundZeroLabel(null);
    setMapViewCenter(pt);
    if (mode === 'supervolcano') {
      setMode('nuclear');
      setNuclear((prev) => ({
        ...prev,
        scenarioId: prev.scenarioId === 'direct-local' ? 'nearest-city' : prev.scenarioId,
        targetAnchor: 'custom-pin',
      }));
    } else if (mode === 'nuclear') {
      setNuclear((prev) => ({
        ...prev,
        scenarioId: prev.scenarioId === 'direct-local' ? 'nearest-city' : prev.scenarioId,
        targetAnchor: 'custom-pin',
      }));
    } else if (mode === 'meteor') {
      setMeteor((prev) => ({ ...prev, targetAnchor: 'custom-pin' }));
    }
  };

  const handleHeaderPrimaryAction = async () => {
    if (isInstalled) {
      handleLocateUser();
      return;
    }
    if (isInstallable) {
      const ok = await install();
      if (!ok) setInstallModalOpen(true);
    } else {
      setInstallModalOpen(true);
    }
  };

  const handleSelectNavSection = (id: ActiveSection) => {
    setActiveSection(id);
    if (id === 'direct-hit') {
      setMode('nuclear');
      setActiveHostileScenarioId(null);
      focusMap(simulationResult.groundZero, nuclear.yieldKt >= 5000 ? 6.5 : 10);
    }
  };

  const navItems: Array<{ id: ActiveSection; label: string }> = [
    { id: 'command', label: 'Command Map' },
    { id: 'direct-hit', label: 'Direct HIT' },
    { id: 'scenarios', label: 'Attack Scenarios' },
    { id: 'evacuation', label: 'Evacuation Plan' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#07090E] text-slate-100">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 bg-[#07090E]/95 border-b border-[#1F2A3C] px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-3 lg:gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#command"
          onClick={(e) => {
            e.preventDefault();
            setActiveSection('command');
          }}
          className="font-display text-sm sm:text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
        >
          We Are All Screwed
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-400"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNavSection(item.id)}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeSection === item.id
                  ? 'text-cyan-200 border-cyan-400'
                  : 'border-transparent hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Header actions (PayPal Donate + Install/Locate) */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="https://www.paypal.com/donate/?business=wireguysny%40gmail.com&no_recurring=0&item_name=Support+We+Are+All+Screwed+Simulator&currency_code=USD"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs font-semibold bg-[#FFC439] hover:bg-[#FFD166] text-[#07090E] transition-colors whitespace-nowrap shrink-0"
          >
            <Heart className="w-3.5 h-3.5 fill-[#003087] text-[#003087] shrink-0" />
            <span>Donate</span>
          </a>
          <button
            type="button"
            onClick={handleHeaderPrimaryAction}
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-[#07090E] transition-colors whitespace-nowrap shrink-0"
          >
            {isInstalled ? (
              <>
                <LocateFixed className="w-3.5 h-3.5" />
                Locate Me
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                Install App
              </>
            )}
          </button>
        </div>
      </header>

      {/* Mobile Compact Section & Controls Bar (non-sticky so sticky height stays <= 15% on mobile) */}
      <div className="md:hidden border-b border-[#1F2A3C] bg-[#0B0F18] px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-1.5">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNavSection(item.id)}
              className={`px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                activeSection === item.id
                  ? 'bg-cyan-500/20 text-cyan-100 border-cyan-500/40'
                  : 'text-slate-400 border-transparent'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setMobileControlsOpen((v) => !v)}
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#07090E] border border-[#1F2A3C] text-slate-200 whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
          Controls
        </button>
      </div>

      {/* Main NASA Asymmetric Split Console */}
      <main className="flex-1 flex flex-col lg:flex-row gap-3 p-3 lg:p-4 max-w-[1720px] w-full mx-auto">
        {/* Left Control Column (always visible on desktop, toggleable drawer on mobile) */}
        <div className={`${mobileControlsOpen ? 'block' : 'hidden'} lg:block`}>
          <ControlSidebar
            mode={mode}
            onModeChange={handleModeChange}
            userPoint={userPoint}
            nearestCity={nearestCity}
            distanceToCityKm={distanceToCityKm}
            onSelectCity={(c) => {
              handleSelectCity(c);
              setMobileControlsOpen(false);
            }}
            onLocateUser={handleLocateUser}
            locating={locating}
            locationError={locationError}
            nuclear={nuclear}
            onNuclearChange={(next) => {
              setActiveHostileScenarioId(null);
              setNuclear(next);
            }}
            meteor={meteor}
            onMeteorChange={setMeteor}
            supervolcano={supervolcano}
            onSupervolcanoChange={handleSupervolcanoChange}
            wind={wind}
            lowDataMode={lowDataMode}
            onToggleLowData={() => setLowDataMode((v) => !v)}
            onRefreshLiveWind={() => {
              void syncWind(windAnchorPoint, false, true);
              void syncRegionalWind(regionalWindSamplePoints, false, true);
            }}
            onManualWindChange={(dirDeg, speedKmh) =>
              setWind((prev) => ({
                ...prev,
                jetDirDeg: dirDeg,
                jetSpeedKmh: speedKmh,
                source: 'manual-override',
                updatedAt: 'Manual Override',
              }))
            }
            totalBytesUsed={totalBytesUsed}
            onTestOceanImpact={handleTestOceanImpact}
            onActivateGlobalDoomsday={handleActivateMotherFckerScenario}
            isGlobalDoomsdayActive={activeHostileScenarioId === GLOBAL_DOOMSDAY_SCENARIO_ID}
          />
        </div>

        {/* Center/Right Tactical Viewport & Telemetry Panels */}
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          {/* Mission Context Bar (unboxed metadata + Share Result action) */}
          <div className="bg-[#0B0F18] border border-[#1F2A3C] px-4 py-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-slate-300">
              <span className="font-semibold text-slate-100">
                {simulationResult.groundZeroLabel}
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-400">
                {simulationResult.activeHostileScenario?.isGlobalAllOut
                  ? 'All 9 Nuclear Powers + NATO / Regional Coalitions'
                  : `${doctrine.countryName} (${doctrine.nuclearStatus})`}
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums text-cyan-300">
                {simulationResult.activeHostileScenario?.globalEventMeta
                  ? `${simulationResult.strikes.length} Complexes · ${simulationResult.activeHostileScenario.globalEventMeta.totalWarheadsDeployed.toLocaleString()} Warheads`
                  : `${simulationResult.strikes.length} ${
                      simulationResult.strikes.length === 1 ? 'Impact Node' : 'Strike Nodes'
                    }`}
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-400">
              <span>{lowDataMode || !isOnline ? '50m Offline Atlas' : '50m Atlas · Live Map'}</span>
              <span aria-hidden="true">/</span>
              <span>
                MET T+{elapsedHours < 24 ? `${elapsedHours}h` : `${(elapsedHours / 24).toFixed(1)}d`}
              </span>
              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 font-sans text-xs font-medium text-cyan-200 bg-cyan-500/15 border border-cyan-500/45 hover:bg-cyan-500/25 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share Result
              </button>
            </div>
          </div>

          {/* Primary Interactive Map Viewport (visible in Command Map, Direct HIT & Attack Scenarios) */}
          {(activeSection === 'command' ||
            activeSection === 'direct-hit' ||
            activeSection === 'scenarios') && (
            <div
              className={`${
                activeSection === 'scenarios' || activeSection === 'direct-hit'
                  ? 'h-[370px] sm:h-[430px]'
                  : 'h-[440px] sm:h-[510px] xl:h-[540px]'
              } flex flex-col`}
            >
              <TacticalMap
                result={simulationResult}
                wind={wind}
                regionalWindField={regionalWindField}
                elapsedHours={elapsedHours}
                lowDataMode={lowDataMode}
                isOnline={isOnline}
                onElapsedHoursChange={setElapsedHours}
                onSetUserPoint={(pt) => {
                  setUserPoint(pt);
                  setLocationError(null);
                }}
                onSetCustomGroundZero={handleSetCustomGroundZero}
                onMapPanRegion={handleMapPanRegion}
                mapFocusTrigger={mapFocusTrigger}
              />
            </div>
          )}

          {/* Live Atmospheric / Tsunami Scale Cross-Section Visualizer */}
          {(activeSection === 'command' || activeSection === 'direct-hit') && (
            <ImpactScaleVisualizer result={simulationResult} wind={wind} />
          )}

          {/* Direct HIT Dedicated Warhead & Location Simulator OR Mission Control Telemetry Panels */}
          {activeSection === 'direct-hit' ? (
            <DirectHitPanel
              result={simulationResult}
              userPoint={userPoint}
              nearestCity={nearestCity}
              yieldKt={nuclear.yieldKt}
              burstType={nuclear.burstType}
              wind={wind}
              onSelectTargetLocation={(pt, label, isUserLoc) => {
                setMode('nuclear');
                setActiveHostileScenarioId(null);
                if (isUserLoc) {
                  setCustomGroundZero(null);
                  setCustomGroundZeroLabel(null);
                  setNuclear((prev) => ({
                    ...prev,
                    scenarioId: 'direct-local',
                    targetAnchor: 'user-location',
                  }));
                } else {
                  setCustomGroundZero(pt);
                  setCustomGroundZeroLabel(`${label} — Direct HIT`);
                  setNuclear((prev) => ({
                    ...prev,
                    scenarioId: 'nearest-city',
                    targetAnchor: 'custom-pin',
                  }));
                }
              }}
              onYieldChange={(nextYield) => {
                setMode('nuclear');
                setActiveHostileScenarioId(null);
                setNuclear((prev) => ({ ...prev, yieldKt: nextYield }));
              }}
              onBurstTypeChange={(nextBurst) => {
                setMode('nuclear');
                setActiveHostileScenarioId(null);
                setNuclear((prev) => ({ ...prev, burstType: nextBurst }));
              }}
              onFocusTarget={(pt, z) => focusMap(pt, z ?? 10)}
            />
          ) : (
            <TelemetryDeck
              result={simulationResult}
              doctrine={doctrine}
              wind={wind}
              onFocusPoint={(pt, z) => {
                if (activeSection !== 'command' && activeSection !== 'scenarios') {
                  setActiveSection('command');
                }
                focusMap(pt, z ?? 7.5);
              }}
              activeSection={activeSection}
              hostileScenarios={hostileScenarios}
              activeHostileScenarioId={activeHostileScenarioId}
              onActivateHostileScenario={handleActivateHostileScenario}
              onClearHostileScenario={() => setActiveHostileScenarioId(null)}
              onShowGlobalExchange={handleShowGlobalExchange}
              onActivateGlobalDoomsday={handleActivateMotherFckerScenario}
              isGlobalDoomsdayActive={activeHostileScenarioId === GLOBAL_DOOMSDAY_SCENARIO_ID}
              shelterType={shelterType}
              onShelterTypeChange={setShelterType}
            />
          )}
        </div>
      </main>

      {/* Methodology FAQ & Straight-Talk Safety Disclaimer */}
      <MethodologyDisclaimer />

      {/* Community Contributions & Bug-Spotting Credits */}
      <ContributionsSection />

      {/* Minimal Utility Footer */}
      <footer className="border-t border-[#1F2A3C] bg-[#0B0F18] px-4 lg:px-6 py-3">
        <div className="max-w-[1720px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1 text-center sm:text-left">
            <span className="font-semibold text-slate-200">We Are All Screwed</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span>
              Created by <span className="text-slate-200 font-medium">Brian McLoughlin</span> at{' '}
              <a
                href="mailto:Brian@BrianMcloughlin.me"
                className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 transition-colors"
              >
                Brian@BrianMcloughlin.me
              </a>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span>Educational catastrophe &amp; preparedness simulator running 100% in your browser.</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <a
              href="#methodology-faq"
              className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 transition-colors"
            >
              FAQ &amp; Disclaimer
            </a>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <a
              href="#contributions"
              className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 transition-colors"
            >
              Contributions
            </a>
          </div>
          <a
            href="https://www.paypal.com/donate/?business=wireguysny%40gmail.com&no_recurring=0&item_name=Support+We+Are+All+Screwed+Simulator&currency_code=USD"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold bg-[#FFC439] hover:bg-[#FFD166] text-[#07090E] transition-colors whitespace-nowrap shrink-0"
          >
            <Heart className="w-3.5 h-3.5 fill-[#003087] text-[#003087] shrink-0" />
            <span>Donate via PayPal</span>
          </a>
        </div>
      </footer>

      {/* Offline Connectivity Indicator (Required by PWA integration) */}
      {!isOnline && (
        <div className="fixed bottom-3 left-3 z-40 flex items-center gap-2 bg-amber-500/95 text-[#07090E] px-3 py-1.5 text-xs font-semibold shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          Offline Mode — Using cached offline map & atmospheric wind model
        </div>
      )}

      {/* Shareable Survival Report Card Modal */}
      <ShareResultModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        result={simulationResult}
        doctrine={doctrine}
        shelterType={shelterType}
        shareUrl={shareUrl}
      />

      {/* Native Android / iOS PWA Install Modal */}
      <PWAInstallModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        isInstallable={isInstallable}
        isIOS={isIOS}
        isAndroid={isAndroid}
        onTriggerInstall={install}
      />
    </div>
  );
}
