import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckSquare,
  Droplets,
  ExternalLink,
  ShieldCheck,
  Square,
  Users,
} from 'lucide-react';
import { ShelterType, SimulationResult } from '../types/simulation';
import { SHELTER_PROFILES } from '../engine/physics';

const PREP_STORAGE_KEY = 'waas_offline_prep_v1';

interface PrepState {
  adults: number;
  children: number;
  pets: number;
  days: number;
  checkedIds: string[];
}

const DEFAULT_PREP: PrepState = {
  adults: 2,
  children: 0,
  pets: 0,
  days: 7,
  checkedIds: ['water', 'flashlight'],
};

const CHECKLIST_ITEMS = [
  { id: 'water', label: 'Stored potable water (4 L / 1 gal per person per day)' },
  { id: 'food', label: 'Non-perishable sealed food & manual can opener' },
  { id: 'masks', label: 'N95 / P100 particulate respirators (fallout & volcanic ash)' },
  { id: 'ki', label: 'Potassium Iodide (KI) thyroid blocking tablets (official dose)' },
  { id: 'radio', label: 'NOAA / AM-FM hand-crank or battery emergency radio' },
  { id: 'sealing', label: 'Heavy plastic sheeting & duct tape to seal vents/doors' },
  { id: 'flashlight', label: 'LED headlamps, flashlights & spare lithium batteries' },
  { id: 'medkit', label: 'First-aid kit, burn dressings & 14-day prescription meds' },
  { id: 'power', label: 'Charged USB power bank & offline maps installed on phone' },
  { id: 'docs', label: 'Waterproof pouch with IDs, cash & upwind paper highway map' },
];

interface ShelterPrepPanelProps {
  result: SimulationResult;
  shelterType: ShelterType;
  onShelterTypeChange: (next: ShelterType) => void;
}

