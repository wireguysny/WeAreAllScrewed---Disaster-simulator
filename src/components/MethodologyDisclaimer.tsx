import React, { useState } from 'react';
import { ArrowUpRight, BookOpen, ChevronDown, Compass, ShieldAlert } from 'lucide-react';

export type SeoPresetId =
  | 'nyc-nuclear'
  | 'yellowstone-supervolcano'
  | 'atlantic-tsunami'
  | 'shelter-calculator';

interface MethodologyDisclaimerProps {
  onSelectPreset?: (presetId: SeoPresetId) => void;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'math',
    question: 'Where do these blast rings and fallout numbers actually come from?',
    answer:
      'No classified intel here — just open-source physics. Nuclear blast and thermal radii use standard Glasstone & Dolan scaling laws, radiation drop-off follows the classic 7-10 decay rule, meteor strikes use Earth Impact kinetic energy and crater scaling equations, and live wind plumes pull 10 m surface and 300 hPa (~9 km / 30,000 ft) upper-level jet stream vectors from Open-Meteo (or offline climate averages if you have no signal).',
  },
  {
    id: 'threshold',
    question: 'What does the "Safe to Exit" radiation threshold actually mean?',
    answer:
      'For nuclear fallout, the timer solves for when outdoor radiation drops to 0.5 rad/hr or lower using the 7-10 decay rule (every 7x increase in time cuts radiation by ~90%). That 0.5 rad/hr cutoff is a rough emergency evacuation benchmark — not zero radiation — so if you have water and a solid basement, staying put 24–48+ hours or until officials give the all-clear is always safer.',
  },
  {
    id: 'accuracy',
    question: 'How accurate are the death tolls and fallout paths?',
    answer:
      'Think of them as a solid ballpark, not an exact prediction. Real life has mountains, concrete skylines, shifting local winds, traffic jams, and people actually getting into basements. A browser model flattens a lot of that out, so use this to understand scale and direction — not as a guaranteed forecast.',
  },
  {
    id: 'scenarios',
    question: 'Are the Attack Scenarios based on real intelligence?',
    answer:
      'Not even close. They are built from publicly available defense posture statements, open-source geography, and well-known worst-case planning scenarios. They exist so you can see how wind, distance, and retaliation play out on a map — not to predict the news.',
  },
  {
    id: 'privacy',
    question: 'Are you tracking my GPS location or storing my data?',
    answer:
      'Nope. The entire simulator runs locally right inside your browser. If you tap Locate Me or check off your go-bag checklist, that stays on your own device. There are no user accounts, no tracking databases, and nobody is selling your coordinates.',
  },
  {
    id: 'why',
    question: 'Why build "We Are All Screwed" in the first place?',
    answer:
      'Because most disaster tools are either slow, ad-riddled, or buried in academic jargon. I wanted a fast, free, no-BS simulator that shows what actually happens, why a basement beats standing outside, and which direction gets you upwind if things ever go sideways.',
  },
];

const QUICK_GUIDES = [
  {
    title: 'How the 7-10 Fallout Decay Rule Works',
    body: 'Every time elapsed hours multiply by 7, fallout gamma radiation drops by roughly 90%. At 7 hours it is 10% of the 1-hour peak; at 49 hours (~2 days) it is down to 1%. That is why surviving the first 24–48 hours indoors is everything.',
  },
  {
    title: 'Surface Burst vs. Airburst Warheads',
    body: 'An airburst detonates high enough that the fireball never touches the ground — maximizing blast and thermal damage across a city while producing much less heavy fallout. A surface burst vaporizes soil and concrete, sending lethal radioactive fallout miles downwind.',
  },
  {
    title: 'Basement vs. Concrete Shelter Protection (PF)',
    body: 'Mass blocks gamma rays. A standard wood-frame home only cuts exposure roughly in half (PF 2x), a below-grade basement blocks ~90% (PF 10x), and the interior core of a multi-story concrete tower or deep subway blocks 98–99.5% (PF 50x–200x).',
  },
];

const POPULAR_SCENARIOS: Array<{
  id: SeoPresetId;
  href: string;
  label: string;
  detail: string;
}> = [
  {
    id: 'nyc-nuclear',
    href: '/?preset=nyc-nuclear',
    label: 'NYC 800 kt Surface Strike',
    detail: 'Direct HIT fallout & crosswind routes',
  },
  {
    id: 'yellowstone-supervolcano',
    href: '/?preset=yellowstone-supervolcano',
    label: 'Yellowstone VEI-8 Eruption',
    detail: 'Continental ash depth & climate drop',
  },
  {
    id: 'atlantic-tsunami',
    href: '/?preset=atlantic-tsunami',
    label: 'Atlantic Asteroid Megatsunami',
    detail: 'Ocean cavity wave & coastal run-up',
  },
  {
    id: 'shelter-calculator',
    href: '/?preset=shelter-calculator',
    label: 'Shelter PF & Go-Bag Planner',
    detail: 'Indoor dose reduction & offline checklist',
  },
];

