import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Crosshair,
  Flame,
  Heart,
  LocateFixed,
  Mountain,
  Radiation,
  Search,
  Skull,
  Sparkles,
  Waves,
  WifiOff,
  Wind,
} from 'lucide-react';
import {
  BurstType,
  CatastropheMode,
  GeoPoint,
  GlobalCity,
  MeteorComposition,
  MeteorConfig,
  NuclearConfig,
  NuclearScenarioId,
  SupervolcanoConfig,
  TargetAnchor,
  WindVector,
} from '../types/simulation';
import {
  GLOBAL_CITIES,
  METEOR_PRESETS,
  NUCLEAR_WARHEAD_PRESETS,
  SUPERVOLCANO_SITES,
} from '../data/globalData';
import { bearingToCompass } from '../engine/physics';

interface ControlSidebarProps {
  mode: CatastropheMode;
  onModeChange: (mode: CatastropheMode) => void;
  userPoint: GeoPoint;
  nearestCity: GlobalCity;
  distanceToCityKm: number;
  onSelectCity: (city: GlobalCity) => void;
  onLocateUser: () => void;
  locating: boolean;
  locationError: string | null;
  nuclear: NuclearConfig;
  onNuclearChange: (next: NuclearConfig) => void;
  meteor: MeteorConfig;
  onMeteorChange: (next: MeteorConfig) => void;
  supervolcano: SupervolcanoConfig;
  onSupervolcanoChange: (next: SupervolcanoConfig) => void;
  wind: WindVector;
  lowDataMode: boolean;
  onToggleLowData: () => void;
  onRefreshLiveWind: () => void;
  onManualWindChange: (dirDeg: number, speedKmh: number) => void;
  totalBytesUsed: number;
  onTestOceanImpact?: () => void;
  onActivateGlobalDoomsday?: () => void;
  isGlobalDoomsdayActive?: boolean;
}

const NUCLEAR_SCENARIOS: Array<{ id: NuclearScenarioId; label: string; detail: string }> = [
  { id: 'nearest-city', label: 'Nearest Major City Strike', detail: 'Single strategic detonation on closest metro center' },
  { id: 'direct-local', label: 'Direct Strike on Your Location', detail: 'Detonation directly over your coordinates' },
  { id: 'counterforce', label: 'Counterforce Military Strike', detail: 'Multi-warhead surface bursts on bases & C2 nodes' },
  { id: 'full-exchange', label: 'Full Strategic Exchange', detail: 'Nationwide countervalue + retaliatory barrage' },
  { id: 'tactical-escalation', label: 'Regional Tactical Escalation', detail: 'Lower-yield strikes along ports & corridors' },
];

