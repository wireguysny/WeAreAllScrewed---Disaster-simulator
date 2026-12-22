import React, { useEffect, useRef } from 'react';
import { SimulationResult, WindVector } from '../types/simulation';
import { bearingToCompass } from '../engine/physics';

interface ImpactScaleVisualizerProps {
  result: SimulationResult;
  wind: WindVector;
}

export const ImpactScaleVisualizer: React.FC<ImpactScaleVisualizerProps> = ({
  result,
  wind,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 920;
    const H = 220;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let t = 0;

    const draw = () => {
      t += 0.016;
      ctx.save();
      ctx.scale(dpr, dpr);

      const groundY = H - 36;

      // 1. Atmospheric sky gradient (Troposphere -> Stratosphere -> Space)
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, '#04070E');
      sky.addColorStop(0.45, '#081326');
      sky.addColorStop(0.82, '#0E213C');
      sky.addColorStop(1, '#162A44');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, groundY);

      // Subtle starfield in upper stratosphere
      ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
      for (let i = 0; i < 38; i++) {
        const sx = ((i * 197 + 41) % (W - 20)) + 10;
        const sy = ((i * 83 + 17) % 68) + 8;
        const r = i % 5 === 0 ? 1.2 : 0.7;
        ctx.fillRect(sx, sy, r, r);
      }

      // Subtle instrument gridlines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 60; x < W; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, groundY);
        ctx.stroke();
      }
      for (let y = 32; y < groundY; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      const isTsunami = Boolean(result.tsunamiForecast?.isOceanImpact);

      if (isTsunami && result.tsunamiForecast) {
        // ============================================================
        // OCEAN MEGATSUNAMI COASTAL WALL PROFILE
        // ============================================================
        const runupM = result.tsunamiForecast.coastalRunupHeightM;
        const maxScaleM = Math.max(120, Math.ceil((runupM * 1.35) / 50) * 50);
        const mToY = (m: number) => groundY - (m / maxScaleM) * (groundY - 26);

        // Altitude / Height reference lines
        const refs = [
          { m: 35, label: '10-STORY BLDG (35m)' },
          { m: 93, label: 'STATUE OF LIBERTY (93m)' },
          ...(maxScaleM >= 250 ? [{ m: 381, label: 'EMPIRE STATE (381m)' }] : []),
        ];
        ctx.font = '500 9.5px "IBM Plex Mono", monospace';
        for (const ref of refs) {
          if (ref.m > maxScaleM * 0.96) continue;
          const ry = mToY(ref.m);
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
          ctx.beginPath();
          ctx.moveTo(0, ry);
          ctx.lineTo(W, ry);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
          ctx.fillText(ref.label, 12, ry - 4);
        }

        // Coastal land shelf on the right
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, groundY, W, H - groundY);
        ctx.beginPath();
        ctx.moveTo(W * 0.54, groundY);
        ctx.lineTo(W * 0.62, groundY - 6);
        ctx.lineTo(W, groundY - 6);
        ctx.lineTo(W, H);
        ctx.lineTo(W * 0.54, H);
        ctx.closePath();
        ctx.fillStyle = '#172338';
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.stroke();

        // City skyline silhouettes on the coastal shelf (scaled to meters)
        const bldgs = [
          { x: W * 0.66, w: 18, h: 42 },
          { x: W * 0.69, w: 22, h: 95 },
          { x: W * 0.72, w: 16, h: 58 },
          { x: W * 0.745, w: 26, h: 140 },
          { x: W * 0.78, w: 18, h: 72 },
          { x: W * 0.81, w: 20, h: 110 },
          { x: W * 0.84, w: 28, h: 48 },
        ];
        for (const b of bldgs) {
          const bh = Math.max(8, (b.h / maxScaleM) * (groundY - 26));
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(b.x, groundY - 6 - bh, b.w, bh);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
          ctx.strokeRect(b.x, groundY - 6 - bh, b.w, bh);
          // Warm lit windows
          ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
          for (let wy = groundY - 12; wy > groundY - 4 - bh; wy -= 6) {
            for (let wx = b.x + 3; wx < b.x + b.w - 4; wx += 5) {
              if ((wx + wy) % 3 !== 0) ctx.fillRect(wx, wy, 2, 2.5);
            }
          }
        }

        // Animated Megatsunami Wave Wall rolling left-to-right
        const waveY = mToY(runupM);
        const crestX = W * 0.44 + Math.sin(t * 1.4) * 10;
        const waveGrad = ctx.createLinearGradient(0, waveY, 0, groundY);
        waveGrad.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
        waveGrad.addColorStop(0.28, 'rgba(14, 165, 233, 0.78)');
        waveGrad.addColorStop(0.75, 'rgba(3, 105, 161, 0.82)');
        waveGrad.addColorStop(1, 'rgba(7, 45, 78, 0.95)');

        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(0, waveY + (groundY - waveY) * 0.32);
        ctx.bezierCurveTo(
          W * 0.16,
          waveY + (groundY - waveY) * 0.18,
          crestX - 85,
          waveY - 6,
          crestX,
          waveY
        );
        // Curling face
        ctx.bezierCurveTo(
          crestX + 44,
          waveY + 6,
          crestX + 12,
          waveY + (groundY - waveY) * 0.58,
          crestX + 95,
          groundY
        );
        ctx.closePath();
        ctx.fillStyle = waveGrad;
        ctx.fill();

        // Luminous white-cyan breaking foam crest
        ctx.beginPath();
        ctx.moveTo(crestX - 60, waveY + 7);
        ctx.quadraticCurveTo(crestX + 8, waveY - 5, crestX + 26, waveY + 18);
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.95)';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Spray droplets
        ctx.fillStyle = 'rgba(186, 230, 253, 0.75)';
        for (let i = 0; i < 18; i++) {
          const phase = (t * 2.2 + i * 0.37) % 1;
          const px = crestX + 18 + phase * 68;
          const py = waveY + 8 + Math.sin(i * 2.1) * 14 + phase * phase * 26;
          ctx.beginPath();
          ctx.arc(px, py, 1.5 * (1 - phase * 0.6), 0, Math.PI * 2);
          ctx.fill();
        }

        // Height callout line
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(crestX, waveY);
        ctx.lineTo(crestX, groundY);
        ctx.stroke();
        ctx.fillStyle = '#E0F2FE';
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.fillText(
          `RUN-UP ${runupM}m (~${Math.round(runupM * 3.281)} ft)`,
          crestX + 36,
          Math.max(22, waveY + 4)
        );
      } else {
        // ============================================================
        // ATMOSPHERIC ALTITUDE PROFILE (NUCLEAR / METEOR / SUPERVOLCANO)
        // ============================================================
        const mt = Math.max(0.01, result.energyMegatons);
        // Physical plume top altitude (km)
        const cloudTopKm =
          result.mode === 'supervolcano'
            ? Math.min(48, 30 + Math.log10(Math.max(10, mt)) * 2.2)
            : result.mode === 'meteor'
            ? Math.min(48, 12 + Math.pow(mt, 0.24) * 6.5)
            : Math.min(46, Math.max(4.5, 21.5 * Math.pow(mt, 0.22)));

        const maxAltKm = cloudTopKm > 32 ? 50 : cloudTopKm > 18 ? 35 : 22;
        const kmToY = (km: number) => groundY - (km / maxAltKm) * (groundY - 22);

        // Altitude reference bands
        const altRefs = [
          { km: 8.85, label: 'MT. EVEREST (8.8 km)' },
          { km: 11.5, label: 'AIRLINER CRUISE (11.5 km)' },
          { km: 20, label: 'STRATOSPHERE (20 km)' },
          ...(maxAltKm >= 40 ? [{ km: 40, label: 'UPPER STRATOSPHERE (40 km)' }] : []),
        ];
        ctx.font = '500 9.5px "IBM Plex Mono", monospace';
        for (const r of altRefs) {
          if (r.km > maxAltKm * 0.94) continue;
          const ry = kmToY(r.km);
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
          ctx.beginPath();
          ctx.moveTo(0, ry);
          ctx.lineTo(W, ry);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(148, 163, 184, 0.68)';
          ctx.fillText(r.label, 12, ry - 4);
        }

        // Ground crust layer
        const groundGrad = ctx.createLinearGradient(0, groundY, 0, H);
        groundGrad.addColorStop(0, '#1C283C');
        groundGrad.addColorStop(1, '#090D16');
        ctx.fillStyle = groundGrad;
        ctx.fillRect(0, groundY, W, H - groundY);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(W, groundY);
        ctx.stroke();

        // Everest silhouette reference on far right
        const evY = kmToY(8.85);
        ctx.beginPath();
        ctx.moveTo(W - 165, groundY);
        ctx.lineTo(W - 110, evY);
        ctx.lineTo(W - 55, groundY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
        ctx.stroke();

        const cx = W * 0.34;
        const topY = kmToY(cloudTopKm);
        const colH = groundY - topY;
        const pulse = reducedMotion ? 0 : Math.sin(t * 2.2) * 2.5;

        if (result.mode === 'nuclear') {
          // 1. Shockwave compression dome
          const domeR = Math.min(260, 75 + Math.pow(mt, 0.25) * 44);
          const domeGrad = ctx.createRadialGradient(cx, groundY, 10, cx, groundY, domeR);
          domeGrad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
          domeGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.14)');
          domeGrad.addColorStop(0.92, 'rgba(239, 68, 68, 0.18)');
          domeGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.beginPath();
          ctx.arc(cx, groundY, domeR, Math.PI, 0);
          ctx.fillStyle = domeGrad;
          ctx.fill();

          // Expanding subtle Mach wave arc
          const waveFrac = reducedMotion ? 0.65 : (t * 0.35) % 1;
          ctx.beginPath();
          ctx.arc(cx, groundY, 24 + waveFrac * domeR * 1.15, Math.PI, 0);
          ctx.strokeStyle = `rgba(254, 240, 138, ${((1 - waveFrac) * 0.42).toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // 2. Downwind Fallout Rain Curtain drifting right
          const plumeGrad = ctx.createLinearGradient(cx, topY, W * 0.86, groundY);
          plumeGrad.addColorStop(0, 'rgba(245, 158, 11, 0.36)');
          plumeGrad.addColorStop(0.5, 'rgba(234, 88, 12, 0.18)');
          plumeGrad.addColorStop(1, 'rgba(245, 158, 11, 0.02)');
          ctx.beginPath();
          ctx.moveTo(cx + 35, topY + 12);
          ctx.quadraticCurveTo(W * 0.62, topY + 26, W * 0.88, groundY - 22);
          ctx.lineTo(W * 0.88, groundY);
          ctx.lineTo(cx + 30, groundY);
          ctx.closePath();
          ctx.fillStyle = plumeGrad;
          ctx.fill();

          // Drifting fallout particles
          ctx.fillStyle = 'rgba(251, 191, 36, 0.65)';
          for (let i = 0; i < 28; i++) {
            const frac = ((t * 0.16 + i * 0.13) % 1);
            const px = cx + 45 + frac * (W * 0.45);
            const py = topY + 24 + frac * (colH * 0.75) + Math.sin(i * 4.2 + t) * 8;
            if (py < groundY - 2) {
              ctx.fillRect(px, py, 2, 2);
            }
          }

          // 3. Rising Mushroom Stem
          const stemW = Math.min(34, 14 + Math.pow(mt, 0.18) * 6);
          const stemGrad = ctx.createLinearGradient(cx - stemW, 0, cx + stemW, 0);
          stemGrad.addColorStop(0, 'rgba(120, 53, 15, 0.72)');
          stemGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.88)');
          stemGrad.addColorStop(1, 'rgba(120, 53, 15, 0.72)');
          ctx.beginPath();
          ctx.moveTo(cx - stemW * 1.4, groundY);
          ctx.quadraticCurveTo(cx - stemW * 0.6, groundY - colH * 0.5, cx - stemW * 0.85, topY + colH * 0.25);
          ctx.lineTo(cx + stemW * 0.85, topY + colH * 0.25);
          ctx.quadraticCurveTo(cx + stemW * 0.6, groundY - colH * 0.5, cx + stemW * 1.4, groundY);
          ctx.closePath();
          ctx.fillStyle = stemGrad;
          ctx.fill();

          // 4. Wilson condensation skirt ring
          ctx.beginPath();
          ctx.ellipse(cx, topY + colH * 0.44, stemW * 2.5, 6, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
          ctx.fill();

          // 5. Billowing Toroidal Mushroom Cap
          const capRx = Math.min(130, 54 + Math.pow(mt, 0.2) * 24) + pulse;
          const capRy = Math.min(44, 18 + Math.pow(mt, 0.18) * 9);
          const capY = topY + capRy * 0.92;
          const capGrad = ctx.createRadialGradient(cx, capY + 4, 8, cx, capY, capRx);
          capGrad.addColorStop(0, '#FEF08A');
          capGrad.addColorStop(0.35, '#FB923C');
          capGrad.addColorStop(0.75, '#C2410C');
          capGrad.addColorStop(1, 'rgba(67, 20, 7, 0.85)');
          ctx.beginPath();
          ctx.ellipse(cx, capY, capRx, capRy, 0, 0, Math.PI * 2);
          ctx.fillStyle = capGrad;
          ctx.fill();

          // Base incandescent ground-zero plasma core
          const coreGrad = ctx.createRadialGradient(cx, groundY - 4, 2, cx, groundY - 4, stemW * 2.2);
          coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
          coreGrad.addColorStop(0.45, 'rgba(254, 240, 138, 0.78)');
          coreGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(cx, groundY - 4, stemW * 2.2, Math.PI, 0);
          ctx.fill();
        } else if (result.mode === 'meteor') {
          // 1. Hypersonic plasma entry trajectory streak from upper-left
          const entryGrad = ctx.createLinearGradient(cx - 190, 8, cx, groundY);
          entryGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
          entryGrad.addColorStop(0.55, 'rgba(251, 146, 60, 0.72)');
          entryGrad.addColorStop(1, 'rgba(255, 255, 255, 0.98)');
          ctx.strokeStyle = entryGrad;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx - 190, 8);
          ctx.lineTo(cx, groundY);
          ctx.stroke();

          // 2. Impact Crater depression cut into ground crust
          const craterW = Math.min(115, 28 + (result.craterDiameterKm ?? 1.5) * 8);
          const craterD = Math.min(26, 8 + (result.craterDiameterKm ?? 1.5) * 2.2);
          ctx.beginPath();
          ctx.moveTo(cx - craterW * 1.15, groundY);
          ctx.lineTo(cx - craterW * 0.92, groundY - 7);
          ctx.quadraticCurveTo(cx, groundY + craterD * 1.4, cx + craterW * 0.92, groundY - 7);
          ctx.lineTo(cx + craterW * 1.15, groundY);
          ctx.closePath();
          ctx.fillStyle = '#090D16';
          ctx.fill();
          ctx.strokeStyle = '#FB923C';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // 3. Ejecta curtain parabola & incandescent vapor plume
          const plumeGrad = ctx.createRadialGradient(cx, groundY - 12, 8, cx, groundY - colH * 0.3, colH * 1.15);
          plumeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
          plumeGrad.addColorStop(0.28, 'rgba(251, 191, 36, 0.72)');
          plumeGrad.addColorStop(0.65, 'rgba(234, 88, 12, 0.34)');
          plumeGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');
          ctx.fillStyle = plumeGrad;
          ctx.beginPath();
          ctx.arc(cx, groundY, Math.min(185, colH * 1.05 + pulse), Math.PI, 0);
          ctx.fill();

          // Glowing ballistic ejecta arcs
          ctx.strokeStyle = 'rgba(253, 186, 116, 0.55)';
          ctx.lineWidth = 1.2;
          for (let i = -2; i <= 2; i++) {
            if (i === 0) continue;
            const span = i * 92;
            ctx.beginPath();
            ctx.moveTo(cx, groundY - 4);
            ctx.quadraticCurveTo(cx + span * 0.5, topY + 24, cx + span, groundY);
            ctx.stroke();
          }
        } else {
          // SUPERVOLCANO VEI-8 PLINIAN UMBRELLA COLUMN
          // Caldera cone
          ctx.beginPath();
          ctx.moveTo(cx - 88, groundY);
          ctx.lineTo(cx - 26, groundY - 22);
          ctx.lineTo(cx + 26, groundY - 22);
          ctx.lineTo(cx + 88, groundY);
          ctx.closePath();
          ctx.fillStyle = '#1E293B';
          ctx.fill();
          ctx.strokeStyle = '#F97316';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Massive Plinian ash column + stratospheric umbrella
          const colGrad = ctx.createLinearGradient(cx, groundY - 22, cx, topY);
          colGrad.addColorStop(0, 'rgba(239, 68, 68, 0.92)');
          colGrad.addColorStop(0.22, 'rgba(217, 119, 6, 0.85)');
          colGrad.addColorStop(0.6, 'rgba(100, 116, 139, 0.82)');
          colGrad.addColorStop(1, 'rgba(71, 85, 105, 0.9)');

          ctx.beginPath();
          ctx.moveTo(cx - 22, groundY - 22);
          ctx.lineTo(cx - 38, topY + 24);
          ctx.lineTo(cx + 38, topY + 24);
          ctx.lineTo(cx + 22, groundY - 22);
          ctx.closePath();
          ctx.fillStyle = colGrad;
          ctx.fill();

          // Giant stratospheric ash umbrella spreading downwind (right)
          const umbGrad = ctx.createLinearGradient(cx - 120, topY, W * 0.92, topY + 46);
          umbGrad.addColorStop(0, 'rgba(100, 116, 139, 0.88)');
          umbGrad.addColorStop(0.45, 'rgba(148, 163, 184, 0.62)');
          umbGrad.addColorStop(1, 'rgba(148, 163, 184, 0.08)');
          ctx.beginPath();
          ctx.ellipse(cx + 120, topY + 22, 240 + pulse, 24, 0, 0, Math.PI * 2);
          ctx.fillStyle = umbGrad;
          ctx.fill();

          // Pyroclastic surge hugging ground
          const pyroGrad = ctx.createLinearGradient(cx - 160, groundY, cx + 180, groundY);
          pyroGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
          pyroGrad.addColorStop(0.5, 'rgba(239, 68, 68, 0.65)');
          pyroGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = pyroGrad;
          ctx.fillRect(cx - 160, groundY - 12, 340, 12);
        }

        // Top altitude measurement indicator
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 12, topY);
        ctx.lineTo(cx + 12, topY);
        ctx.stroke();

        ctx.fillStyle = '#A5F3FC';
        ctx.font = '600 10.5px "IBM Plex Mono", monospace';
        ctx.fillText(
          `PLUME APEX ${cloudTopKm.toFixed(1)} KM (${Math.round(cloudTopKm * 3281).toLocaleString()} FT)`,
          cx + 18,
          Math.max(16, topY + 4)
        );
      }

      // Ground strip telemetry footer
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.fillText(
        `GROUND ZERO: ${result.groundZeroLabel.slice(0, 38)}`,
        14,
        H - 13
      );
      ctx.textAlign = 'right';
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(
        `ENERGY ${result.energyMegatons.toLocaleString()} MT · WIND ${wind.jetSpeedKmh} KM/H TO ${bearingToCompass(result.downwindBearingDeg)}`,
        W - 14,
        H - 13
      );
      ctx.textAlign = 'left';

      ctx.restore();

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [result, wind]);

  return (
    <section
      aria-label="Live Event Scale Cross-Section Visualizer"
      className="bg-[#0B111E] border border-[#1E2D45] overflow-hidden"
    >
      <div className="px-4 py-2 border-b border-[#1E2D45] flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-100">
          {result.tsunamiForecast?.isOceanImpact
            ? 'Coastal Megatsunami Wave Profile'
            : result.mode === 'nuclear'
            ? 'Atmospheric Fireball & Mushroom Cloud Cross-Section'
            : result.mode === 'meteor'
            ? 'Hypersonic Impact & Crater Cross-Section'
            : 'Plinian Ash Column & Stratospheric Veil Profile'}
        </span>
        <span className="font-mono text-[11px] text-slate-400">
          Live Scale Profile · Real-Time Altitude Reference
        </span>
      </div>
      <canvas
        ref={canvasRef}
        className="w-full h-[180px] sm:h-[210px] block"
      />
    </section>
  );
};