export const ShelterPrepPanel: React.FC<ShelterPrepPanelProps> = ({
  result,
  shelterType,
  onShelterTypeChange,
}) => {
  const [prep, setPrep] = useState<PrepState>(() => {
    try {
      const raw = localStorage.getItem(PREP_STORAGE_KEY);
      if (raw) return { ...DEFAULT_PREP, ...JSON.parse(raw) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PREP;
  });

  useEffect(() => {
    try {
      localStorage.setItem(PREP_STORAGE_KEY, JSON.stringify(prep));
    } catch {
      // ignore storage errors
    }
  }, [prep]);

  const activeProfile =
    SHELTER_PROFILES.find((p) => p.id === shelterType) ?? SHELTER_PROFILES[2];

  // Calculate indoor vs outdoor radiation exposure
  const outdoorPeakRadHr = result.peakDoseRadHrAtUser;
  const indoorPeakRadHr = +(outdoorPeakRadHr / activeProfile.pf).toFixed(2);
  // Rough 48h cumulative fallout integral ~ 2.4 * R_1 (from integral of t^-1.2 from 0.5h to 48h)
  const outdoor48hRad = +(outdoorPeakRadHr * 2.4).toFixed(1);
  const indoor48hRad = +(outdoor48hRad / activeProfile.pf).toFixed(1);

  const indoorRiskLabel =
    indoor48hRad >= 100
      ? { text: 'CRITICAL — Seek Deeper Subterranean Shelter', color: 'text-red-400' }
      : indoor48hRad >= 25
      ? { text: 'ELEVATED — Stay Sealed Inside Lowest Core', color: 'text-amber-300' }
      : { text: 'PROTECTED — Shielding Keeps Dose Below Acute Threshold', color: 'text-emerald-400' };

  // Household supply calculations
  const totalPeople = Math.max(1, prep.adults + prep.children);
  const waterLiters = Math.round((totalPeople * 4 + prep.pets * 1.2) * prep.days);
  const waterGallons = Math.round(waterLiters * 0.264172);
  const totalCalories = Math.round((prep.adults * 2200 + prep.children * 1500) * prep.days);
  const kiTablets = (prep.adults * 1 + prep.children * 0.5) * Math.min(14, prep.days);
  const masksNeeded = totalPeople * Math.max(2, Math.ceil(prep.days / 2));
  const powerWh = Math.round(totalPeople * 25 * prep.days);

  const toggleCheck = (id: string) => {
    setPrep((prev) => ({
      ...prev,
      checkedIds: prev.checkedIds.includes(id)
        ? prev.checkedIds.filter((item) => item !== id)
        : [...prev.checkedIds, id],
    }));
  };

  const readinessPct = Math.round((prep.checkedIds.length / CHECKLIST_ITEMS.length) * 100);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      {/* Left: Shelter Protection Factor (PF) Calculator */}
      <section className="bg-[#0B0F18] border border-[#1F2A3C] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1F2A3C]">
          <div>
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-cyan-400" />
              Shelter Protection Factor (PF) Calculator
            </h3>
            <p className="text-xs text-slate-400">
              Select your real building type to calculate indoor fallout radiation attenuation.
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs font-semibold text-cyan-300 shrink-0">
            PF {activeProfile.pf}x ({activeProfile.reductionPct} blocked)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {SHELTER_PROFILES.map((profile) => {
            const selected = profile.id === shelterType;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => onShelterTypeChange(profile.id)}
                className={`p-2.5 text-left border transition-colors ${
                  selected
                    ? 'bg-cyan-500/15 border-cyan-500/55 text-slate-100'
                    : 'bg-[#07090E] border-[#1F2A3C] text-slate-300 hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-medium">
                  <span className="truncate">{profile.label}</span>
                  <span className="font-mono tabular-nums text-[11px] text-cyan-300 shrink-0">
                    PF {profile.pf}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Blocks {profile.reductionPct} of gamma fallout
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="bg-[#07090E] border border-[#1F2A3C] p-2.5">
            <div className="text-[10px] font-mono uppercase text-slate-400">Outdoor Peak</div>
            <div className="text-base font-mono font-semibold tabular-nums text-amber-300">
              {outdoorPeakRadHr} <span className="text-[10px] text-slate-400">rad/h</span>
            </div>
          </div>
          <div className="bg-[#07090E] border border-[#1F2A3C] p-2.5">
            <div className="text-[10px] font-mono uppercase text-slate-400">Your Indoor Peak</div>
            <div className="text-base font-mono font-semibold tabular-nums text-cyan-300">
              {indoorPeakRadHr} <span className="text-[10px] text-slate-400">rad/h</span>
            </div>
          </div>
          <div className="bg-[#07090E] border border-[#1F2A3C] p-2.5">
            <div className="text-[10px] font-mono uppercase text-slate-400">48h Indoor Dose</div>
            <div className="text-base font-mono font-semibold tabular-nums text-slate-100">
              {indoor48hRad} <span className="text-[10px] text-slate-400">rad</span>
            </div>
          </div>
        </div>

        <div className="bg-[#07090E] border border-[#1F2A3C] p-3 space-y-1.5 text-xs">
          <div className={`font-mono font-semibold ${indoorRiskLabel.color}`}>
            {indoorRiskLabel.text}
          </div>
          <p className="text-slate-400 leading-relaxed">{activeProfile.notes}</p>
          <p className="text-[11px] text-slate-400 leading-relaxed pt-1.5 border-t border-[#172030]">
            <span className="font-mono text-cyan-300">Safe-to-Exit Threshold (0.5 rad/hr):</span>{' '}
            The simulator calculates your exit window for when outdoor fallout decays to{' '}
            <span className="font-mono text-slate-200">≤ 0.5 rad/hr</span> under the 7-10 rule (
            <span className="font-mono text-slate-300">t⁻¹·²</span>). That&apos;s an emergency
            relocation benchmark, not zero radiation — stay inside longer if authorities advise it.
          </p>
        </div>
      </section>

      {/* Right: Offline Household Go-Bag & Supply Calculator */}
      <section className="bg-[#0B0F18] border border-[#1F2A3C] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1F2A3C]">
          <div>
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Offline Household Go-Bag & Supply Calculator
            </h3>
            <p className="text-xs text-slate-400">
              Saved locally on your device for offline emergencies.
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs font-semibold text-emerald-400 shrink-0">
            {readinessPct}% Ready
          </span>
        </div>

        {/* Household Steppers */}
        <div className="grid grid-cols-4 gap-2">
          {(
            [
              { key: 'adults', label: 'Adults', min: 1, max: 12 },
              { key: 'children', label: 'Kids', min: 0, max: 10 },
              { key: 'pets', label: 'Pets', min: 0, max: 8 },
              { key: 'days', label: 'Days', min: 3, max: 14 },
            ] as const
          ).map(({ key, label, min, max }) => (
            <div key={key} className="bg-[#07090E] border border-[#1F2A3C] p-2 space-y-1">
              <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center justify-between">
                <span>{label}</span>
                <Users className="w-3 h-3 text-slate-600" />
              </div>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setPrep((p) => ({ ...p, [key]: Math.max(min, p[key] - 1) }))
                  }
                  className="w-6 h-6 bg-[#0B0F18] border border-[#1F2A3C] text-slate-200 hover:border-cyan-500 text-xs font-mono"
                >
                  -
                </button>
                <span className="font-mono tabular-nums text-xs font-semibold text-slate-100">
                  {prep[key]}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPrep((p) => ({ ...p, [key]: Math.min(max, p[key] + 1) }))
                  }
                  className="w-6 h-6 bg-[#0B0F18] border border-[#1F2A3C] text-slate-200 hover:border-cyan-500 text-xs font-mono"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Calculated Totals Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums">
          <div className="bg-[#07090E] border border-[#1F2A3C] p-2">
            <div className="text-slate-400 flex items-center gap-1">
              <Droplets className="w-3 h-3 text-cyan-400" />
              Water
            </div>
            <div className="text-slate-100 font-semibold mt-0.5">
              {waterLiters} L ({waterGallons} gal)
            </div>
          </div>
          <div className="bg-[#07090E] border border-[#1F2A3C] p-2">
            <div className="text-slate-400">Food Rations</div>
            <div className="text-slate-100 font-semibold mt-0.5">
              {(totalCalories / 1000).toFixed(1)}k kcal
            </div>
          </div>
          <div className="bg-[#07090E] border border-[#1F2A3C] p-2">
            <div className="text-slate-400">KI / Masks</div>
            <div className="text-slate-100 font-semibold mt-0.5">
              {Math.ceil(kiTablets)} KI · {masksNeeded} P100
            </div>
          </div>
          <div className="bg-[#07090E] border border-[#1F2A3C] p-2">
            <div className="text-slate-400">Power Bank</div>
            <div className="text-slate-100 font-semibold mt-0.5">{powerWh} Wh</div>
          </div>
        </div>

        {/* Checkable Offline Checklist */}
        <div className="max-h-56 overflow-y-auto divide-y divide-[#172030] border-t border-b border-[#1F2A3C]">
          {CHECKLIST_ITEMS.map((item) => {
            const checked = prep.checkedIds.includes(item.id);
            const isKI = item.id === 'ki';
            return (
              <div key={item.id} className="py-2 px-1 hover:bg-slate-900/40 transition-colors">
                <button
                  type="button"
                  onClick={() => toggleCheck(item.id)}
                  className="w-full text-left flex items-center gap-2.5"
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                  <span
                    className={`text-xs ${
                      checked ? 'text-slate-400 line-through' : 'text-slate-200'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
                {isKI && (
                  <div className="mt-1.5 ml-6 bg-amber-500/8 border border-amber-500/30 px-2.5 py-1.5 text-[11px] text-amber-200/90 leading-snug space-y-1">
                    <div className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-amber-200">FDA / CDC Warning:</strong> Only take KI
                        when directed by public health officials. It protects only the thyroid from
                        radioactive iodine — not other fallout radiation — and can cause side
                        effects for people with thyroid conditions or iodine allergies.
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pl-5 font-mono text-[10px]">
                      <a
                        href="https://www.cdc.gov/radiation-emergencies/treatment/potassium-iodide.html"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
                      >
                        CDC / FDA KI Guide
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                      <a
                        href="https://www.ready.gov/nuclear-explosion"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
                      >
                        Ready.gov Nuclear Prep
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
