import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCopy,
  Lightbulb,
  Sparkles,
  Target,
} from 'lucide-react';
import { formatInt, formatNumber, getClusterColor } from '../constants/palette';
import type { ResearchConclusion } from '../core/conclusionBuilder';
import type { TranslationStrings } from '../i18n/translations';

interface ConclusionPanelProps {
  t: TranslationStrings;
  conclusion: ResearchConclusion;
  onApplySuggestedNames?: () => void;
  onFocusCluster?: (clusterId: number) => void;
}

export const ConclusionPanel: React.FC<ConclusionPanelProps> = ({
  t,
  conclusion,
  onApplySuggestedNames,
  onFocusCluster,
}) => {
  const [copied, setCopied] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const c = t.resultsStage.conclusion;

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(conclusion.presentationScript);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setShowScript(true);
    }
  };

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
            {t.resultsStage.sectionConclusionTitle}
          </h3>
          <p className="mt-1 text-sm text-[#475569] max-w-3xl leading-relaxed">{c.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onApplySuggestedNames && (
            <button
              type="button"
              onClick={onApplySuggestedNames}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-xs font-semibold text-[#1D4ED8] hover:bg-[#F8FAFC] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.resultsStage.applySuggestedNamesBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyScript}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold text-white transition-colors ${
              copied ? 'bg-[#059669] hover:bg-[#047857]' : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{c.copiedBtn}</span>
              </>
            ) : (
              <>
                <ClipboardCopy className="w-3.5 h-3.5" />
                <span>{c.copyBtn}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2-Column Flat ClustVis-Style Analytical Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Ranked Cluster Tiers & Recommendations (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#2563EB]" />
              <h4 className="text-sm font-semibold text-[#111827]">{c.tierSectionTitle}</h4>
            </div>
            <span className="text-[11px] text-[#64748B]">{conclusion.qualityVerdict}</span>
          </div>

          <div className="space-y-3">
            {conclusion.rankedClusters.map((item) => {
              const color = getClusterColor(item.clusterId);
              const roleStyles =
                item.tierRole === 'priority'
                  ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                  : item.tierRole === 'benchmark'
                    ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                    : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';

              return (
                <div
                  key={item.clusterId}
                  onClick={() => onFocusCluster?.(item.clusterId)}
                  className={`border border-[#E2E8F0] bg-[#F8FAFC] rounded-md p-3.5 space-y-2 transition-colors ${
                    onFocusCluster ? 'cursor-pointer hover:border-[#94A3B8]' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-sm font-semibold text-[#111827]">{item.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${roleStyles}`}
                      >
                        {item.tierBadge}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono-num shrink-0">
                      <span className="text-[#475569]">
                        {formatInt(item.size)} {c.studentsUnit} ({formatNumber(item.percentage, 1)}%)
                      </span>
                      <span className="bg-white border border-[#E2E8F0] px-2 py-0.5 rounded font-semibold text-[#111827]">
                        {c.meanLabel} {formatNumber(item.overallMean, 1)}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#334155] leading-relaxed">{item.specialtySummary}</p>

                  <div className="bg-white border border-[#E2E8F0] rounded px-3 py-2 text-xs text-[#334155] flex items-start gap-2">
                    <Lightbulb className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-[#92400E]">{item.actionTag}: </span>
                      <span>{item.recommendation}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Subject Difficulty Ranking & Context Signals (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-[#111827]">{c.difficultySectionTitle}</h4>
              <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                {c.difficultySectionSub}
              </p>
            </div>

            <div className="border border-[#E2E8F0] rounded-md overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
                    <th className="py-2 px-3 font-semibold">{c.subjectCol}</th>
                    <th className="py-2 px-2 font-semibold text-right">{c.cohortAvgCol}</th>
                    <th className="py-2 px-2 font-semibold text-right">{c.priorityAvgCol}</th>
                    <th className="py-2 px-2.5 font-semibold text-right">{c.levelCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] bg-white">
                  {conclusion.subjectDifficulty.map((subj) => {
                    const pillCls =
                      subj.difficulty === 'difficult'
                        ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                        : subj.difficulty === 'moderate'
                          ? 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]'
                          : 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]';

                    return (
                      <tr key={subj.feature} className="hover:bg-[#F8FAFC]">
                        <td className="py-2 px-3 font-medium text-[#111827]">
                          {subj.label}
                          <span className="block text-[10px] font-mono-num font-normal text-[#64748B]">
                            {formatNumber(subj.belowThresholdPercent, 0)}% &lt;{' '}
                            {formatNumber(subj.thresholdValue, 0)}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-mono-num font-semibold text-[#111827]">
                          {formatNumber(subj.globalMean, 1)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono-num text-[#475569]">
                          {formatNumber(subj.weakestClusterMean, 1)}
                        </td>
                        <td className="py-2 px-2.5 text-right whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border ${pillCls}`}
                          >
                            {c.levels[subj.difficulty]}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="text-[11px] font-mono-num text-[#64748B]">
              {conclusion.thresholdUsedLabel}
            </div>
          </div>

          {conclusion.behavioralFactors.length > 0 && (
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
              <h4 className="text-sm font-semibold text-[#111827]">{c.factorsTitle}</h4>
              <div className="space-y-2">
                {conclusion.behavioralFactors.map((factor) => (
                  <div
                    key={factor.column}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-md px-3 py-2 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#111827]">{factor.label}</span>
                      <span className="text-[11px] text-[#64748B]">{factor.deltaSummary}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[#475569]">
                      <span>
                        {c.factorsPriorityCol}:{' '}
                        <strong className="text-[#991B1B]">{factor.prioritySummary}</strong>
                      </span>
                      <span>
                        {c.factorsTopCol}:{' '}
                        <strong className="text-[#065F46]">{factor.benchmarkSummary}</strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom: 3 Actionable Next Steps + Journal Note + Copyable Script Drawer */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[#111827]">{c.whatNextTitle}</h4>
          <button
            type="button"
            onClick={() => setShowScript((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
          >
            {showScript ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
            <span>{showScript ? c.hideScriptBtn : c.showScriptBtn}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {conclusion.nextActionSteps.map((step) => (
            <div key={step.title} className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-3.5 space-y-1.5">
              <div className="text-xs font-semibold text-[#1D4ED8] leading-snug">{step.title}</div>
              <p className="text-xs text-[#475569] leading-relaxed">{step.detail}</p>
            </div>
          ))}
        </div>

        {showScript && (
          <div className="space-y-2 pt-2">
            <div className="text-xs font-semibold text-[#475569]">{c.scriptTitle}</div>
            <pre className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-md p-4 text-xs text-[#111827] whitespace-pre-wrap leading-relaxed font-sans select-all">
              {conclusion.presentationScript}
            </pre>
          </div>
        )}

        <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-md px-4 py-3 flex items-start gap-2.5 text-xs text-[#1E3A8A]">
          <BookOpen className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>{c.journalNoteTitle}</strong> {c.journalNoteBody}
          </p>
        </div>
      </div>
    </section>
  );
};