export const MethodologyDisclaimer: React.FC<MethodologyDisclaimerProps> = ({
  onSelectPreset,
}) => {
  const [openId, setOpenId] = useState<string | null>('math');

  return (
    <section
      id="methodology-faq"
      aria-label="Survival Guides, Methodology FAQ and Safety Disclaimer"
      className="max-w-[1720px] w-full mx-auto px-3 lg:px-4 pb-4 space-y-3"
    >
      {/* Concise High-Intent Survival Physics Guides + Popular Scenario Links */}
      <div className="bg-[#0B0F18] border border-[#1F2A3C] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1F2A3C]">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Quick Survival Physics &amp; Popular Scenarios
              </h2>
              <p className="text-xs text-slate-400">
                The three concepts that matter most in a real event, plus one-click simulations.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {QUICK_GUIDES.map((guide) => (
            <article
              key={guide.title}
              className="bg-[#07090E] border border-[#1F2A3C] p-3 space-y-1.5"
            >
              <h3 className="text-xs sm:text-sm font-semibold text-slate-100">
                {guide.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">{guide.body}</p>
            </article>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
          {POPULAR_SCENARIOS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => {
                if (onSelectPreset) {
                  e.preventDefault();
                  onSelectPreset(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="group bg-[#07090E] border border-[#1F2A3C] hover:border-cyan-500/55 px-3 py-2.5 flex items-center justify-between gap-2 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-cyan-200 group-hover:text-cyan-100 truncate">
                  {item.label}
                </div>
                <div className="text-[11px] text-slate-400 truncate">{item.detail}</div>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 shrink-0" />
            </a>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left: Short Methodology FAQ */}
        <div className="lg:col-span-7 bg-[#0B0F18] border border-[#1F2A3C] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1F2A3C]">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Methodology FAQ — How This Thing Works
                </h2>
                <p className="text-xs text-slate-400">
                  Plain-English breakdown of the math, wind models, and limits behind the map.
                </p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-[#1A2436]">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="w-full flex items-center justify-between gap-3 text-left group"
                  >
                    <span
                      className={`text-xs sm:text-sm font-medium transition-colors ${
                        isOpen ? 'text-cyan-200' : 'text-slate-200 group-hover:text-cyan-300'
                      }`}
                    >
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-cyan-400' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-xs text-slate-300 leading-relaxed pr-4">
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Straight-Talk Safety Disclaimer */}
        <div className="lg:col-span-5 bg-[#0B0F18] border border-amber-500/40 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-[#1F2A3C]">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-amber-200">
                  Safety Disclaimer — Real Talk
                </h2>
                <p className="text-xs text-slate-400">
                  What this simulator is for, and what it definitely is not.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
              <p>
                <span className="font-semibold text-slate-100">Simulation &amp; education only:</span>{' '}
                This site is an educational catastrophe sandbox and rough preparedness tool. It is
                not an official warning network, military forecast, or substitute for real emergency
                guidance.
              </p>
              <p>
                <span className="font-semibold text-slate-100">
                  If a real emergency hits, close this app:
                </span>{' '}
                Don&apos;t waste seconds messing with sliders. Follow official local emergency
                management, NOAA Weather Radio, or EAS alerts. In an actual nuclear or fallout
                event, the rule is dead simple:{' '}
                <span className="text-amber-200 font-medium">
                  get inside a sturdy building (basement or center core), stay inside, and stay
                  tuned.
                </span>
              </p>
              <p>
                <span className="font-semibold text-slate-100">No guarantees or liability:</span>{' '}
                Every blast radius, casualty estimate, tsunami wave height, and plume track here is
                a simplified approximation. Local terrain, building construction, and sudden weather
                shifts change everything. Use common sense and rely on real civil defense
                authorities when it counts.
              </p>
            </div>
          </div>

          <div className="pt-2.5 border-t border-[#1F2A3C] text-[11px] font-mono text-slate-400 leading-relaxed flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Models: Glasstone-Dolan · Earth Impact · 7-10 Decay (0.5 rad/hr exit) ·</span>
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
            >
              Open-Meteo
            </a>
            <span>(10m &amp; 300 hPa / ~9 km wind) ·</span>
            <a
              href="https://www.ready.gov/nuclear-explosion"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
            >
              Ready.gov
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
