import React, { useMemo, useState } from 'react';
import {
  Crosshair,
  Flame,
  MapPin,
  Radiation,
  Search,
  Target,
  Users,
  Wind,
} from 'lucide-react';
import {
  BurstType,
  GeoPoint,
  GlobalCity,
  SimulationResult,
  WindVector,
} from '../types/simulation';
import { GLOBAL_CITIES } from '../data/globalData';
import { bearingToCompass } from '../engine/physics';

interface DirectHitPanelProps {
  result: SimulationResult;
  userPoint: GeoPoint;
  nearestCity: GlobalCity;
  yieldKt: number;
  burstType: BurstType;
  wind: WindVector;
  onSelectTargetLocation: (pt: GeoPoint, label: string, isUserLocation?: boolean) => void;
  onYieldChange: (yieldKt: number) => void;
  onBurstTypeChange: (burstType: BurstType) => void;
  onFocusTarget: (pt: GeoPoint, zoom?: number) => void;
}

const DIRECT_HIT_WARHEADS = [
  { id: 'mini-1', label: '1 kt', name: 'Tactical Mini-Nuke', yieldKt: 1, defaultBurst: 'surface' as BurstType },
  { id: 'hiroshima-15', label: '15 kt', name: 'Hiroshima ("Little Boy")', yieldKt: 15, defaultBurst: 'airburst' as BurstType },
  { id: 'w76-100', label: '100 kt', name: 'W76 Trident SLBM', yieldKt: 100, defaultBurst: 'airburst' as BurstType },
  { id: 'w87-300', label: '300 kt', name: 'W87 Minuteman ICBM', yieldKt: 300, defaultBurst: 'surface' as BurstType },
  { id: 'topol-800', label: '800 kt', name: 'RS-24 / Topol-M', yieldKt: 800, defaultBurst: 'surface' as BurstType },
  { id: 'b83-1200', label: '1.2 Mt', name: 'B83 Strategic Bomb', yieldKt: 1200, defaultBurst: 'surface' as BurstType },
  { id: 'df5-5000', label: '5 Mt', name: 'DF-5B Heavy ICBM', yieldKt: 5000, defaultBurst: 'surface' as BurstType },
  { id: 'bravo-15000', label: '15 Mt', name: 'Castle Bravo Thermonuclear', yieldKt: 15000, defaultBurst: 'surface' as BurstType },
  { id: 'tsar-50000', label: '50 Mt', name: 'Tsar Bomba (Max Tested)', yieldKt: 50000, defaultBurst: 'airburst' as BurstType },
];

// Logarithmic slider helpers (0..1000 maps smoothly from 1 kt to 50,000 kt)
const MIN_LOG = Math.log10(1);
const MAX_LOG = Math.log10(50000);

function yieldToSlider(kt: number): number {
  const clamped = Math.max(1, Math.min(50000, kt));
  return Math.round(((Math.log10(clamped) - MIN_LOG) / (MAX_LOG - MIN_LOG)) * 1000);
}

function sliderToYield(val: number): number {
  const kt = Math.pow(10, MIN_LOG + (val / 1000) * (MAX_LOG - MIN_LOG));
  if (kt < 20) return Math.round(kt);
  if (kt < 200) return Math.round(kt / 5) * 5;
  if (kt < 2000) return Math.round(kt / 25) * 25;
  return Math.round(kt / 100) * 100;
}

function formatYield(kt: number): string {
  if (kt >= 1000) {
    const mt = kt / 1000;
    return `${mt % 1 === 0 ? mt.toFixed(0) : mt.toFixed(2)} Mt`;
  }
  return `${kt.toLocaleString()} kt`;
}

function formatNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export const DirectHitPanel: React.FC<DirectHitPanelProps> = ({
  result,
  userPoint,
  nearestCity,
  yieldKt,
  burstType,
  wind,
  onSelectTargetLocation,
  onYieldChange,
  onBurstTypeChange,
  onFocusTarget,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [latInput, setLatInput] = useState(result.groundZero.lat.toFixed(3));
  const [lonInput, setLonInput] = useState(result.groundZero.lon.toFixed(3));

  const filteredCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return GLOBAL_CITIES.slice(0, 12);
    return GLOBAL_CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.countryName.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
    ).slice(0, 14);
  }, [searchQuery]);

  const applyManualCoords = () => {
    const lat = Number(latInput);
    const lon = Number(lonInput);
    if (Number.isFinite(lat) && Number.isFinite(lon) && lat >= -85 && lat <= 85 && lon >= -180 && lon <= 180) {
      onSelectTargetLocation({ lat, lon }, `Direct HIT (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`, false);
      onFocusTarget({ lat, lon }, 11);
    }
  };

  const outerBlastKm = result.blastZones[result.blastZones.length - 1]?.radiusKm ?? 0;
  const totalBlastAreaKm2 = Math.round(Math.PI * outerBlastKm * outerBlastKm);
  const fireballKm = result.blastZones[0]?.radiusKm ?? 0;
  const maxPlume = result.plumeContours[result.plumeContours.length - 1];

  return (
    <div className="space-y-3">
      {/* Direct HIT Targeting & Warhead Configuration Console */}
      <section className="bg-[#0B0F18] border border-[#1F2A3C] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1F2A3C]">
          <div className="space-y-0.5">
            <h2 className="text-base font-display font-semibold text-slate-100 flex items-center gap-2">
              <Target className="w-4 h-4 text-red-400" />
              Direct HIT — Single Target Warhead Impact Simulator
            </h2>
            <p className="text-xs text-slate-400">
              Choose any location on Earth and select the exact warhead size to inspect blast radii, crater depth, thermal ignition, fallout plume, and casualties.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onFocusTarget(result.groundZero, yieldKt >= 5000 ? 6.5 : yieldKt >= 300 ? 10 : 14)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-cyan-200 bg-cyan-500/15 border border-cyan-500/45 hover:bg-cyan-500/25 transition-colors whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5" />
            Zoom to Ground Zero
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Column 1: Target Location Selector */}
          <div className="xl:col-span-5 space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              01. Choose Target Location
            </div>

            <div className="relative">
              <div className="flex items-center bg-[#07090E] border border-[#1F2A3C] focus-within:border-red-500/70 px-2.5">
                <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setDropdownOpen(false), 160)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setDropdownOpen(true);
                  }}
                  placeholder="Search any city worldwide for Direct HIT..."
                  className="w-full bg-transparent px-2 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              {dropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 max-h-56 overflow-y-auto bg-[#0D1320] border border-[#2B3B54] divide-y divide-[#1A2436]">
                  {filteredCities.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onMouseDown={() => {
                        onSelectTargetLocation({ lat: c.lat, lon: c.lon }, c.name, false);
                        setLatInput(c.lat.toFixed(3));
                        setLonInput(c.lon.toFixed(3));
                        setSearchQuery('');
                        setDropdownOpen(false);
                        onFocusTarget({ lat: c.lat, lon: c.lon }, yieldKt >= 5000 ? 6.5 : 10.5);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-red-500/10 flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="text-xs font-medium text-slate-100 truncate">
                        {c.name}, {c.countryName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 shrink-0">
                        {(c.metroPop / 1_000_000).toFixed(1)}M pop
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Location Anchors */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onSelectTargetLocation(userPoint, 'Your Exact Coordinates', true);
                  setLatInput(userPoint.lat.toFixed(3));
                  setLonInput(userPoint.lon.toFixed(3));
                  onFocusTarget(userPoint, 11);
                }}
                className="flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium bg-[#07090E] border border-red-500/45 text-red-200 hover:bg-red-500/15 transition-colors whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5" />
                Direct Hit on Me
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectTargetLocation({ lat: nearestCity.lat, lon: nearestCity.lon }, nearestCity.name, false);
                  setLatInput(nearestCity.lat.toFixed(3));
                  setLonInput(nearestCity.lon.toFixed(3));
                  onFocusTarget({ lat: nearestCity.lat, lon: nearestCity.lon }, 10);
                }}
                className="flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium bg-[#07090E] border border-[#1F2A3C] text-slate-200 hover:border-cyan-500/50 transition-colors truncate"
              >
                <Target className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                Hit {nearestCity.name}
              </button>
            </div>

            {/* Manual Lat / Lon Coordinate Entry */}
            <div className="grid grid-cols-5 gap-1.5 items-end">
              <div className="col-span-2">
                <label className="block text-[10px] font-mono text-slate-400 mb-1">LATITUDE</label>
                <input
                  type="text"
                  value={latInput}
                  onChange={(e) => setLatInput(e.target.value)}
                  className="w-full bg-[#07090E] border border-[#1F2A3C] px-2 py-1.5 text-xs font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[10px] font-mono text-slate-400 mb-1">LONGITUDE</label>
                <input
                  type="text"
                  value={lonInput}
                  onChange={(e) => setLonInput(e.target.value)}
                  className="w-full bg-[#07090E] border border-[#1F2A3C] px-2 py-1.5 text-xs font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <button
                type="button"
                onClick={applyManualCoords}
                className="py-1.5 px-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-[#2B3B54] transition-colors"
              >
                Set
              </button>
            </div>

            <div className="text-[11px] font-mono text-slate-400">
              Active Ground Zero: <span className="text-slate-100">{result.groundZeroLabel}</span> ({result.groundZero.lat.toFixed(3)}°, {result.groundZero.lon.toFixed(3)}°)
            </div>
          </div>

          {/* Column 2: Warhead Yield & Burst Altitude */}
          <div className="xl:col-span-7 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                02. Choose Warhead Size & Detonation Mode
              </div>
              <div className="font-mono tabular-nums text-sm font-semibold text-amber-300">
                {formatYield(yieldKt)} · {burstType === 'surface' ? 'Surface Burst' : 'Airburst'}
              </div>
            </div>

            {/* 9 Quick Warhead Size Buttons */}
            <div className="grid grid-cols-3 sm:grid-cols-3 gap-1.5">
              {DIRECT_HIT_WARHEADS.map((w) => {
                const active = yieldKt === w.yieldKt;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      onYieldChange(w.yieldKt);
                      onBurstTypeChange(w.defaultBurst);
                    }}
                    className={`p-2 text-left border transition-colors ${
                      active
                        ? 'bg-red-500/15 border-red-500/60 text-slate-100'
                        : 'bg-[#07090E] border-[#1F2A3C] text-slate-300 hover:border-cyan-500/50'
                    }`}
                  >
                    <div className={`font-mono tabular-nums text-xs font-semibold ${active ? 'text-red-300' : 'text-cyan-300'}`}>
                      {w.label}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{w.name}</div>
                  </button>
                );
              })}
            </div>

            {/* Logarithmic Precision Yield Slider + Burst Mode */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-1">
              <div className="sm:col-span-7 space-y-1">
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span>Custom Yield Slider (Log Scale)</span>
                  <span className="text-cyan-300">{yieldKt.toLocaleString()} kt TNT</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1000}
                  step={5}
                  value={yieldToSlider(yieldKt)}
                  onChange={(e) => onYieldChange(sliderToYield(Number(e.target.value)))}
                  className="w-full telemetry-slider"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500">
                  <span>1 kt</span>
                  <span>100 kt</span>
                  <span>1 Mt</span>
                  <span>10 Mt</span>
                  <span>50 Mt</span>
                </div>
              </div>

              <div className="sm:col-span-5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onBurstTypeChange('surface')}
                  className={`py-2 px-2 text-xs font-medium border transition-colors ${
                    burstType === 'surface'
                      ? 'bg-amber-500/15 text-amber-200 border-amber-500/55'
                      : 'bg-[#07090E] text-slate-400 border-[#1F2A3C] hover:text-slate-200'
                  }`}
                >
                  Surface Burst
                </button>
                <button
                  type="button"
                  onClick={() => onBurstTypeChange('airburst')}
                  className={`py-2 px-2 text-xs font-medium border transition-colors ${
                    burstType === 'airburst'
                      ? 'bg-cyan-500/15 text-cyan-200 border-cyan-500/55'
                      : 'bg-[#07090E] text-slate-400 border-[#1F2A3C] hover:text-slate-200'
                  }`}
                >
                  Airburst
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Direct HIT Impact Telemetry Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#0B0F18] border border-[#1F2A3C] p-3.5 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Estimated Deaths</span>
            <Users className="w-3.5 h-3.5 text-red-400" />
          </div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-red-400">
            {formatNum(result.estimatedDeaths)}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400">
            {formatNum(result.estimatedInjuries)} injured
          </div>
        </div>

        <div className="bg-[#0B0F18] border border-[#1F2A3C] p-3.5 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Fireball & Crater</span>
            <Flame className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="flex items-baseline">
            <span className="text-2xl font-mono font-semibold tabular-nums text-amber-300">
              {fireballKm.toFixed(2)}
            </span>
            <span className="text-[11px] font-mono text-slate-400 ml-1.5">KM RADIUS</span>
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400">
            {result.craterDiameterKm ? `Crater ${result.craterDiameterKm} km wide` : 'Airburst (No ground crater)'}
          </div>
        </div>

        <div className="bg-[#0B0F18] border border-[#1F2A3C] p-3.5 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Total Blast Area</span>
            <Radiation className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="flex items-baseline">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-100">
              {totalBlastAreaKm2.toLocaleString()}
            </span>
            <span className="text-[11px] font-mono text-slate-400 ml-1.5">KM²</span>
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400">
            1 psi shockwave to {outerBlastKm} km · Mw {result.seismicMagnitude}
          </div>
        </div>

        <div className="bg-[#0B0F18] border border-[#1F2A3C] p-3.5 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Fallout Plume Reach</span>
            <Wind className="w-3.5 h-3.5 text-amber-300" />
          </div>
          <div className="flex items-baseline">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-100">
              {maxPlume ? maxPlume.lengthKm : 0}
            </span>
            <span className="text-[11px] font-mono text-slate-400 ml-1.5">KM DOWNWIND</span>
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400">
            Drifting {bearingToCompass(result.downwindBearingDeg)} at {wind.jetSpeedKmh} km/h
          </div>
        </div>
      </div>

      {/* Detailed Concentric Destruction Radius Table & Home Comparison */}
      <section className="bg-[#0B0F18] border border-[#1F2A3C] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1F2A3C]">
          <h3 className="text-sm font-semibold text-slate-100">
            Direct HIT Concentric Destruction & Effect Breakdown
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            Your Home Distance: {result.distanceToGroundZeroKm} km · {result.survivalHeadline}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#1F2A3C] text-[11px] font-mono uppercase text-slate-400">
                <th className="py-2 pr-3 font-medium">Effect Zone</th>
                <th className="py-2 px-3 font-medium">Radius (km / mi)</th>
                <th className="py-2 px-3 font-medium">Area (km²)</th>
                <th className="py-2 pl-3 font-medium">Expected Physical & Human Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#172030]">
              {result.blastZones.map((zone) => {
                const miles = (zone.radiusKm * 0.621371).toFixed(2);
                const area = Math.round(Math.PI * zone.radiusKm * zone.radiusKm);
                return (
                  <tr key={zone.id} className="hover:bg-slate-900/40">
                    <td className="py-2.5 pr-3 font-medium text-slate-100 whitespace-nowrap">
                      <span
                        className="inline-block w-2 h-2 mr-2 align-middle"
                        style={{ backgroundColor: zone.strokeColor }}
                      />
                      {zone.label}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-200 whitespace-nowrap">
                      {zone.radiusKm} km / {miles} mi
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      {area.toLocaleString()} km²
                    </td>
                    <td className="py-2.5 pl-3 text-slate-300 leading-snug">
                      {zone.description}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
