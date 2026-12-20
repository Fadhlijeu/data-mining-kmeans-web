import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Info,
  Loader2,
  Play,
  RefreshCw,
} from 'lucide-react';
import { formatNumber } from '../constants/palette';
import type { TranslationStrings } from '../i18n/translations';
import type { SweepResult } from '../types/clustering';

interface OptimalKStageProps {
  t: TranslationStrings;
  sweep: SweepResult | null;
  isStale: boolean;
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
  isStale,
  activeK,
  hasResult,
  hasDataset,
  hasMinFeatures,
  isComputing,
  progressText,
  onRunSweep,
  onApplyK,
}) => {
  const [showTable, setShowTable] = useState(false);

  if (!hasDataset) {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 text-sm text-[#475569]">
          {t.optimalKStage.noData}
        </div>
      </div>
    );
  }

  if (!sweep) {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-8">
          <h2 className="text-xl font-bold tracking-tight text-[#111827]">
            {t.optimalKStage.needRunTitle}
          </h2>
          <p className="mt-2 text-sm text-[#475569] leading-relaxed">
            {t.optimalKStage.needRunDesc}
          </p>
          <button
            type="button"
            disabled={!hasMinFeatures || isComputing}
            onClick={onRunSweep}
            className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-45"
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
  const maxSil = Math.max(...pts.map((p) => p.silhouette), 0.05);

  const svgW = 500;
  const svgH = 240;
  const padL = 52;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const getX = (idx: number) =>
    pts.length <= 1 ? padL + plotW / 2 : padL + (idx / (pts.length - 1)) * plotW;
  const getWcssY = (val: number) =>
    padT + plotH - ((val - minWcss) / wcssRange) * plotH;

  const elbowIdx = pts.findIndex((p) => p.k === sweep.elbowK);
  const elbowX = elbowIdx >= 0 ? getX(elbowIdx) : padL;
  const elbowY = elbowIdx >= 0 ? getWcssY(pts[elbowIdx].inertia) : padT;

  const guidanceMessage =
    sweep.elbowK === sweep.bestSilhouetteK
      ? t.optimalKStage.guidanceAligned.replace('{k}', String(sweep.elbowK))
      : t.optimalKStage.guidanceSplit
          .replace('{sil}', String(sweep.bestSilhouetteK))
          .replace('{elbow}', String(sweep.elbowK));

  return (
    <div className="p-5 lg:p-7 max-w-6xl mx-auto space-y-6">
      {isStale && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#92400E]">
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
            <span>{t.optimalKStage.staleBanner}</span>
          </span>
          <button
            type="button"
            disabled={isComputing || !hasMinFeatures}
            onClick={onRunSweep}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#D97706] text-white font-semibold hover:bg-[#B45309] disabled:opacity-40"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.optimalKStage.rerunSweepBtn}</span>
          </button>
        </div>
      )}

      {/* Stage Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#111827]">
            {t.optimalKStage.pageTitle}
          </h2>
          <p className="mt-1 text-sm text-[#475569]">{t.optimalKStage.pageSubtitle}</p>
        </div>

        <button
          type="button"
          disabled={isComputing}
          onClick={onRunSweep}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#CBD5E1] bg-white text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] shrink-0"
        >
          {isComputing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>{t.optimalKStage.rerunSweepBtn}</span>
        </button>
      </header>

      {/* Candidate Comparison & Decision Guidance */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onApplyK(sweep.elbowK)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] hover:border-[#2563EB] text-xs transition-colors"
          >
            <span className="text-[#1E40AF] font-medium">{t.optimalKStage.recommendedElbow}:</span>
            <span className="font-mono-num font-bold text-[#1D4ED8]">K = {sweep.elbowK}</span>
          </button>

          <button
            type="button"
            onClick={() => onApplyK(sweep.bestSilhouetteK)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#FFF7ED] border border-[#FED7AA] hover:border-[#EA580C] text-xs transition-colors"
          >
            <span className="text-[#9A3412] font-medium">
              {t.optimalKStage.recommendedSilhouette}:
            </span>
            <span className="font-mono-num font-bold text-[#C2410C]">
              K = {sweep.bestSilhouetteK}
            </span>
          </button>
        </div>

        <p className="text-xs text-[#334155] leading-relaxed flex items-start gap-2">
          <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          <span>{guidanceMessage}</span>
        </p>
      </section>

      {/* Side-by-Side: Elbow Curve + Orange-style Scoring Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <h3 className="text-sm font-semibold text-[#111827]">{t.optimalKStage.elbowTitle}</h3>
          <p className="text-xs text-[#64748B] mt-0.5 mb-3">{t.optimalKStage.elbowSubtitle}</p>

          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto select-none">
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
                    className="fill-[#94A3B8] text-[10px]"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val.toFixed(0)}
                  </text>
                </g>
              );
            })}

            <line
              x1={elbowX}
              y1={padT}
              x2={elbowX}
              y2={padT + plotH}
              stroke="#BFDBFE"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />

            <polyline
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.5"
              strokeLinejoin="round"
              points={pts.map((p, idx) => `${getX(idx)},${getWcssY(p.inertia)}`).join(' ')}
            />

            <circle cx={elbowX} cy={elbowY} r="9" fill="#DBEAFE" fillOpacity="0.6" />

            {pts.map((p, idx) => {
              const cx = getX(idx);
              const cy = getWcssY(p.inertia);
              const isElbow = p.k === sweep.elbowK;
              const isActive = p.k === activeK;
              return (
                <g
                  key={p.k}
                  role="button"
                  tabIndex={0}
                  aria-label={`${t.optimalKStage.useK} ${p.k}`}
                  className="cursor-pointer focus:outline-none"
                  onClick={() => onApplyK(p.k)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onApplyK(p.k);
                    }
                  }}
                >
                  <rect
                    x={cx - 16}
                    y={padT}
                    width={32}
                    height={svgH - padT}
                    fill="transparent"
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isElbow || isActive ? 5.5 : 4}
                    fill={isElbow ? '#2563EB' : '#FFFFFF'}
                    stroke="#2563EB"
                    strokeWidth="2"
                  />
                  <text
                    x={cx}
                    y={svgH - 10}
                    textAnchor="middle"
                    className={`text-[11px] ${
                      isElbow ? 'fill-[#2563EB] font-bold' : 'fill-[#64748B]'
                    }`}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {p.k}
                  </text>
                </g>
              );
            })}
          </svg>
        </section>

        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <h3 className="text-sm font-semibold text-[#111827]">
            {t.optimalKStage.silhouetteTitle}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5 mb-3">
            {t.optimalKStage.silhouetteSubtitle}
          </p>

          <div className="divide-y divide-[#F1F5F9]">
            {pts.map((pt) => {
              const barPct = Math.max(4, Math.min(100, (pt.silhouette / maxSil) * 100));
              const isBest = pt.k === sweep.bestSilhouetteK;
              const isActive = pt.k === activeK;

              return (
                <div
                  key={pt.k}
                  className={`py-2 px-2.5 flex items-center gap-3 rounded-md transition-colors ${
                    isActive ? 'bg-[#EFF6FF]/60' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <span className="w-14 whitespace-nowrap shrink-0 text-xs font-mono-num font-semibold text-[#111827]">
                    k = {pt.k}
                  </span>

                  <div className="flex-1 flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span className={isBest ? 'font-bold text-[#EA580C]' : 'text-[#334155]'}>
                        {pt.silhouette.toFixed(3)}
                      </span>
                      {pt.k === sweep.elbowK && (
                        <span className="text-[10px] font-sans font-medium text-[#2563EB]">
                          Elbow
                        </span>
                      )}
                    </div>
                    <div className="w-full h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${barPct}%`,
                          backgroundColor: isBest ? '#FB923C' : '#CBD5E1',
                        }}
                      />
                    </div>
                  </div>

                  {isActive && hasResult ? (
                    <span className="w-24 text-right inline-flex items-center justify-end gap-1 text-xs font-semibold text-[#2563EB]">
                      <Check className="w-3.5 h-3.5" />
                      {t.optimalKStage.activeK}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onApplyK(pt.k)}
                      className="w-24 text-right text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      {t.optimalKStage.useK} {pt.k}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Note + Optional Detailed Numbers */}
      <div className="flex flex-col gap-3">
        <p className="text-xs text-[#64748B]">{t.optimalKStage.tipText}</p>

        <div>
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#111827]"
          >
            {showTable ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
            <span>{t.optimalKStage.showDetailTable}</span>
          </button>

          {showTable && (
            <div className="mt-2 bg-white border border-[#E2E8F0] rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                    <th className="py-2.5 px-4 font-medium">{t.optimalKStage.colK}</th>
                    <th className="py-2.5 px-4 font-medium text-right">
                      {t.optimalKStage.colWcss}
                    </th>
                    <th className="py-2.5 px-4 font-medium text-right">
                      {t.optimalKStage.colSilhouette}
                    </th>
                    <th className="py-2.5 px-4 font-medium text-right">
                      {t.optimalKStage.colDbi}
                    </th>
                    <th className="py-2.5 px-4 font-medium text-right">
                      {t.optimalKStage.colIter}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] font-mono-num">
                  {pts.map((pt) => (
                    <tr key={pt.k} className="hover:bg-[#F8FAFC]">
                      <td className="py-2 px-4 font-semibold text-[#111827]">K = {pt.k}</td>
                      <td className="py-2 px-4 text-right">{formatNumber(pt.inertia, 1)}</td>
                      <td className="py-2 px-4 text-right">{pt.silhouette.toFixed(4)}</td>
                      <td className="py-2 px-4 text-right">{pt.dbi.toFixed(4)}</td>
                      <td className="py-2 px-4 text-right">{pt.iterations}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
