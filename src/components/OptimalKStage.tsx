import React, { useState } from 'react';
import { Check, Info, Loader2, Play, RefreshCw, Sparkles } from 'lucide-react';
import { formatNumber } from '../constants/palette';
import type { TranslationStrings } from '../i18n/translations';
import type { SweepResult } from '../types/clustering';

interface OptimalKStageProps {
  t: TranslationStrings;
  sweep: SweepResult | null;
  activeK: number;
  hasResult: boolean;
  hasDataset: boolean;
  hasMinFeatures: boolean;
  isComputing: boolean;
  progressText: string | null;
  onRunSweep: () => void;
  onApplyK: (k: number) => void;
}

export const OptimalKStage: React.FC<OptimalKStageProps> = ({
  t,
  sweep,
  activeK,
  hasResult,
  hasDataset,
  hasMinFeatures,
  isComputing,
  progressText,
  onRunSweep,
  onApplyK,
}) => {
  const [hoveredK, setHoveredK] = useState<number | null>(null);

  if (!hasDataset) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="bg-white border border-[#DDE3EA] rounded-md p-6 text-sm text-[#475569]">
          {t.optimalKStage.noData}
        </div>
      </div>
    );
  }

  if (!sweep) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="bg-white border border-[#DDE3EA] rounded-lg p-8">
          <h2 className="text-lg font-semibold text-[#0F172A]">{t.optimalKStage.needRunTitle}</h2>
          <p className="mt-2 text-sm text-[#475569] leading-relaxed">
            {t.optimalKStage.needRunDesc}
          </p>
          <button
            type="button"
            disabled={!hasMinFeatures || isComputing}
            onClick={onRunSweep}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-45 transition-colors"
          >
            {isComputing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{progressText || t.sidebar.running}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>{t.optimalKStage.runSweepBtn}</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  const pts = sweep.points;
  const maxWcss = Math.max(...pts.map((p) => p.inertia), 1);
  const minWcss = Math.min(...pts.map((p) => p.inertia), 0);
  const wcssRange = maxWcss - minWcss || 1;

  const maxSil = Math.max(...pts.map((p) => p.silhouette), 0.1);
  const minSil = Math.min(...pts.map((p) => p.silhouette), 0);
  const silRange = maxSil - Math.min(0, minSil) || 1;

  const svgW = 540;
  const svgH = 240;
  const padL = 58;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const getX = (idx: number) =>
    pts.length <= 1 ? padL + plotW / 2 : padL + (idx / (pts.length - 1)) * plotW;
  const getBarX = (idx: number) =>
    pts.length <= 1 ? padL + plotW / 2 : padL + ((idx + 0.5) / pts.length) * plotW;
  const getWcssY = (val: number) =>
    padT + plotH - ((val - minWcss) / wcssRange) * plotH;
  const getSilY = (val: number) => {
    const base = Math.min(0, minSil);
    return padT + plotH - ((val - base) / silRange) * plotH;
  };

  const elbowIndex = pts.findIndex((p) => p.k === sweep.elbowK);
  const elbowX = elbowIndex >= 0 ? getX(elbowIndex) : padL;
  const elbowY = elbowIndex >= 0 ? getWcssY(pts[elbowIndex].inertia) : padT;

  const hoveredPoint = hoveredK !== null ? pts.find((p) => p.k === hoveredK) : null;

  return (
    <div className="p-5 lg:p-6 space-y-5">
      {/* Top Diagnostic Summary Strip */}
      <section className="bg-white border border-[#DDE3EA] rounded-md px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="text-[11px] font-medium text-[#64748B]">
              {t.optimalKStage.recommendedElbow}
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="text-lg font-bold font-mono-num text-[#1D4ED8]">
                K = {sweep.elbowK}
              </span>
              <button
                type="button"
                onClick={() => onApplyK(sweep.elbowK)}
                className="text-xs font-medium px-2 py-0.5 rounded border border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF] hover:bg-[#DBEAFE]"
              >
                {t.optimalKStage.useK} {sweep.elbowK}
              </button>
            </div>
          </div>

          <div className="h-8 w-px bg-[#E2E8F0] hidden sm:block" />

          <div>
            <div className="text-[11px] font-medium text-[#64748B]">
              {t.optimalKStage.recommendedSilhouette}
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="text-lg font-bold font-mono-num text-[#0D9488]">
                K = {sweep.bestSilhouetteK}
              </span>
              <span className="text-xs font-mono-num text-[#475569]">
                (
                {formatNumber(
                  pts.find((p) => p.k === sweep.bestSilhouetteK)?.silhouette ?? 0,
                  4
                )}
                )
              </span>
              <button
                type="button"
                onClick={() => onApplyK(sweep.bestSilhouetteK)}
                className="text-xs font-medium px-2 py-0.5 rounded border border-[#99F6E4] bg-[#F0FDFA] text-[#115E59] hover:bg-[#CCFBF1]"
              >
                {t.optimalKStage.useK} {sweep.bestSilhouetteK}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-[#64748B] font-mono-num">
            {sweep.durationMs.toFixed(0)} ms ·{' '}
            {sweep.silhouetteSampled
              ? `${t.optimalKStage.sampledNote} (n=${sweep.silhouetteSampleSize})`
              : t.optimalKStage.exactNote}
          </span>
          <button
            type="button"
            disabled={isComputing}
            onClick={onRunSweep}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            {isComputing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{t.optimalKStage.rerunSweepBtn}</span>
          </button>
        </div>
      </section>

      {/* Synchronized Elbow & Silhouette Charts */}
      <section className="bg-white border border-[#DDE3EA] rounded-md grid grid-cols-1 xl:grid-cols-2 divide-y xl:divide-y-0 xl:divide-x divide-[#DDE3EA]">
        {/* Elbow Chart */}
        <div className="p-5">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                {t.optimalKStage.elbowTitle}
              </h3>
              <p className="text-xs text-[#64748B]">{t.optimalKStage.elbowSubtitle}</p>
            </div>
            {hoveredPoint && (
              <span className="text-xs font-mono-num bg-[#EFF6FF] text-[#1E40AF] px-2 py-0.5 rounded">
                K={hoveredPoint.k}: {formatNumber(hoveredPoint.inertia, 1)}
              </span>
            )}
          </div>

          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto select-none">
            {/* Y Gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = padT + plotH * (1 - frac);
              const val = minWcss + wcssRange * frac;
              return (
                <g key={frac}>
                  <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#F1F5F9" strokeWidth="1" />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#64748B] text-[10px]"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val.toFixed(0)}
                  </text>
                </g>
              );
            })}

            {/* Vertical Knee Marker */}
            <line
              x1={elbowX}
              y1={padT}
              x2={elbowX}
              y2={padT + plotH}
              stroke="#93C5FD"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />

            {/* Polyline */}
            <polyline
              fill="none"
              stroke="#162447"
              strokeWidth="2.5"
              points={pts.map((p, idx) => `${getX(idx)},${getWcssY(p.inertia)}`).join(' ')}
            />

            {/* Elbow highlight ring */}
            <circle cx={elbowX} cy={elbowY} r="9" fill="none" stroke="#1D4ED8" strokeWidth="1.5" />

            {/* Data points */}
            {pts.map((p, idx) => {
              const cx = getX(idx);
              const cy = getWcssY(p.inertia);
              const isElbow = p.k === sweep.elbowK;
              const isActive = p.k === activeK;
              return (
                <g
                  key={p.k}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredK(p.k)}
                  onMouseLeave={() => setHoveredK(null)}
                  onClick={() => onApplyK(p.k)}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isActive || isElbow ? 5.5 : 4}
                    fill={isElbow ? '#1D4ED8' : isActive ? '#0D9488' : '#FFFFFF'}
                    stroke={isElbow ? '#1D4ED8' : '#162447'}
                    strokeWidth="2"
                  />
                  <text
                    x={cx}
                    y={svgH - 10}
                    textAnchor="middle"
                    className={`text-[11px] ${
                      p.k === activeK ? 'fill-[#1D4ED8] font-bold' : 'fill-[#475569]'
                    }`}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {p.k}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Silhouette Chart */}
        <div className="p-5">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                {t.optimalKStage.silhouetteTitle}
              </h3>
              <p className="text-xs text-[#64748B]">{t.optimalKStage.silhouetteSubtitle}</p>
            </div>
            {hoveredPoint && (
              <span className="text-xs font-mono-num bg-[#F0FDFA] text-[#115E59] px-2 py-0.5 rounded">
                K={hoveredPoint.k}: {hoveredPoint.silhouette.toFixed(4)}
              </span>
            )}
          </div>

          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto select-none">
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = padT + plotH * (1 - frac);
              const base = Math.min(0, minSil);
              const val = base + silRange * frac;
              return (
                <g key={frac}>
                  <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#F1F5F9" strokeWidth="1" />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#64748B] text-[10px]"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {val.toFixed(2)}
                  </text>
                </g>
              );
            })}

            {pts.map((p, idx) => {
              const cx = getBarX(idx);
              const zeroY = getSilY(0);
              const topY = getSilY(p.silhouette);
              const barW = Math.min(34, Math.max(16, (plotW / pts.length) * 0.62));
              const isBest = p.k === sweep.bestSilhouetteK;
              const isActive = p.k === activeK;
              const isHovered = p.k === hoveredK;

              return (
                <g
                  key={p.k}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredK(p.k)}
                  onMouseLeave={() => setHoveredK(null)}
                  onClick={() => onApplyK(p.k)}
                >
                  <rect
                    x={cx - barW / 2}
                    y={Math.min(topY, zeroY)}
                    width={barW}
                    height={Math.max(2, Math.abs(zeroY - topY))}
                    rx="3"
                    fill={
                      isBest
                        ? '#0D9488'
                        : isActive
                          ? '#1D4ED8'
                          : isHovered
                            ? '#64748B'
                            : '#CBD5E1'
                    }
                  />
                  <text
                    x={cx}
                    y={Math.min(topY, zeroY) - 5}
                    textAnchor="middle"
                    className="fill-[#334155] text-[10px]"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {p.silhouette.toFixed(3)}
                  </text>
                  <text
                    x={cx}
                    y={svgH - 10}
                    textAnchor="middle"
                    className={`text-[11px] ${
                      isActive ? 'fill-[#1D4ED8] font-bold' : 'fill-[#475569]'
                    }`}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {p.k}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Orange-style Multi-K Ranking Table */}
      <section className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-[#DDE3EA] bg-[#F8FAFC] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#0F172A]">{t.optimalKStage.tableTitle}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DDE3EA] text-[#475569] bg-white">
                <th className="py-2.5 px-4 font-semibold">{t.optimalKStage.colK}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.optimalKStage.colWcss}</th>
                <th className="py-2.5 px-4 font-semibold text-right">
                  {t.optimalKStage.colSilhouette}
                </th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.optimalKStage.colDbi}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.optimalKStage.colIter}</th>
                <th className="py-2.5 px-4 font-semibold">{t.optimalKStage.colStatus}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.optimalKStage.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {pts.map((pt) => {
                const isActive = pt.k === activeK;
                const isBestSil = pt.k === sweep.bestSilhouetteK;
                const isElbow = pt.k === sweep.elbowK;
                return (
                  <tr
                    key={pt.k}
                    onMouseEnter={() => setHoveredK(pt.k)}
                    onMouseLeave={() => setHoveredK(null)}
                    className={`transition-colors ${
                      isActive ? 'bg-[#EFF6FF]/70' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-mono-num font-semibold text-[#0F172A]">
                      <span>K = {pt.k}</span>
                      {isElbow && (
                        <span className="ml-2 text-[10px] font-sans font-semibold px-1.5 py-0.5 rounded bg-[#DBEAFE] text-[#1E40AF]">
                          Elbow
                        </span>
                      )}
                      {isBestSil && (
                        <span className="ml-1.5 text-[10px] font-sans font-semibold px-1.5 py-0.5 rounded bg-[#CCFBF1] text-[#115E59] inline-flex items-center gap-0.5">
                          <Sparkles className="w-2.5 h-2.5" />
                          Peak Sil
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-[#334155]">
                      {formatNumber(pt.inertia, 2)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num font-semibold text-[#0F172A]">
                      {pt.silhouette.toFixed(4)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-[#334155]">
                      {pt.dbi.toFixed(4)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-[#475569]">
                      {pt.iterations}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                          pt.converged
                            ? 'bg-[#ECFDF5] text-[#065F46]'
                            : 'bg-[#FEF3C7] text-[#92400E]'
                        }`}
                      >
                        {pt.converged
                          ? t.optimalKStage.converged
                          : t.optimalKStage.maxIterReached}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {isActive && hasResult ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8]">
                          <Check className="w-3.5 h-3.5" />
                          {t.optimalKStage.activeK}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onApplyK(pt.k)}
                          className={`px-2.5 py-1 rounded border text-xs font-medium ${
                            isActive
                              ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]'
                              : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                          }`}
                        >
                          {t.optimalKStage.useK} {pt.k}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Academic Methodological Footnote */}
      <section className="bg-[#F8FAFC] border border-[#DDE3EA] rounded-md px-4 py-3 flex items-start gap-3 text-xs text-[#475569]">
        <Info className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-[#0F172A]">{t.optimalKStage.guideTitle}: </span>
          <span>{t.optimalKStage.guideBody}</span>
        </div>
      </section>
    </div>
  );
};
