import React from 'react';
import {
  AlertTriangle,
  Clock,
  Compass,
  Crosshair,
  Flame,
  Globe,
  Navigation,
  Shield,
  ShieldAlert,
  Skull,
  Target,
  Users,
  Waves,
} from 'lucide-react';
import {
  CountryDoctrine,
  GeoPoint,
  HostileAttackScenario,
  NuclearFactionId,
  ShelterType,
  SimulationResult,
  WindVector,
} from '../types/simulation';
import { bearingToCompass, haversineKm } from '../engine/physics';
import { ShelterPrepPanel } from './ShelterPrepPanel';

interface TelemetryDeckProps {
  result: SimulationResult;
  doctrine: CountryDoctrine;
  wind: WindVector;
  onFocusPoint: (pt: GeoPoint, zoom?: number) => void;
  activeSection: 'command' | 'scenarios' | 'evacuation';
  hostileScenarios: HostileAttackScenario[];
  activeHostileScenarioId: string | null;
  onActivateHostileScenario: (scenario: HostileAttackScenario) => void;
  onClearHostileScenario: () => void;
  onShowGlobalExchange: () => void;
  onActivateGlobalDoomsday?: () => void;
  isGlobalDoomsdayActive?: boolean;
  shelterType: ShelterType;
  onShelterTypeChange: (next: ShelterType) => void;
}

const FACTION_DOT_COLOR: Record<NuclearFactionId, string> = {
  'us-nato': '#38BDF8',
  'uk-france': '#60A5FA',
  russia: '#EF4444',
  china: '#F97316',
  dprk: '#E879F9',
  india: '#FACC15',
  pakistan: '#4ADE80',
  israel: '#2DD4BF',
  'iran-coalition': '#FB7185',
};

