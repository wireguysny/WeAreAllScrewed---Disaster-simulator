import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import {
  CountryDoctrine,
  ShelterType,
  SimulationResult,
} from '../types/simulation';
import { SHELTER_PROFILES, bearingToCompass } from '../engine/physics';

interface ShareResultModalProps {
  open: boolean;
  onClose: () => void;
  result: SimulationResult;
  doctrine: CountryDoctrine;
  shelterType: ShelterType;
  shareUrl: string;
}

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export const ShareResultModal: React.FC<ShareResultModalProps> = ({
  open,
  onClose,
  result,
  doctrine,
  shelterType,
  shareUrl,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const shelter =
    SHELTER_PROFILES.find((s) => s.id === shelterType) ?? SHELTER_PROFILES[2];

  // Render crisp 1200x675 NASA Survival Report Card directly onto Canvas
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1200;
    const H = 675;
    canvas.width = W;
    canvas.height = H;

    // Background obsidian + subtle grid
    ctx.fillStyle = '#07090E';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(31, 42, 60, 0.45)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Outer tactical frame
    ctx.strokeStyle = '#2B3B54';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    // Top Header Band
    ctx.fillStyle = '#0B0F18';
    ctx.fillRect(30, 30, W - 60, 76);
    ctx.strokeStyle = '#1F2A3C';
    ctx.beginPath();
    ctx.moveTo(30, 106);
    ctx.lineTo(W - 30, 106);
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 28px "Chakra Petch", sans-serif';
    ctx.fillText('WE ARE ALL SCREWED', 56, 77);

    ctx.fillStyle = '#22D3EE';
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('SURVIVAL TELEMETRY REPORT', W - 56, 74);
    ctx.textAlign = 'left';

    // Verdict Banner
    const statusColor =
      result.survivalStatus === 'direct-impact'
        ? '#EF4444'
        : result.survivalStatus === 'shelter-immediately' ||
          result.survivalStatus === 'evacuate-crosswind'
        ? '#F59E0B'
        : '#10B981';

    ctx.fillStyle = '#0D1320';
    ctx.fillRect(56, 132, W - 112, 122);
    ctx.strokeStyle = statusColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 132, W - 112, 122);

    ctx.fillStyle = statusColor;
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.fillText(
      `${result.mode.toUpperCase()} EVENT · ${result.groundZeroLabel.slice(0, 56)}`,
      80,
      166
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 32px "Chakra Petch", sans-serif';
    ctx.fillText(result.survivalHeadline.slice(0, 48), 80, 210);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 16px "IBM Plex Mono", monospace';
    ctx.fillText(
      `Observer: ${result.distanceToGroundZeroKm} km ${bearingToCompass(
        result.bearingFromGroundZeroDeg
      )} of Ground Zero · ${doctrine.countryName} · Shelter: ${shelter.label} (PF ${shelter.pf}x)`,
      80,
      238
    );

    // 4 Metric Boxes
    const boxes = [
      {
        label: 'FORECAST DEATH TOTAL',
        value: fmtNum(result.estimatedDeaths),
        sub: `${fmtNum(result.estimatedInjuries)} injured`,
        accent: '#F87171',
      },
      {
        label: 'SAFE TO EXIT / LEAVE',
        value: result.safeToExitLabel.slice(0, 20),
        sub: result.tsunamiForecast?.isOceanImpact
          ? `${result.tsunamiForecast.coastalRunupHeightM} m tsunami wave`
          : `Indoor peak ${(result.peakDoseRadHrAtUser / shelter.pf).toFixed(1)} rad/h`,
        accent: '#FBBF24',
      },
      {
        label: 'NEAREST SAFE HAVEN',
        value: (result.refuges[0]?.name || 'Upwind Sector').slice(0, 22),
        sub: result.refuges[0]
          ? `${result.refuges[0].distanceKm} km ${result.refuges[0].compass} (~${result.refuges[0].driveMinutes}m drive)`
          : 'Crosswind corridor',
        accent: '#34D399',
      },
      {
        label: 'EVENT ENERGY',
        value: `${result.energyMegatons.toLocaleString()} Mt`,
        sub: result.globalCoolingC
          ? `Climate impact ${result.globalCoolingC}°C`
          : `Seismic Mw ${result.seismicMagnitude ?? '—'}`,
        accent: '#22D3EE',
      },
    ];

    const boxW = (W - 112 - 48) / 2;
    const boxH = 128;
    boxes.forEach((b, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 56 + col * (boxW + 48);
      const by = 282 + row * (boxH + 24);

      ctx.fillStyle = '#0B0F18';
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = '#1F2A3C';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 14px "IBM Plex Mono", monospace';
      ctx.fillText(b.label, bx + 22, by + 34);

      ctx.fillStyle = b.accent;
      ctx.font = '700 34px "IBM Plex Mono", monospace';
      ctx.fillText(b.value, bx + 22, by + 80);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '400 15px "IBM Plex Sans", sans-serif';
      ctx.fillText(b.sub, bx + 22, by + 108);
    });

    // Footer Strip
    ctx.fillStyle = '#64748B';
    ctx.font = '500 14px "IBM Plex Mono", monospace';
    ctx.fillText(
      `ESCAPE AZIMUTH ${result.evacuationAzimuthDeg}° (${bearingToCompass(
        result.evacuationAzimuthDeg
      )}) · OFFLINE COMMAND SIMULATOR`,
      56,
      H - 54
    );
    ctx.textAlign = 'right';
    ctx.fillStyle = '#22D3EE';
    ctx.fillText('WEAREALLSCREWED.COM', W - 56, H - 54);
    ctx.textAlign = 'left';
  }, [open, result, doctrine, shelter]);

  if (!open) return null;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `we-are-all-screwed-${result.mode}-report.png`;
    a.click();
    setShareFeedback('Downloaded PNG report card.');
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setShareFeedback('Shareable scenario link copied.');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setShareFeedback('Select and copy the URL below.');
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) {
      await handleCopyLink();
      return;
    }
    try {
      await navigator.share({
        title: `We Are All Screwed — ${result.survivalHeadline}`,
        text: `${result.groundZeroLabel}: ${fmtNum(result.estimatedDeaths)} projected deaths · Safe to leave: ${result.safeToExitLabel}.`,
        url: shareUrl,
      });
    } catch {
      // user cancelled share sheet
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-report-title"
    >
      <div className="w-full max-w-2xl bg-[#0B0F18] border border-[#2B3B54] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="share-report-title"
              className="text-base font-display font-semibold text-slate-100"
            >
              Share Survival Report Card
            </h2>
            <p className="text-xs text-slate-400">
              Download a high-resolution report card or share a direct link to this exact simulation.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="p-1.5 text-slate-400 hover:text-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Canvas Report Card Preview */}
        <div className="border border-[#1F2A3C] bg-[#07090E] overflow-hidden">
          <canvas
            ref={canvasRef}
            className="w-full h-auto block"
          />
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex items-center justify-center gap-2 py-2.5 px-3 bg-cyan-500 hover:bg-cyan-400 text-[#07090E] text-xs font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            Download PNG Card
          </button>
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="flex items-center justify-center gap-2 py-2.5 px-3 bg-[#07090E] hover:bg-slate-800 border border-[#2B3B54] text-slate-100 text-xs font-semibold transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-cyan-400" />}
            {copied ? 'Link Copied' : 'Copy Scenario Link'}
          </button>
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="flex items-center justify-center gap-2 py-2.5 px-3 bg-[#07090E] hover:bg-slate-800 border border-[#2B3B54] text-slate-100 text-xs font-semibold transition-colors"
          >
            <Share2 className="w-4 h-4 text-amber-400" />
            Share via Device
          </button>
        </div>

        {shareFeedback && (
          <div className="text-xs font-mono text-emerald-400">{shareFeedback}</div>
        )}
      </div>
    </div>
  );
};
