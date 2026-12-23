import React from 'react';
import { Award, ExternalLink } from 'lucide-react';

export interface ContributorEntry {
  id: string;
  name: string;
  organization?: string;
  url?: string;
  urlLabel?: string;
  note: string;
}

export const CONTRIBUTIONS: ContributorEntry[] = [
  {
    id: 'marc-kiwix',
    name: 'Marc',
    organization: 'Kiwix Team',
    url: 'https://kiwix.org/',
    urlLabel: 'Kiwix.org',
    note: 'Flagged European wind direction & evacuation safe-spot accuracy issues during testing.',
  },
];

export const ContributionsSection: React.FC = () => {
  return (
    <section
      id="contributions"
      aria-label="Contributions"
      className="max-w-[1720px] w-full mx-auto px-3 lg:px-4 pb-4"
    >
      <div className="bg-[#0B0F18] border border-[#1F2A3C] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1F2A3C]">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Contributions</h2>
              <p className="text-xs text-slate-400">
                Credit to testers and community members who spot bugs, physics inaccuracies, or map
                issues and help make the simulator more accurate.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            {CONTRIBUTIONS.length} {CONTRIBUTIONS.length === 1 ? 'Contributor' : 'Contributors'}
          </span>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {CONTRIBUTIONS.map((entry) => (
            <li
              key={entry.id}
              className="bg-[#07090E] border border-[#1A2436] p-3 flex flex-col justify-between gap-2"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs sm:text-sm font-semibold text-slate-100">
                    {entry.name}
                    {entry.organization && (
                      <span className="text-slate-400 font-normal">
                        {' '}
                        · {entry.organization}
                      </span>
                    )}
                  </div>
                  {entry.url && (
                    <a
                      href={entry.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200 underline underline-offset-2 transition-colors"
                    >
                      <span>{entry.urlLabel ?? entry.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  )}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{entry.note}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
