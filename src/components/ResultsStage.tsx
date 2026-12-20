import React, { useState } from 'react';
import { Pencil, Play } from 'lucide-react';
import { formatInt, formatNumber, getClusterColor } from '../constants/palette';
import type { TranslationStrings } from '../i18n/translations';
import type { ClusteringResult, ParsedDataset } from '../types/clustering';
import { ClusterProfilesView, DataikuHeatmapView } from './ProfileCharts';
import { ScatterPlotCanvas } from './ScatterPlotCanvas';

interface ResultsStageProps {
  t: TranslationStrings;
  dataset: ParsedDataset | null;
  result: ClusteringResult | null;
  clusterNames: Record<number, string>;
  onRenameCluster: (clusterId: number, newName: string) => void;
  onRunKMeans: () => void;
  hasMinFeatures: boolean;
}

type ResultsSubTab = 'scatter' | 'heatmap' | 'profiles';

export const ResultsStage: React.FC<ResultsStageProps> = ({
  t,
  dataset,
  result,
  clusterNames,
  onRenameCluster,
  onRunKMeans,
  hasMinFeatures,
}) => {
  const [subTab, setSubTab] = useState<ResultsSubTab>('scatter');
  const [centroidScale, setCentroidScale] = useState<'original' | 'z'>('original');
  const [editingClusterId, setEditingClusterId] = useState<number | null>(null);
  const [draftName, setDraftName] = useState('');

  if (!dataset || !result) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="bg-white border border-[#DDE3EA] rounded-lg p-8">
          <h2 className="text-lg font-semibold text-[#0F172A]">{t.resultsStage.noResultTitle}</h2>
          <p className="mt-2 text-sm text-[#475569] leading-relaxed">
            {t.resultsStage.noResultDesc}
          </p>
          {dataset && hasMinFeatures && (
            <button
              type="button"
              onClick={onRunKMeans}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{t.sidebar.runKMeans}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const commitEdit = (clusterId: number) => {
    const trimmed = draftName.trim();
    if (trimmed) {
      onRenameCluster(clusterId, trimmed);
    }
    setEditingClusterId(null);
  };

  return (
    <div className="p-5 lg:p-6 space-y-5">
      {/* Unified Evaluation Metrics Bar (single hairline strip) */}
      <section className="bg-white border border-[#DDE3EA] rounded-md grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#DDE3EA]">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.resultsStage.metrics.activeClusters}
          </div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#0F172A]">
            K = {result.config.k}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.resultsStage.metrics.silhouette}
          </div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#0D9488]">
            {result.silhouetteScore.toFixed(4)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.resultsStage.metrics.wcss}
          </div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#0F172A]">
            {formatNumber(result.inertia, 1)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.resultsStage.metrics.dbi}
          </div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#0F172A]">
            {result.dbi.toFixed(4)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.resultsStage.metrics.iterations}
          </div>
          <div className="mt-0.5 text-lg font-semibold font-mono-num text-[#334155]">
            {result.iterations}{' '}
            <span className="text-xs font-sans font-normal text-[#059669]">
              ({result.converged ? t.optimalKStage.converged : t.optimalKStage.maxIterReached})
            </span>
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.resultsStage.metrics.computeTime}
          </div>
          <div className="mt-0.5 text-lg font-semibold font-mono-num text-[#334155]">
            {result.durationMs.toFixed(0)} ms
          </div>
        </div>
      </section>

      {/* Dataiku-style Cluster Distribution Ribbon & Editable Cluster Roster */}
      <section className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-[#DDE3EA] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">{t.resultsStage.rosterTitle}</h2>
            <p className="text-xs text-[#64748B]">{t.resultsStage.rosterHint}</p>
          </div>
          {/* Proportion Ribbon */}
          <div className="w-full sm:w-80 h-3 rounded-full overflow-hidden flex border border-[#CBD5E1]">
            {result.profiles.map((p) => (
              <div
                key={p.clusterId}
                style={{
                  width: `${p.percentage}%`,
                  backgroundColor: getClusterColor(p.clusterId),
                }}
                title={`${clusterNames[p.clusterId] || p.defaultLabel}: ${p.size} (${p.percentage.toFixed(1)}%)`}
              />
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DDE3EA] text-[#475569] bg-white">
                <th className="py-2.5 px-4 font-semibold">{t.resultsStage.colCluster}</th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  {t.resultsStage.colMembers}
                </th>
                <th className="py-2.5 px-3 font-semibold text-right">{t.resultsStage.colShare}</th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  {t.resultsStage.colMeanScore}
                </th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  {t.resultsStage.colSilhouette}
                </th>
                <th className="py-2.5 px-4 font-semibold">{t.resultsStage.colSummary}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {result.profiles.map((p) => {
                const label = clusterNames[p.clusterId] || p.defaultLabel;
                const isEditing = editingClusterId === p.clusterId;
                return (
                  <tr key={p.clusterId} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-4 font-semibold text-[#0F172A] whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: getClusterColor(p.clusterId) }}
                        />
                        {isEditing ? (
                          <input
                            type="text"
                            autoFocus
                            value={draftName}
                            placeholder={t.resultsStage.renamePlaceholder}
                            onChange={(e) => setDraftName(e.target.value)}
                            onBlur={() => commitEdit(p.clusterId)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEdit(p.clusterId);
                              if (e.key === 'Escape') setEditingClusterId(null);
                            }}
                            className="px-2 py-0.5 text-xs rounded border border-[#1D4ED8] bg-white focus:outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingClusterId(p.clusterId);
                              setDraftName(label);
                            }}
                            className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] group"
                          >
                            <span>{label}</span>
                            <Pencil className="w-3 h-3 text-[#94A3B8] group-hover:text-[#1D4ED8]" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#0F172A]">
                      {formatInt(p.size)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-[#475569]">
                      {p.percentage.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#0F172A]">
                      {formatNumber(p.overallMeanScore, 2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-[#334155]">
                      {p.meanSilhouette.toFixed(3)}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {p.topStrengths.slice(0, 2).map((s) => (
                          <span
                            key={`hi-${s.feature}`}
                            className="inline-flex items-center px-2 py-0.5 rounded bg-[#ECFDF5] text-[#065F46] text-[11px] font-mono-num"
                          >
                            ↑ {s.feature.replace('_score', '')} (+{s.zDeviation.toFixed(2)}σ)
                          </span>
                        ))}
                        {p.topWeaknesses.slice(0, 2).map((w) => (
                          <span
                            key={`lo-${w.feature}`}
                            className="inline-flex items-center px-2 py-0.5 rounded bg-[#FFF7ED] text-[#9A3412] text-[11px] font-mono-num"
                          >
                            ↓ {w.feature.replace('_score', '')} ({w.zDeviation.toFixed(2)}σ)
                          </span>
                        ))}
                        {p.topStrengths.length === 0 && p.topWeaknesses.length === 0 && (
                          <span className="text-[#64748B] text-[11px]">
                            {t.resultsStage.profiles.noStrongDeviation}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Visual Interpretation Tabs (ClustVis + Orange + Dataiku) */}
      <section className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
        <div className="px-4 border-b border-[#DDE3EA] bg-[#F8FAFC] flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'scatter', label: t.resultsStage.subTabs.scatter },
              { id: 'heatmap', label: t.resultsStage.subTabs.heatmap },
              { id: 'profiles', label: t.resultsStage.subTabs.profiles },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                subTab === item.id
                  ? 'border-[#1D4ED8] text-[#1D4ED8] bg-white'
                  : 'border-transparent text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {subTab === 'scatter' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7">
                <ScatterPlotCanvas
                  t={t}
                  dataset={dataset}
                  result={result}
                  clusterNames={clusterNames}
                />
              </div>

              <div className="xl:col-span-5 space-y-5">
                {/* Centroid Matrix */}
                <div className="border border-[#DDE3EA] rounded-md overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-[#DDE3EA] bg-[#F8FAFC] flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      {t.resultsStage.scatter.centroidMatrixTitle}
                    </h3>
                    <div className="inline-flex rounded border border-[#CBD5E1] bg-white p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setCentroidScale('original')}
                        className={`px-2 py-0.5 rounded font-medium ${
                          centroidScale === 'original'
                            ? 'bg-[#162447] text-white'
                            : 'text-[#475569]'
                        }`}
                      >
                        {t.resultsStage.scatter.scaleOriginal}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCentroidScale('z')}
                        className={`px-2 py-0.5 rounded font-medium ${
                          centroidScale === 'z' ? 'bg-[#162447] text-white' : 'text-[#475569]'
                        }`}
                      >
                        {t.resultsStage.scatter.scaleZ}
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#DDE3EA] text-[#475569] bg-white">
                          <th className="py-2 px-3 font-semibold">Feature</th>
                          {result.profiles.map((p) => (
                            <th key={p.clusterId} className="py-2 px-2.5 font-semibold text-right">
                              <span
                                className="inline-block w-2 h-2 rounded-full mr-1"
                                style={{ backgroundColor: getClusterColor(p.clusterId) }}
                              />
                              C{p.clusterId + 1}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {result.features.map((feat, fIdx) => (
                          <tr key={feat} className="hover:bg-[#F8FAFC]">
                            <td className="py-1.5 px-3 font-medium text-[#0F172A]">{feat}</td>
                            {result.profiles.map((p) => {
                              const val =
                                centroidScale === 'original'
                                  ? result.centroidsOriginal[p.clusterId][fIdx]
                                  : result.centroidsScaled[p.clusterId][fIdx];
                              return (
                                <td
                                  key={p.clusterId}
                                  className="py-1.5 px-2.5 text-right font-mono-num text-[#334155]"
                                >
                                  {formatNumber(val, 2)}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* PCA Loadings */}
                <div className="border border-[#DDE3EA] rounded-md overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-[#DDE3EA] bg-[#F8FAFC]">
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      {t.resultsStage.scatter.loadingsTitle}
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#DDE3EA] text-[#475569] bg-white">
                          <th className="py-2 px-3 font-semibold">Feature</th>
                          {result.pca.explainedVarianceRatio.map((ratio, pcIdx) => (
                            <th key={pcIdx} className="py-2 px-3 font-semibold text-right font-mono-num">
                              PC{pcIdx + 1} ({(ratio * 100).toFixed(1)}%)
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {result.features.map((feat, fIdx) => (
                          <tr key={feat} className="hover:bg-[#F8FAFC]">
                            <td className="py-1.5 px-3 font-medium text-[#0F172A]">{feat}</td>
                            {result.pca.loadings[fIdx].map((loading, pcIdx) => (
                              <td
                                key={pcIdx}
                                className="py-1.5 px-3 text-right font-mono-num text-[#334155]"
                              >
                                {loading.toFixed(3)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {subTab === 'heatmap' && (
            <DataikuHeatmapView t={t} result={result} clusterNames={clusterNames} />
          )}

          {subTab === 'profiles' && (
            <ClusterProfilesView t={t} result={result} clusterNames={clusterNames} />
          )}
        </div>
      </section>
    </div>
  );
};