function formatNumber(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export const TelemetryDeck: React.FC<TelemetryDeckProps> = ({
  result,
  doctrine,
  wind,
  onFocusPoint,
  activeSection,
  hostileScenarios,
  activeHostileScenarioId,
  onActivateHostileScenario,
  onClearHostileScenario,
  onShowGlobalExchange,
  onActivateGlobalDoomsday,
  isGlobalDoomsdayActive = false,
  shelterType,
  onShelterTypeChange,
}) => {
  const statusStyles: Record<
    SimulationResult['survivalStatus'],
    { text: string; border: string; bg: string; glyph: string }
  > = {
    'direct-impact': {
      text: 'text-red-400',
      border: 'border-red-500/50',
      bg: 'bg-red-500/10',
      glyph: '✖ CRITICAL',
    },
    'shelter-immediately': {
      text: 'text-amber-400',
      border: 'border-amber-500/50',
      bg: 'bg-amber-500/10',
      glyph: '▲ SHELTER',
    },
    'evacuate-crosswind': {
      text: 'text-amber-300',
      border: 'border-amber-500/40',
      bg: 'bg-amber-500/10',
      glyph: '▲ EVACUATE / SHELTER',
    },
    'monitor-downwind': {
      text: 'text-cyan-300',
      border: 'border-cyan-500/40',
      bg: 'bg-cyan-500/10',
      glyph: '● MONITOR',
    },
    'outside-direct-zone': {
      text: 'text-emerald-400',
      border: 'border-emerald-500/40',
      bg: 'bg-emerald-500/10',
      glyph: '● CLEAR',
    },
  };

  const st = statusStyles[result.survivalStatus];

  return (
    <div className="flex flex-col gap-3">
      {/* KPI Telemetry Strip (Always visible in Command View, or full detail in subviews) */}
      <div className={`grid grid-cols-2 xl:grid-cols-4 gap-3 ${activeSection === 'scenarios' ? 'order-2' : ''}`}>
        {/* Death Total Forecast */}
        <div className="bg-[#0B0F18] border border-[#1F2A3C] p-3.5 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Forecast Death Total</span>
            <Users className="w-3.5 h-3.5 text-red-400" />
          </div>
          <div className="flex items-baseline">
            <span className="text-2xl font-mono font-semibold tabular-nums text-red-400">
              {formatNumber(result.estimatedDeaths)}
            </span>
            <span className="text-[11px] font-mono text-slate-400 ml-1.5">FATALITIES</span>
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400">
            {formatNumber(result.estimatedInjuries)} injured · {formatNumber(result.estimatedDisplaced)} displaced
          </div>
        </div>

        {/* Safe to Go Outside / Leave Timer */}
        <div className="bg-[#0B0F18] border border-[#1F2A3C] p-3.5 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Safe to Exit / Leave</span>
            <Clock className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-lg font-mono font-semibold tabular-nums text-slate-100 leading-tight pt-0.5">
            {result.safeToExitLabel}
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            {result.falloutArrivalMin
              ? `Plume arrival ~${result.falloutArrivalMin} min`
              : result.shockwaveArrivalSec
              ? `Shockwave arrival ~${result.shockwaveArrivalSec}s`
              : 'No direct plume arrival'}
          </div>
        </div>

        {/* Local Hazard at User Coordinates */}
        <div className="bg-[#0B0F18] border border-[#1F2A3C] p-3.5 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>At Your Coordinates</span>
            <AlertTriangle className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="flex items-baseline">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-100">
              {result.mode === 'nuclear'
                ? result.currentDoseRadHrAtUser.toFixed(1)
                : result.mode === 'supervolcano'
                ? result.ashThicknessCmAtUser.toFixed(1)
                : result.overpressurePsiAtUser.toFixed(1)}
            </span>
            <span className="text-[11px] font-mono text-slate-400 ml-1.5">
              {result.mode === 'nuclear'
                ? 'RAD/HR'
                : result.mode === 'supervolcano'
                ? 'CM ASH'
                : 'PSI BLAST'}
            </span>
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400">
            {result.distanceToGroundZeroKm} km {bearingToCompass(result.bearingFromGroundZeroDeg)} of GZ
            {result.globalCoolingC ? ` · ${result.globalCoolingC}°C climate` : ''}
          </div>
        </div>

        {/* Primary Recommended Safe Destination */}
        <div className="bg-[#0B0F18] border border-[#1F2A3C] p-3.5 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Nearest Safe Haven</span>
            <Navigation className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          {result.refuges[0] ? (
            <>
              <button
                type="button"
                onClick={() =>
                  onFocusPoint(
                    { lat: result.refuges[0].lat, lon: result.refuges[0].lon },
                    8
                  )
                }
                className="text-left text-base font-semibold text-emerald-300 hover:text-emerald-200 truncate block w-full"
              >
                {result.refuges[0].name}
              </button>
              <div className="text-[11px] font-mono tabular-nums text-slate-400">
                {result.refuges[0].distanceKm} km {result.refuges[0].compass} · ~
                {result.refuges[0].driveMinutes} min drive
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-400">Select a location</div>
          )}
        </div>
      </div>

      {/* Survival Assessment Strip */}
      <div className={`border ${st.border} ${st.bg} p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 ${activeSection === 'scenarios' ? 'order-3' : ''}`}>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className={`font-semibold ${st.text}`}>{st.glyph}</span>
            <span className="text-slate-500">/</span>
            <span className="text-slate-100 font-semibold font-sans text-sm">
              {result.survivalHeadline}
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed max-w-4xl">
            {result.survivalSummary}
          </p>
        </div>
        <div className="shrink-0 text-xs font-mono text-cyan-200 border border-cyan-500/30 bg-[#07090E]/70 px-3 py-2">
          Escape Vector: {result.evacuationAzimuthDeg}° ({bearingToCompass(result.evacuationAzimuthDeg)})
        </div>
      </div>

      {/* Ocean Impact Megatsunami Telemetry Banner */}
      {result.tsunamiForecast?.isOceanImpact && (
        <section
          aria-label="Ocean Impact Megatsunami Forecast"
          className="bg-sky-950/35 border border-sky-500/50 p-3.5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Waves className="w-4 h-4 text-sky-400 shrink-0" />
              <h3 className="text-sm font-semibold text-sky-100">
                Ocean Impact Megatsunami Forecast
              </h3>
            </div>
            <span
              className={`font-mono text-xs font-semibold ${
                result.tsunamiForecast.userElevationRisk === 'extreme'
                  ? 'text-red-400'
                  : result.tsunamiForecast.userElevationRisk === 'high'
                  ? 'text-amber-300'
                  : result.tsunamiForecast.userElevationRisk === 'moderate'
                  ? 'text-sky-300'
                  : 'text-emerald-400'
              }`}
            >
              {result.tsunamiForecast.userElevationRisk === 'extreme'
                ? '✖ EXTREME COASTAL RISK'
                : result.tsunamiForecast.userElevationRisk === 'high'
                ? '▲ HIGH COASTAL RISK'
                : result.tsunamiForecast.userElevationRisk === 'moderate'
                ? '▲ MODERATE SURGE RISK'
                : '● OUTSIDE PRIMARY SURGE'}
            </span>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed">
            {result.tsunamiForecast.summary}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
            <div className="bg-[#07090E]/80 border border-sky-500/30 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Coastal Run-Up</div>
              <div className="text-base font-semibold text-sky-300">
                {result.tsunamiForecast.coastalRunupHeightM} m
              </div>
              <div className="text-[10px] text-slate-400">
                ~{Math.round(result.tsunamiForecast.coastalRunupHeightM * 3.281)} ft wall
              </div>
            </div>
            <div className="bg-[#07090E]/80 border border-sky-500/30 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Deep-Water Wave</div>
              <div className="text-base font-semibold text-slate-100">
                {result.tsunamiForecast.deepWaterHeightM} m
              </div>
              <div className="text-[10px] text-slate-400">
                {result.tsunamiForecast.waveSpeedKmh} km/h speed
              </div>
            </div>
            <div className="bg-[#07090E]/80 border border-sky-500/30 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Sector Arrival ETA</div>
              <div className="text-base font-semibold text-amber-300">
                {result.tsunamiForecast.arrivalMinutesAtUser !== null
                  ? `~${result.tsunamiForecast.arrivalMinutesAtUser} min`
                  : 'Out of range'}
              </div>
              <div className="text-[10px] text-slate-400">
                Cavity {result.tsunamiForecast.cavityRadiusKm} km
              </div>
            </div>
            <div className="bg-[#07090E]/80 border border-sky-500/30 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Inland Reach</div>
              <div className="text-base font-semibold text-slate-100">
                {result.tsunamiForecast.inundationDistanceKm} km
              </div>
              <div className="text-[10px] text-slate-400">
                Max threat {result.tsunamiForecast.maxThreatRadiusKm} km
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Multi-Panel Mission Control Grid (Filtered or Expanded by Active Section) */}
      <div className={`grid grid-cols-1 xl:grid-cols-2 gap-3 ${activeSection === 'scenarios' ? 'order-1' : ''}`}>
        {/* Panel B: Evacuation Routes & Nearest Safe Places */}
        {(activeSection === 'command' || activeSection === 'evacuation') && (
          <section className="bg-[#0B0F18] border border-[#1F2A3C] p-4 space-y-3 xl:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Evacuation Corridor & Nearby Safe Destinations
                </h3>
                <p className="text-xs text-slate-400">
                  Computed perpendicular/upwind of {bearingToCompass(result.downwindBearingDeg)} plume track ({wind.jetSpeedKmh} km/h).
                </p>
              </div>
              <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
            </div>

            <div className="divide-y divide-[#1A2436] border-t border-b border-[#1F2A3C]">
              {result.refuges.map((ref, index) => (
                <div
                  key={ref.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono text-emerald-400 font-semibold">
                        0{index + 1}.
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onFocusPoint({ lat: ref.lat, lon: ref.lon }, 8.5)
                        }
                        className="font-medium text-slate-100 hover:text-cyan-300 text-left truncate transition-colors"
                      >
                        {ref.name}
                      </button>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400 truncate">{ref.kind}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {ref.rationale}
                    </p>
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums text-[11px] text-slate-300">
                    <div className="text-cyan-300 font-medium">
                      {ref.distanceKm} km {ref.compass} ({ref.bearingDeg}°)
                    </div>
                    <div className="text-slate-400">
                      Drive ~{ref.driveMinutes}m · Walk {ref.walkHours}h
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-300">
              <div className="bg-[#07090E] border border-[#1F2A3C] p-2.5">
                <div className="text-slate-400 font-mono mb-0.5">Immediate Shelter</div>
                Basement, subway, or center of concrete building away from exterior roof/walls.
              </div>
              <div className="bg-[#07090E] border border-[#1F2A3C] p-2.5">
                <div className="text-slate-400 font-mono mb-0.5">Decontamination</div>
                Remove outer clothes (removes ~90% dust); wash with soap only, never conditioner.
              </div>
              <div className="bg-[#07090E] border border-[#1F2A3C] p-2.5">
                <div className="text-slate-400 font-mono mb-0.5">Crosswind Travel</div>
                Never drive downwind along plume axis; keep car vents closed and recirculate off.
              </div>
            </div>
          </section>
        )}

        {/* Panel B2: Building Shelter Protection Factor (PF) & Offline Go-Bag Calculator */}
        {(activeSection === 'evacuation' || activeSection === 'command') && (
          <div className="xl:col-span-2">
            <ShelterPrepPanel
              result={result}
              shelterType={shelterType}
              onShelterTypeChange={onShelterTypeChange}
            />
          </div>
        )}

        {/* Panel C: Hostile Nation Attack Scenarios, Attacked Locations & National Response */}
        {(activeSection === 'command' || activeSection === 'scenarios') && (
          <section className="bg-[#0B0F18] border border-[#1F2A3C] p-4 space-y-4 xl:col-span-2">
            {/* Most Likely Hostile Nation Scenario Activation Buttons */}
            <div className="space-y-3 pb-4 border-b border-[#1F2A3C]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-semibold text-slate-100">
                    Most Likely Hostile Nation Attack Scenarios — {doctrine.countryName}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Activate a scenario to plot every incoming strike location and the national retaliatory response from {doctrine.countryName}.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {activeHostileScenarioId && (
                    <>
                      <button
                        type="button"
                        onClick={onShowGlobalExchange}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-cyan-200 bg-cyan-500/15 border border-cyan-500/45 hover:bg-cyan-500/25 transition-colors whitespace-nowrap"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        View Global Exchange
                      </button>
                      <button
                        type="button"
                        onClick={onClearHostileScenario}
                        className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-[#07090E] border border-[#1F2A3C] hover:border-slate-500 transition-colors whitespace-nowrap"
                      >
                        Reset to Single Strike
                      </button>
                    </>
                  )}
                </div>
              </div>

              {onActivateGlobalDoomsday && (
                <div
                  className={`border p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    isGlobalDoomsdayActive
                      ? 'bg-red-950/50 border-red-400/80'
                      : 'bg-[#12090D] border-red-500/45'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Skull className="w-4 h-4 text-red-400 shrink-0" />
                      <span className="text-sm font-bold text-red-100 uppercase tracking-wide">
                        Mother F@#ker Scenario — Total Global Nuclear Exchange
                      </span>
                      {isGlobalDoomsdayActive && (
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-red-300 border border-red-400/50 px-1.5 py-0.5 bg-red-500/15">
                          ● ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed max-w-4xl">
                      Resets the map to a full 2D world view and simulates a 4-wave global war-game escalation committing every nuclear-armed nation and alliance asset (US/NATO, Russia, China, UK/France, India, Pakistan, Israel, DPRK, and regional coalitions) — 4,380 deployed MIRV warheads across 91 primary strategic complexes.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onActivateGlobalDoomsday}
                    className={`shrink-0 flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider border transition-colors whitespace-nowrap ${
                      isGlobalDoomsdayActive
                        ? 'bg-red-500 text-[#07090E] border-red-300 hover:bg-red-400'
                        : 'bg-red-600/25 hover:bg-red-600/40 text-red-100 border-red-500/80'
                    }`}
                  >
                    <Skull className="w-4 h-4 shrink-0" />
                    {isGlobalDoomsdayActive ? 'Re-Center 2D World View' : 'Mother F@#ker Scenario'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {hostileScenarios.map((scenario) => {
                  const isActive = activeHostileScenarioId === scenario.id;
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => onActivateHostileScenario(scenario)}
                      className={`text-left p-3.5 border transition-colors flex flex-col justify-between gap-2.5 ${
                        isActive
                          ? 'bg-red-500/12 border-red-500/60'
                          : 'bg-[#07090E] border-[#1F2A3C] hover:border-cyan-500/50'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                          <span className={isActive ? 'text-red-300 font-semibold' : 'text-amber-400'}>
                            {isActive ? '● ACTIVE SCENARIO' : scenario.likelihoodLabel}
                          </span>
                          <span className="text-slate-400">
                            {scenario.incomingTargets.length} targets
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-slate-100 leading-snug">
                          {scenario.title}
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {scenario.triggerSummary}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[#1A2436] flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span className="text-slate-300 truncate">
                          From: {scenario.aggressorName}
                        </span>
                        <span className="text-cyan-300 shrink-0 font-semibold">
                          {isActive ? 'Active' : 'Activate'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Global War-Game Briefing (Visible when Mother F@#ker Scenario is active) */}
              {result.activeHostileScenario?.globalEventMeta && (
                <div className="bg-[#07090E] border border-red-500/50 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1F2A3C]">
                    <div className="flex items-center gap-2">
                      <Flame className="w-4 h-4 text-red-400 shrink-0" />
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-red-200">
                          Global War-Game Escalation &amp; Committed Arsenal Briefing
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          All 9 nuclear-armed states + NATO sharing + regional theater forces committed in 4 sequential waves
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Planetary Impact KPI Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono tabular-nums text-xs">
                    <div className="bg-[#0B0F18] border border-[#1F2A3C] p-2.5">
                      <div className="text-[10px] uppercase text-slate-400">Warheads Deployed</div>
                      <div className="text-base font-semibold text-red-300">
                        {result.activeHostileScenario.globalEventMeta.totalWarheadsDeployed.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-[#0B0F18] border border-[#1F2A3C] p-2.5">
                      <div className="text-[10px] uppercase text-slate-400">Total Yield</div>
                      <div className="text-base font-semibold text-amber-300">
                        {result.activeHostileScenario.globalEventMeta.totalMegatons.toLocaleString()} Mt
                      </div>
                    </div>
                    <div className="bg-[#0B0F18] border border-[#1F2A3C] p-2.5">
                      <div className="text-[10px] uppercase text-slate-400">Stratospheric Soot</div>
                      <div className="text-base font-semibold text-orange-300">
                        {result.activeHostileScenario.globalEventMeta.sootTg} Tg
                      </div>
                    </div>
                    <div className="bg-[#0B0F18] border border-[#1F2A3C] p-2.5">
                      <div className="text-[10px] uppercase text-slate-400">Nuclear Winter</div>
                      <div className="text-base font-semibold text-cyan-300">
                        {result.activeHostileScenario.globalCoolingC}°C
                      </div>
                    </div>
                    <div className="bg-[#0B0F18] border border-[#1F2A3C] p-2.5 col-span-2 sm:col-span-1">
                      <div className="text-[10px] uppercase text-slate-400">2-Yr Famine Risk</div>
                      <div className="text-xs font-semibold text-red-300 leading-tight pt-0.5">
                        {result.activeHostileScenario.globalEventMeta.nuclearWinterFamineRisk}
                      </div>
                    </div>
                  </div>

                  {/* 4 Escalation Waves */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      Chronological Escalation Sequence (4 Waves)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2">
                      {result.activeHostileScenario.globalEventMeta.phases.map((phase) => (
                        <div
                          key={phase.wave}
                          className="bg-[#0B0F18] border border-[#1F2A3C] p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                            <span className="text-red-300 font-semibold">
                              WAVE 0{phase.wave} · {phase.window}
                            </span>
                            <span className="text-slate-400">
                              ~{phase.warheadsCommitted.toLocaleString()} whd
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-slate-100 leading-snug">
                            {phase.title}
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            {phase.summary}
                          </p>
                          <div className="text-[10px] font-mono text-cyan-300/90 pt-1 border-t border-[#172030]">
                            {phase.actors}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* All Participating Nuclear Powers & Assets */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      Participating Nuclear Powers &amp; Committed Assets
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {result.activeHostileScenario.globalEventMeta.participatingPowers.map((power) => (
                        <div
                          key={power.name}
                          className="bg-[#0B0F18] border border-[#1F2A3C] p-2.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                              <span
                                className="inline-block w-2 h-2 shrink-0"
                                style={{ backgroundColor: FACTION_DOT_COLOR[power.faction] }}
                              />
                              {power.name}
                            </span>
                            <span className="font-mono text-[10px] text-amber-300 shrink-0">
                              {power.arsenalCommitted}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-snug">
                            {power.primaryAssets}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* War-Game & Published Literature Basis */}
                  <div className="pt-2 border-t border-[#1F2A3C] text-[11px] text-slate-400 leading-relaxed">
                    <span className="font-mono uppercase text-slate-300 mr-1.5">
                      War-Game &amp; Research Basis:
                    </span>
                    {result.activeHostileScenario.globalEventMeta.sourcesSummary}
                  </div>
                </div>
              )}

              {/* Active Hostile Scenario Dual-Column Breakdown: All Attacked Locations + National Response */}
              {result.activeHostileScenario && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                  {/* Column 1: All Locations Attacked (Incoming Hostile Strikes) */}
                  <div className="bg-[#07090E] border border-red-500/35 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1F2A3C]">
                      <div className="flex items-center gap-2">
                        <Target className="w-4 h-4 text-red-400 shrink-0" />
                        <div>
                          <div className="text-xs font-semibold text-red-300">
                            {result.activeHostileScenario.globalEventMeta
                              ? `Global Strategic Targets (${result.activeHostileScenario.incomingTargets.length} Complexes · ${result.activeHostileScenario.globalEventMeta.totalWarheadsDeployed.toLocaleString()} Warheads)`
                              : `Locations Attacked (${result.activeHostileScenario.incomingTargets.length} Incoming Warheads)`}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {result.activeHostileScenario.isGlobalAllOut
                              ? 'All 9 nuclear states + NATO / regional coalitions · Click any complex to zoom in'
                              : `Aggressor: ${result.activeHostileScenario.aggressorName} · Click any location to inspect on map`}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="divide-y divide-[#172030] max-h-72 overflow-y-auto pr-1">
                      {result.activeHostileScenario.incomingTargets.map((target, idx) => {
                        const distKm = Math.round(
                          haversineKm(result.userPoint, { lat: target.lat, lon: target.lon })
                        );
                        return (
                          <button
                            key={target.id}
                            type="button"
                            onClick={() =>
                              onFocusPoint({ lat: target.lat, lon: target.lon }, 7.5)
                            }
                            className="w-full py-2 text-left flex items-center justify-between gap-3 hover:bg-red-500/8 px-1.5 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-slate-100 truncate">
                                <span className="font-mono text-red-400 mr-1.5">
                                  {String(idx + 1).padStart(2, '0')}.
                                </span>
                                {target.label}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {target.targetType} · {target.burstType === 'surface' ? 'Surface Burst (Heavy Fallout)' : 'Airburst'}
                              </div>
                            </div>
                            <div className="shrink-0 text-right font-mono tabular-nums text-[11px]">
                              <div className="text-red-300 font-semibold">{target.yieldKt} kt</div>
                              <div className="text-slate-400">{distKm.toLocaleString()} km away</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Column 2: National Response from the Country You Live In */}
                  <div className="bg-[#07090E] border border-cyan-500/35 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1F2A3C]">
                      <div className="flex items-center gap-2">
                        <Crosshair className="w-4 h-4 text-cyan-400 shrink-0" />
                        <div>
                          <div className="text-xs font-semibold text-cyan-200">
                            {result.activeHostileScenario.responseHeadline}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            Timeline: {result.activeHostileScenario.responseTimeline}
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {result.activeHostileScenario.responseDescription}
                    </p>

                    {result.activeHostileScenario.responseTargets.length > 0 ? (
                      <div className="divide-y divide-[#172030] max-h-56 overflow-y-auto pr-1 border-t border-[#1F2A3C]">
                        {result.activeHostileScenario.responseTargets.map((resp, idx) => (
                          <button
                            key={resp.id}
                            type="button"
                            onClick={() =>
                              onFocusPoint({ lat: resp.lat, lon: resp.lon }, 5.5)
                            }
                            className="w-full py-2 text-left flex items-center justify-between gap-3 hover:bg-cyan-500/10 px-1.5 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-slate-100 truncate">
                                <span className="font-mono text-cyan-400 mr-1.5">
                                  {String(idx + 1).padStart(2, '0')}.
                                </span>
                                {resp.label}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {resp.country} · {resp.deliverySystem} · {resp.targetType}
                              </div>
                            </div>
                            <div className="shrink-0 text-right font-mono tabular-nums text-[11px]">
                              <div className="text-cyan-300 font-semibold">{resp.yieldKt} kt</div>
                              <div className="text-slate-400">Retaliatory</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="border border-[#1F2A3C] bg-[#0B0F18] p-3 text-xs text-slate-300 space-y-1">
                        <div className="font-semibold text-slate-100">
                          No Domestic Nuclear Retaliation ({doctrine.nuclearStatus})
                        </div>
                        <p className="text-slate-400 leading-relaxed">
                          {doctrine.countryName} maintains a non-nuclear treaty posture. National response focuses on {doctrine.civilDefenseSystem}, radiation sheltering, supply rationing, and international crisis response.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1F2A3C]">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                  <span>{doctrine.countryName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-cyan-300">{doctrine.nuclearStatus}</span>
                  <span aria-hidden="true">·</span>
                  <span>Retaliation Window: {doctrine.retaliationWindow}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-100">
                  {doctrine.doctrineName}
                </h3>
              </div>
              <div className="text-xs font-mono text-slate-400">
                Alert Network: <span className="text-slate-200">{doctrine.civilDefenseSystem}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Published National Posture
                </div>
                <p className="text-slate-300 leading-relaxed">{doctrine.publishedPosture}</p>
              </div>
              <div className="space-y-1.5">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Suspected Escalation & Response
                </div>
                <p className="text-slate-300 leading-relaxed">{doctrine.suspectedResponse}</p>
              </div>
              <div className="space-y-1.5">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                  Likely Primary Targets in Region
                </div>
                <ul className="space-y-1 text-slate-300">
                  {doctrine.likelyTargetProfile.map((t) => (
                    <li key={t} className="leading-snug">
                      — {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Active Blast Rings Reference Table */}
            <div className="pt-2 border-t border-[#1F2A3C]">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                Active Impact & Energy Telemetry ({result.energyMegatons.toLocaleString()} Mt TNT Equivalent
                {result.seismicMagnitude ? ` · Seismic Mw ${result.seismicMagnitude}` : ''}
                {result.craterDiameterKm ? ` · Crater ${result.craterDiameterKm} km` : ''})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {result.blastZones.map((zone) => (
                  <div
                    key={zone.id}
                    className="bg-[#07090E] border border-[#1F2A3C] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-100 truncate">
                        {zone.label}
                      </span>
                    </div>
                    <div className="font-mono tabular-nums text-sm font-semibold" style={{ color: zone.strokeColor }}>
                      {zone.radiusKm} km
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {zone.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
