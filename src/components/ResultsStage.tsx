import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Pencil,
  Play,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { formatInt, formatNumber, getClusterColor } from '../constants/palette';
import { buildResearchConclusion, buildSuggestedNamesMap } from '../core/conclusionBuilder';
import type { TranslationStrings } from '../i18n/translations';
import type { ClusteringResult, Language, ParsedDataset, SweepResult } from '../types/clustering';
import { ConclusionPanel } from './ConclusionPanel';
import {
  ClusterIdentityCard,
  ClusterProfilesView,
  DataikuHeatmapView,
} from './ProfileCharts';
import { ScatterPlotCanvas } from './ScatterPlotCanvas';

interface ResultsStageProps {
  t: TranslationStrings;
  lang: Language;
  dataset: ParsedDataset | null;
  result: ClusteringResult | null;
  sweep: SweepResult | null;
  isStale: boolean;
  clusterNames: Record<number, string>;
  onRenameCluster: (clusterId: number, newName: string) => void;
  onApplySuggestedNames?: (names: Record<number, string>) => void;
  onRunKMeans: () => void;
  onGoToMembers: () => void;
  hasMinFeatures: boolean;
}

type InsightTab = 'identity' | 'heatmap' | 'profiles';

export const ResultsStage: React.FC<ResultsStageProps> = ({
  t,
  lang,
  dataset,
  result,
  sweep,
  isStale,
  clusterNames,
  onRenameCluster,
  onApplySuggestedNames,
  onRunKMeans,
  onGoToMembers,
  hasMinFeatures,
}) => {
  const [insightTab, setInsightTab] = useState<InsightTab>('identity');
  const [focusCluster, setFocusCluster] = useState<number | 'all'>('all');
  const [selectedProfileId, setSelectedProfileId] = useState<number>(0);
  const [showTechMetrics, setShowTechMetrics] = useState(false);
  const [editingClusterId, setEditingClusterId] = useState<number | null>(null);
  const [draftName, setDraftName] = useState('');
  const cancelEditRef = useRef(false);

  const conclusion = useMemo(() => {
    if (!dataset || !result) return null;
    return buildResearchConclusion(dataset, result, sweep, clusterNames, lang);
  }, [dataset, result, sweep, clusterNames, lang]);

  if (!dataset || !result || !conclusion) {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-8">
          <h2 className="text-xl font-bold tracking-tight text-[#111827]">
            {t.resultsStage.noResultTitle}
          </h2>
          <p className="mt-2 text-sm text-[#475569] leading-relaxed">
            {t.resultsStage.noResultDesc}
          </p>
          {dataset && hasMinFeatures && (
            <button
              type="button"
              onClick={onRunKMeans}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1D4ED8] transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{t.sidebar.runKMeans}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const handleApplyAutoNames = () => {
    if (!onApplySuggestedNames) return;
    onApplySuggestedNames(buildSuggestedNamesMap(result, lang));
  };

  const commitEdit = (clusterId: number) => {
    if (cancelEditRef.current) {
      cancelEditRef.current = false;
      setEditingClusterId(null);
      return;
    }
    const trimmed = draftName.trim();
    if (trimmed) onRenameCluster(clusterId, trimmed);
    setEditingClusterId(null);
  };

  return (
    <div className="p-5 lg:p-7 max-w-7xl mx-auto space-y-6">
      {isStale && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#92400E]">
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
            <span>{t.resultsStage.staleBanner}</span>
          </span>
          <button
            type="button"
            disabled={!hasMinFeatures}
            onClick={onRunKMeans}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#D97706] text-white font-semibold hover:bg-[#B45309] disabled:opacity-40"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.resultsStage.rerunBtn}</span>
          </button>
        </div>
      )}

      {/* Prominent Page Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#111827]">
            {t.resultsStage.pageTitle}
          </h2>
          <p className="mt-1 text-sm text-[#475569]">{t.resultsStage.pageSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowTechMetrics((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
        >
          {showTechMetrics ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
          <span>
            {t.resultsStage.metricsToggle} · Sil {result.silhouetteScore.toFixed(3)}
          </span>
        </button>
      </header>

      {/* Part 1: Distribution & Accessible Cluster Selector */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
            {t.resultsStage.sectionDistTitle}
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] text-[#64748B]">{t.resultsStage.renameHint}</span>
            {onApplySuggestedNames && (
              <button
                type="button"
                onClick={handleApplyAutoNames}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
              >
                <Sparkles className="w-3 h-3" />
                <span>{t.resultsStage.applySuggestedNamesBtn}</span>
              </button>
            )}
          </div>
        </div>

        {/* Visual Proportion Bar */}
        <div
          className="w-full h-2.5 rounded-full overflow-hidden flex bg-[#F1F5F9]"
          aria-label="Cluster size distribution"
        >
          {result.profiles.map((p) => (
            <div
              key={p.clusterId}
              style={{
                width: `${p.percentage}%`,
                backgroundColor: getClusterColor(p.clusterId),
              }}
              title={`${clusterNames[p.clusterId] || p.defaultLabel}: ${formatInt(p.size)} (${p.percentage.toFixed(1)}%)`}
            />
          ))}
        </div>

        {/* Accessible Cluster Pill Buttons + Sibling Rename Button */}
        <div className="flex flex-wrap items-center gap-2">
          {result.profiles.map((p) => {
            const label = clusterNames[p.clusterId] || p.defaultLabel;
            const isSelected = selectedProfileId === p.clusterId || focusCluster === p.clusterId;
            const isEditing = editingClusterId === p.clusterId;

            if (isEditing) {
              return (
                <div
                  key={p.clusterId}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#2563EB] bg-white"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: getClusterColor(p.clusterId) }}
                  />
                  <input
                    type="text"
                    autoFocus
                    aria-label={`Edit name for ${label}`}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={() => commitEdit(p.clusterId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitEdit(p.clusterId);
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        cancelEditRef.current = true;
                        setEditingClusterId(null);
                      }
                    }}
                    className="w-32 text-xs font-medium text-[#111827] focus:outline-none"
                  />
                </div>
              );
            }

            return (
              <div
                key={p.clusterId}
                className={`inline-flex items-center rounded-full border transition-colors ${
                  isSelected
                    ? 'bg-[#EFF6FF] border-[#2563EB]'
                    : 'bg-white border-[#CBD5E1] hover:border-[#94A3B8]'
                }`}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedProfileId(p.clusterId);
                    setFocusCluster((prev) => (prev === p.clusterId ? 'all' : p.clusterId));
                  }}
                  className="inline-flex items-center gap-2 pl-3 pr-2 py-1.5 text-xs focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded-l-full"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: getClusterColor(p.clusterId) }}
                  />
                  <span className="font-semibold text-[#111827]">{label}</span>
                  <span className="font-mono-num text-[#64748B]">
                    {formatInt(p.size)} ({p.percentage.toFixed(0)}%)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    cancelEditRef.current = false;
                    setEditingClusterId(p.clusterId);
                    setDraftName(label);
                  }}
                  aria-label={`Rename ${label}`}
                  className="pr-2.5 pl-1 py-1.5 text-[#94A3B8] hover:text-[#2563EB] rounded-r-full focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {showTechMetrics && (
          <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#475569] font-mono-num">
            <span>
              {t.resultsStage.metrics.clusters}:{' '}
              <strong className="text-[#111827]">{result.config.k}</strong>
            </span>
            <span>
              {t.resultsStage.metrics.silhouette}:{' '}
              <strong className="text-[#0D9488]">{result.silhouetteScore.toFixed(4)}</strong>
            </span>
            <span>
              {t.resultsStage.metrics.wcss}:{' '}
              <strong className="text-[#111827]">{formatNumber(result.inertia, 1)}</strong>
            </span>
            <span>
              {t.resultsStage.metrics.dbi}:{' '}
              <strong className="text-[#111827]">{result.dbi.toFixed(4)}</strong>
            </span>
            <span>
              {t.resultsStage.metrics.iterations}:{' '}
              <strong className="text-[#111827]">{result.iterations}</strong>
            </span>
            <span>
              {t.resultsStage.metrics.time}:{' '}
              <strong className="text-[#111827]">{result.durationMs.toFixed(0)} ms</strong>
            </span>
          </div>
        )}
      </section>

      {/* Part 2: Primary Scatter Visualization + Interpretation Card */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
          {t.resultsStage.sectionExploreTitle}
        </h3>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-7">
            <ScatterPlotCanvas
              t={t}
              dataset={dataset}
              result={result}
              clusterNames={clusterNames}
              focusCluster={focusCluster}
              onSelectCluster={(id) => {
                setFocusCluster(id);
                if (id !== 'all') setSelectedProfileId(id);
              }}
            />
          </div>

          <div className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div
              className="px-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-1"
              role="tablist"
            >
              {(
                [
                  { id: 'identity', label: t.resultsStage.subTabs.identity },
                  { id: 'heatmap', label: t.resultsStage.subTabs.heatmap },
                  { id: 'profiles', label: t.resultsStage.subTabs.profiles },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={insightTab === tab.id}
                  onClick={() => setInsightTab(tab.id)}
                  className={`flex-1 px-2 py-2.5 text-[11px] sm:text-xs text-center whitespace-nowrap border-b-2 transition-colors ${
                    insightTab === tab.id
                      ? 'border-[#2563EB] text-[#1D4ED8] font-semibold bg-white'
                      : 'border-transparent text-[#64748B] font-medium hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {insightTab === 'identity' && (
                <ClusterIdentityCard
                  t={t}
                  result={result}
                  clusterNames={clusterNames}
                  activeClusterId={selectedProfileId}
                  onSelectClusterId={(id) => {
                    setSelectedProfileId(id);
                    setFocusCluster(id);
                  }}
                />
              )}

              {insightTab === 'heatmap' && (
                <DataikuHeatmapView t={t} result={result} clusterNames={clusterNames} />
              )}

              {insightTab === 'profiles' && (
                <ClusterProfilesView t={t} result={result} clusterNames={clusterNames} />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Part 3: Research Conclusion & Presentation Takeaways */}
      <ConclusionPanel
        t={t}
        conclusion={conclusion}
        onApplySuggestedNames={onApplySuggestedNames ? handleApplyAutoNames : undefined}
        onFocusCluster={(cId) => {
          setSelectedProfileId(cId);
          setFocusCluster(cId);
        }}
      />

      {/* Part 4: Next Step Bridge to Members & Export */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
          {t.resultsStage.nextStepLabel}
        </span>
        <button
          type="button"
          onClick={onGoToMembers}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors"
        >
          <span>
            {t.resultsStage.goToMembersBtn.replace('{n}', formatInt(result.rowIndices.length))}
          </span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>
    </div>
  );
};
