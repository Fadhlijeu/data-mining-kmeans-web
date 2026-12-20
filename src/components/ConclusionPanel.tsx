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
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#534D42]">
            {t.resultsStage.sectionConclusionTitle}
          </h3>
          <p className="mt-1 text-sm text-[#3C372E] max-w-3xl leading-relaxed">{c.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onApplySuggestedNames && (
            <button
              type="button"
              onClick={onApplySuggestedNames}
              className="skeuo-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-[#163C8C]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1B449E]" />
              <span>{t.resultsStage.applySuggestedNamesBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyScript}
            className={`${
              copied ? 'skeuo-btn-emerald' : 'skeuo-btn-primary'
            } inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold`}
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

      {/* Main 2-Column Tactile Research Notebook Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Ranked Cluster Tiers & Recommendations (7 cols) */}
        <div className="lg:col-span-7 skeuo-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5DEC9]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg skeuo-well-light flex items-center justify-center">
                <Target className="w-4 h-4 text-[#1B449E]" />
              </div>
              <h4 className="text-sm font-bold text-[#1F242D]">{c.tierSectionTitle}</h4>
            </div>
            <span className="text-[11px] font-medium text-[#534D42]">
              {conclusion.qualityVerdict}
            </span>
          </div>

          <div className="space-y-3">
            {conclusion.rankedClusters.map((item) => {
              const color = getClusterColor(item.clusterId);
              const roleStyles =
                item.tierRole === 'priority'
                  ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]'
                  : item.tierRole === 'benchmark'
                    ? 'bg-[#E6F7F1] text-[#065F46] border-[#8FD4BC]'
                    : 'bg-[#E8F0FE] text-[#163C8C] border-[#93C5FD]';

              return (
                <div
                  key={item.clusterId}
                  onClick={() => onFocusCluster?.(item.clusterId)}
                  className={`skeuo-card-soft rounded-xl p-3.5 space-y-2 transition-colors ${
                    onFocusCluster ? 'cursor-pointer hover:border-[#9CA3AF]' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0 skeuo-badge-led"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-sm font-bold text-[#1F242D]">{item.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${roleStyles}`}
                      >
                        {item.tierBadge}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono-num shrink-0">
                      <span className="text-[#534D42]">
                        {formatInt(item.size)} {c.studentsUnit} ({formatNumber(item.percentage, 1)}%)
                      </span>
                      <span className="skeuo-well-light px-2 py-0.5 rounded-md font-bold text-[#1F242D]">
                        {c.meanLabel} {formatNumber(item.overallMean, 1)}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#3C372E] leading-relaxed">{item.specialtySummary}</p>

                  <div className="skeuo-well-light rounded-lg px-3 py-2 text-xs text-[#1F242D] flex items-start gap-2">
                    <Lightbulb className="w-3.5 h-3.5 text-[#B45309] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#78350F]">{item.actionTag}: </span>
                      <span className="text-[#3C372E]">{item.recommendation}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Subject Difficulty Ranking & Behavioral Context (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="skeuo-card rounded-2xl p-5 space-y-3">
            <div>
              <h4 className="text-sm font-bold text-[#1F242D]">{c.difficultySectionTitle}</h4>
              <p className="text-xs text-[#534D42] mt-0.5 leading-relaxed">
                {c.difficultySectionSub}
              </p>
            </div>

            <div className="border border-[#D5CCBA] rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8F5EC] border-b border-[#DCD4C3] text-[#534D42]">
                    <th className="py-2 px-3 font-semibold">{c.subjectCol}</th>
                    <th className="py-2 px-2 font-semibold text-right">{c.cohortAvgCol}</th>
                    <th className="py-2 px-2 font-semibold text-right">{c.priorityAvgCol}</th>
                    <th className="py-2 px-2.5 font-semibold text-right">{c.levelCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4D7] bg-[#FDFCF8]">
                  {conclusion.subjectDifficulty.map((subj) => {
                    const pillCls =
                      subj.difficulty === 'difficult'
                        ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]'
                        : subj.difficulty === 'moderate'
                          ? 'bg-[#FEF3C7] text-[#92400E] border-[#E5C158]'
                          : 'bg-[#E6F7F1] text-[#065F46] border-[#8FD4BC]';

                    return (
                      <tr key={subj.feature} className="hover:bg-[#F5F1E8]">
                        <td className="py-2 px-3 font-semibold text-[#1F242D]">
                          {subj.label}
                          <span className="block text-[10px] font-mono-num font-normal text-[#6E6759]">
                            {formatNumber(subj.belowThresholdPercent, 0)}% &lt;{' '}
                            {formatNumber(subj.thresholdValue, 0)}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-mono-num font-bold text-[#1F242D]">
                          {formatNumber(subj.globalMean, 1)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono-num text-[#534D42]">
                          {formatNumber(subj.weakestClusterMean, 1)}
                        </td>
                        <td className="py-2 px-2.5 text-right whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${pillCls}`}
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
            <div className="text-[11px] font-mono-num text-[#6E6759]">
              {conclusion.thresholdUsedLabel}
            </div>
          </div>

          {conclusion.behavioralFactors.length > 0 && (
            <div className="skeuo-card rounded-2xl p-5 space-y-3">
              <h4 className="text-sm font-bold text-[#1F242D]">{c.factorsTitle}</h4>
              <div className="space-y-2">
                {conclusion.behavioralFactors.map((factor) => (
                  <div
                    key={factor.column}
                    className="skeuo-well-light rounded-xl px-3 py-2 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1F242D]">{factor.label}</span>
                      <span className="text-[11px] text-[#534D42]">{factor.deltaSummary}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[#534D42]">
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
      <div className="skeuo-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-[#1F242D]">{c.whatNextTitle}</h4>
          <button
            type="button"
            onClick={() => setShowScript((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#163C8C] hover:underline"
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
            <div key={step.title} className="skeuo-card-soft rounded-xl p-3.5 space-y-1.5">
              <div className="text-xs font-bold text-[#163C8C] leading-snug">{step.title}</div>
              <p className="text-xs text-[#3C372E] leading-relaxed">{step.detail}</p>
            </div>
          ))}
        </div>

        {showScript && (
          <div className="space-y-2 pt-2">
            <div className="text-xs font-bold text-[#534D42]">{c.scriptTitle}</div>
            <pre className="skeuo-well rounded-xl p-4 text-xs text-[#1F242D] whitespace-pre-wrap leading-relaxed font-sans select-all">
              {conclusion.presentationScript}
            </pre>
          </div>
        )}

        <div className="skeuo-note rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-[#534D42]">
          <BookOpen className="w-4 h-4 text-[#92400E] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-[#78350F]">{c.journalNoteTitle}</strong> {c.journalNoteBody}
          </p>
        </div>
      </div>
    </section>
  );
};