export const ControlSidebar: React.FC<ControlSidebarProps> = ({
  mode,
  onModeChange,
  userPoint,
  nearestCity,
  distanceToCityKm,
  onSelectCity,
  onLocateUser,
  locating,
  locationError,
  nuclear,
  onNuclearChange,
  meteor,
  onMeteorChange,
  supervolcano,
  onSupervolcanoChange,
  wind,
  lowDataMode,
  onToggleLowData,
  onRefreshLiveWind,
  onManualWindChange,
  totalBytesUsed,
  onTestOceanImpact,
  onActivateGlobalDoomsday,
  isGlobalDoomsdayActive = false,
}) => {
  const [cityQuery, setCityQuery] = useState('');
  const [offlineCacheLabel, setOfflineCacheLabel] = useState('~2.4 MB bundled');

  useEffect(() => {
    let cancelled = false;

    async function measureOfflineFootprint() {
      try {
        let cacheBytes = 0;

        if (typeof caches !== 'undefined') {
          const names = await caches.keys();
          for (const name of names) {
            const cache = await caches.open(name);
            const requests = await cache.keys();
            for (const req of requests) {
              const res = await cache.match(req);
              if (!res) continue;
              const lenHeader = res.headers.get('content-length');
              if (lenHeader && Number.isFinite(Number(lenHeader))) {
                cacheBytes += Number(lenHeader);
              } else {
                const clone = res.clone();
                const buf = await clone.arrayBuffer();
                cacheBytes += buf.byteLength;
              }
            }
          }
        }

        if (cacheBytes === 0 && typeof navigator !== 'undefined' && navigator.storage?.estimate) {
          const est = await navigator.storage.estimate();
          if (est.usage && est.usage > 64 * 1024) {
            cacheBytes = est.usage;
          }
        }

        if (!cancelled && cacheBytes > 0) {
          const mb = cacheBytes / (1024 * 1024);
          setOfflineCacheLabel(
            mb >= 0.1 ? `${mb.toFixed(1)} MB cached` : `${Math.round(cacheBytes / 1024)} KB cached`
          );
        }
      } catch {
        // Keep ~2.4 MB bundled estimate if storage API is restricted
      }
    }

    measureOfflineFootprint();
    return () => {
      cancelled = true;
    };
  }, []);
  const [showDropdown, setShowDropdown] = useState(false);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return GLOBAL_CITIES.slice(0, 10);
    return GLOBAL_CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.countryName.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
    ).slice(0, 12);
  }, [cityQuery]);

  const setTargetAnchor = (anchor: TargetAnchor) => {
    if (mode === 'nuclear') {
      onNuclearChange({
        ...nuclear,
        targetAnchor: anchor,
        scenarioId: anchor === 'user-location' ? 'direct-local' : nuclear.scenarioId === 'direct-local' ? 'nearest-city' : nuclear.scenarioId,
      });
    } else if (mode === 'meteor') {
      onMeteorChange({ ...meteor, targetAnchor: anchor });
    }
  };

  const activeAnchor: TargetAnchor =
    mode === 'nuclear' ? nuclear.targetAnchor : meteor.targetAnchor;

  return (
    <aside className="w-full lg:w-[348px] shrink-0 bg-[#0B0F18] border border-[#1F2A3C] flex flex-col overflow-y-auto">
      {/* Section 1: Location & Target Origin */}
      <div className="p-4 border-b border-[#1F2A3C] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-wider uppercase text-slate-400">
            01. Observer Location
          </h2>
          <button
            type="button"
            onClick={onLocateUser}
            disabled={locating}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-cyan-200 bg-cyan-500/15 border border-cyan-500/40 hover:bg-cyan-500/25 transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            {locating ? 'Locating...' : 'Use GPS'}
          </button>
        </div>

        {/* Search Global City */}
        <div className="relative">
          <div className="flex items-center bg-[#07090E] border border-[#1F2A3C] focus-within:border-cyan-500/70 px-2.5">
            <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <input
              type="text"
              value={cityQuery}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 160)}
              onChange={(e) => {
                setCityQuery(e.target.value);
                setShowDropdown(true);
              }}
              placeholder="Search city or country worldwide..."
              className="w-full bg-transparent px-2 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {showDropdown && (
            <div className="absolute left-0 right-0 top-full mt-1 z-30 max-h-56 overflow-y-auto bg-[#0D1320] border border-[#2B3B54] divide-y divide-[#1A2436]">
              {filteredCities.length === 0 ? (
                <div className="px-3 py-2 text-xs text-slate-400">
                  No matching city. Tap "Pin Me" on the map for any exact coordinates.
                </div>
              ) : (
                filteredCities.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onMouseDown={() => {
                      onSelectCity(c);
                      setCityQuery('');
                      setShowDropdown(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-cyan-500/10 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="text-xs font-medium text-slate-100 truncate">
                      {c.name}, {c.countryName}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 shrink-0">
                      {(c.metroPop / 1_000_000).toFixed(1)}M
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Clean Unboxed Metadata */}
        <div className="text-xs text-slate-300 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Nearest Metro</span>
            <span className="font-medium text-slate-100 truncate">
              {nearestCity.name}, {nearestCity.countryCode}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-[11px] text-slate-400">
            <span>
              {userPoint.lat.toFixed(3)}° · {userPoint.lon.toFixed(3)}°
            </span>
            <span>{distanceToCityKm.toFixed(1)} km from metro core</span>
          </div>
        </div>

        {locationError && (
          <p className="text-[11px] text-amber-400">{locationError}</p>
        )}
      </div>

      {/* Section 2: Catastrophe Mode Selector */}
      <div className="p-4 border-b border-[#1F2A3C] space-y-3">
        <h2 className="text-xs font-semibold tracking-wider uppercase text-slate-400">
          02. Event Class
        </h2>
        <div className="grid grid-cols-3 gap-1 bg-[#07090E] p-1 border border-[#1F2A3C]">
          {(
            [
              { id: 'nuclear', label: 'Nuclear', icon: Radiation },
              { id: 'meteor', label: 'Meteor', icon: Sparkles },
              { id: 'supervolcano', label: 'Volcano', icon: Mountain },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onModeChange(id)}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === id
                  ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-500/45'
                  : 'text-slate-400 hover:text-slate-100 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {label}
            </button>
          ))}
        </div>

        {/* Full-World All-Out Nuclear Exchange Scenario Trigger */}
        {onActivateGlobalDoomsday && (
          <button
            type="button"
            onClick={onActivateGlobalDoomsday}
            className={`w-full text-left px-3 py-2.5 border transition-colors ${
              isGlobalDoomsdayActive
                ? 'bg-red-600/30 border-red-400 text-red-50'
                : 'bg-red-950/45 border-red-500/60 hover:bg-red-600/25 hover:border-red-400 text-red-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-bold tracking-wide uppercase">
                <Skull className="w-4 h-4 text-red-400 shrink-0" />
                Mother F@#ker Scenario
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-red-300 shrink-0">
                {isGlobalDoomsdayActive ? '● ACTIVE' : '2D WORLD'}
              </span>
            </div>
            <div className="mt-1 text-[11px] font-mono text-red-200/80 leading-snug">
              Zooms out full 2D globe · All 9 nuclear powers · 4,380 MIRV warheads
            </div>
          </button>
        )}

        {/* Target Placement Anchor (Nuclear & Meteor) */}
        {mode !== 'supervolcano' && (
          <div className="space-y-1.5">
            <div className="text-[11px] text-slate-400">Impact Target Placement</div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setTargetAnchor('nearest-city')}
                className={`py-1.5 px-2 text-xs font-medium border transition-colors whitespace-nowrap ${
                  activeAnchor === 'nearest-city'
                    ? 'bg-slate-800 text-slate-100 border-cyan-500/50'
                    : 'bg-[#07090E] text-slate-400 border-[#1F2A3C] hover:text-slate-200'
                }`}
              >
                Hit Nearby City
              </button>
              <button
                type="button"
                onClick={() => setTargetAnchor('user-location')}
                className={`py-1.5 px-2 text-xs font-medium border transition-colors whitespace-nowrap ${
                  activeAnchor === 'user-location'
                    ? 'bg-slate-800 text-slate-100 border-red-500/50'
                    : 'bg-[#07090E] text-slate-400 border-[#1F2A3C] hover:text-slate-200'
                }`}
              >
                Hit My Location
              </button>
            </div>
            {mode === 'meteor' && onTestOceanImpact && (
              <button
                type="button"
                onClick={onTestOceanImpact}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-medium text-sky-200 bg-sky-500/15 border border-sky-500/45 hover:bg-sky-500/25 transition-colors whitespace-nowrap"
              >
                <Waves className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                Test Ocean Impact (Offshore Tsunami)
              </button>
            )}
          </div>
        )}
      </div>

      {/* Section 3: Mode-Specific Scientific Parameters */}
      <div className="p-4 border-b border-[#1F2A3C] space-y-4">
        <h2 className="text-xs font-semibold tracking-wider uppercase text-slate-400">
          03. Event Parameters
        </h2>

        {mode === 'nuclear' && (
          <>
            <div className="space-y-1.5">
              <label className="block text-[11px] text-slate-400">
                Attack / Escalation Scenario
              </label>
              <select
                value={nuclear.scenarioId}
                onChange={(e) => {
                  const id = e.target.value as NuclearScenarioId;
                  onNuclearChange({
                    ...nuclear,
                    scenarioId: id,
                    targetAnchor: id === 'direct-local' ? 'user-location' : 'nearest-city',
                    burstType: id === 'counterforce' ? 'surface' : nuclear.burstType,
                  });
                }}
                className="w-full bg-[#07090E] border border-[#1F2A3C] px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {NUCLEAR_SCENARIOS.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400">
                {NUCLEAR_SCENARIOS.find((s) => s.id === nuclear.scenarioId)?.detail}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] text-slate-400">Warhead Preset</label>
              <select
                value={
                  NUCLEAR_WARHEAD_PRESETS.find((w) => w.yieldKt === nuclear.yieldKt)?.id ?? 'custom'
                }
                onChange={(e) => {
                  const preset = NUCLEAR_WARHEAD_PRESETS.find((w) => w.id === e.target.value);
                  if (preset) {
                    onNuclearChange({
                      ...nuclear,
                      yieldKt: preset.yieldKt,
                      burstType: preset.burstType,
                    });
                  }
                }}
                className="w-full bg-[#07090E] border border-[#1F2A3C] px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {NUCLEAR_WARHEAD_PRESETS.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
                <option value="custom">Custom Yield ({nuclear.yieldKt} kt)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Yield</span>
                <span className="font-mono tabular-nums text-cyan-300 font-medium">
                  {nuclear.yieldKt >= 1000
                    ? `${(nuclear.yieldKt / 1000).toFixed(2)} Mt`
                    : `${nuclear.yieldKt} kt`}
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={10000}
                step={10}
                value={Math.min(10000, nuclear.yieldKt)}
                onChange={(e) =>
                  onNuclearChange({ ...nuclear, yieldKt: Number(e.target.value) })
                }
                className="w-full telemetry-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] text-slate-400">Detonation Altitude</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['surface', 'airburst'] as BurstType[]).map((bt) => (
                  <button
                    key={bt}
                    type="button"
                    onClick={() => onNuclearChange({ ...nuclear, burstType: bt })}
                    className={`py-1.5 px-2 text-xs font-medium border transition-colors whitespace-nowrap ${
                      nuclear.burstType === bt
                        ? 'bg-amber-500/15 text-amber-200 border-amber-500/50'
                        : 'bg-[#07090E] text-slate-400 border-[#1F2A3C] hover:text-slate-200'
                    }`}
                  >
                    {bt === 'surface' ? 'Surface (Max Fallout)' : 'Airburst (Max Blast)'}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {mode === 'meteor' && (
          <>
            <div className="space-y-1.5">
              <label className="block text-[11px] text-slate-400">Asteroid Profile</label>
              <select
                value={meteor.presetId}
                onChange={(e) => {
                  const preset = METEOR_PRESETS.find((p) => p.id === e.target.value);
                  if (preset) {
                    onMeteorChange({
                      ...meteor,
                      presetId: preset.id,
                      diameterM: preset.diameterM,
                      velocityKmS: preset.velocityKmS,
                      angleDeg: preset.angleDeg,
                      composition: preset.composition,
                    });
                  }
                }}
                className="w-full bg-[#07090E] border border-[#1F2A3C] px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {METEOR_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Diameter</span>
                <span className="font-mono tabular-nums text-cyan-300 font-medium">
                  {meteor.diameterM >= 1000
                    ? `${(meteor.diameterM / 1000).toFixed(2)} km`
                    : `${meteor.diameterM} m`}
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={2000}
                step={10}
                value={Math.min(2000, meteor.diameterM)}
                onChange={(e) =>
                  onMeteorChange({
                    ...meteor,
                    diameterM: Number(e.target.value),
                  })
                }
                className="w-full telemetry-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Entry Velocity</span>
                <span className="font-mono tabular-nums text-cyan-300 font-medium">
                  {meteor.velocityKmS} km/s
                </span>
              </div>
              <input
                type="range"
                min={11}
                max={45}
                step={1}
                value={meteor.velocityKmS}
                onChange={(e) =>
                  onMeteorChange({ ...meteor, velocityKmS: Number(e.target.value) })
                }
                className="w-full telemetry-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] text-slate-400">Composition</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'ice', label: 'Comet Ice' },
                    { id: 'porous-rock', label: 'Porous Rock' },
                    { id: 'dense-rock', label: 'Dense Stone' },
                    { id: 'iron', label: 'Solid Iron' },
                  ] as Array<{ id: MeteorComposition; label: string }>
                ).map((comp) => (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => onMeteorChange({ ...meteor, composition: comp.id })}
                    className={`py-1.5 px-2 text-xs font-medium border transition-colors whitespace-nowrap ${
                      meteor.composition === comp.id
                        ? 'bg-cyan-500/15 text-cyan-100 border-cyan-500/50'
                        : 'bg-[#07090E] text-slate-400 border-[#1F2A3C] hover:text-slate-200'
                    }`}
                  >
                    {comp.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {mode === 'supervolcano' && (
          <>
            <div className="space-y-1.5">
              <label className="block text-[11px] text-slate-400">Caldera System</label>
              <select
                value={supervolcano.siteId}
                onChange={(e) => {
                  const site = SUPERVOLCANO_SITES.find((s) => s.id === e.target.value);
                  if (site) {
                    onSupervolcanoChange({
                      siteId: site.id,
                      vei: site.vei,
                      ashVolumeKm3: site.ashVolumeKm3,
                    });
                  }
                }}
                className="w-full bg-[#07090E] border border-[#1F2A3C] px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {SUPERVOLCANO_SITES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.country} · VEI-{s.vei})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400">
                {SUPERVOLCANO_SITES.find((s) => s.id === supervolcano.siteId)?.notes}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Ejecta Ash Volume</span>
                <span className="font-mono tabular-nums text-amber-300 font-medium">
                  {supervolcano.ashVolumeKm3} km³
                </span>
              </div>
              <input
                type="range"
                min={100}
                max={3000}
                step={50}
                value={supervolcano.ashVolumeKm3}
                onChange={(e) =>
                  onSupervolcanoChange({
                    ...supervolcano,
                    ashVolumeKm3: Number(e.target.value),
                    vei: Number(e.target.value) >= 1000 ? 8 : 7,
                  })
                }
                className="w-full telemetry-slider"
              />
            </div>
          </>
        )}
      </div>

      {/* Section 4: Real-Time Wind & Low-Data Telemetry */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-wider uppercase text-slate-400 flex items-center gap-1.5">
            <Wind className="w-3.5 h-3.5 text-cyan-400" />
            04. Wind & Data Saver
          </h2>
          <button
            type="button"
            onClick={onToggleLowData}
            className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium border transition-colors whitespace-nowrap ${
              lowDataMode
                ? 'bg-emerald-500/15 text-emerald-200 border-emerald-500/40'
                : 'bg-[#07090E] text-slate-300 border-[#1F2A3C] hover:border-cyan-500/50'
            }`}
          >
            <WifiOff className="w-3 h-3" />
            {lowDataMode ? 'Offline Wind' : 'Live Wind'}
          </button>
        </div>

        <div className="bg-[#07090E] border border-[#1F2A3C] px-2.5 py-2 space-y-1 text-[11px] font-mono tabular-nums">
          <div className="flex items-center justify-between text-slate-400">
            <span>{wind.updatedAt}</span>
            <span>Wind Sync: {(totalBytesUsed / 1024).toFixed(1)} KB</span>
          </div>
          <div className="flex items-center justify-between text-slate-400 pt-1 border-t border-[#172030]">
            <span>Surface (10 m)</span>
            <span className="text-slate-200">
              From {wind.surfaceDirDeg}° ({bearingToCompass(wind.surfaceDirDeg)}) · {wind.surfaceSpeedKmh} km/h
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-400 pt-1 border-t border-[#172030]">
            <span>Offline Atlas &amp; App</span>
            <span className="text-emerald-300">{offlineCacheLabel}</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-slate-500" />
              Fallout Wind From
            </span>
            <span className="font-mono tabular-nums text-slate-100">
              {wind.jetDirDeg}° ({bearingToCompass(wind.jetDirDeg)}) → Plume {bearingToCompass((wind.jetDirDeg + 180) % 360)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={355}
            step={5}
            value={wind.jetDirDeg}
            onChange={(e) => onManualWindChange(Number(e.target.value), wind.jetSpeedKmh)}
            className="w-full telemetry-slider"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Column Steering Speed</span>
            <span className="font-mono tabular-nums text-slate-100">{wind.jetSpeedKmh} km/h</span>
          </div>
          <input
            type="range"
            min={10}
            max={160}
            step={2}
            value={wind.jetSpeedKmh}
            onChange={(e) => onManualWindChange(wind.jetDirDeg, Number(e.target.value))}
            className="w-full telemetry-slider"
          />
        </div>

        {!lowDataMode && (
          <button
            type="button"
            onClick={onRefreshLiveWind}
            className="w-full py-1.5 px-3 text-xs font-medium text-slate-200 bg-[#07090E] border border-[#1F2A3C] hover:border-cyan-500/50 transition-colors flex items-center justify-center gap-1.5"
          >
            <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
            Sync Real-Time Wind (~1 KB)
          </button>
        )}

        <div className="text-[11px] text-slate-500 leading-snug">
          Live wind via{' '}
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
          >
            Open-Meteo
          </a>{' '}
          (10 m surface &amp; 850/500/300 hPa fallout column).
        </div>

        <div className="pt-2.5 border-t border-[#1F2A3C] space-y-2">
          <a
            href="https://www.paypal.com/donate/?business=wireguysny%40gmail.com&no_recurring=0&item_name=Support+We+Are+All+Screwed+Simulator&currency_code=USD"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 px-3 text-xs font-semibold bg-[#FFC439] hover:bg-[#FFD166] text-[#07090E] transition-colors flex items-center justify-center gap-2"
          >
            <Heart className="w-3.5 h-3.5 fill-[#003087] text-[#003087] shrink-0" />
            <span>Donate via PayPal</span>
          </a>
          <p className="text-[11px] text-slate-500 text-center">
            Free &amp; ad-free simulator. Support hosting and updates.
          </p>
        </div>

        <div className="pt-2 border-t border-[#1F2A3C] text-[11px] text-slate-500 leading-relaxed flex items-start gap-2">
          <Flame className="w-3.5 h-3.5 text-amber-500/80 shrink-0 mt-0.5" />
          <span>
            Offline vector maps bundled locally (0 KB tile traffic). Simulations use Glasstone-Dolan, Earth Impact, and 7-10 decay approximations.
          </span>
        </div>
      </div>
    </aside>
  );
};
