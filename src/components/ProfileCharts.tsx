import React, { useState } from 'react';
import { formatNumber, getClusterColor, getHeatmapCellStyle } from '../constants/palette';
import type { TranslationStrings } from '../i18n/translations';
import type { ClusteringResult } from '../types/clustering';

interface HeatmapViewProps {
  t: TranslationStrings;
  result: ClusteringResult;
  clusterNames: Record<number, string>;
}

export const DataikuHeatmapView: React.FC<HeatmapViewProps> = ({
  t,
  result,
  clusterNames,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">{t.resultsStage.heatmap.title}</h3>
          <p className="text-xs text-[#64748B] mt-0.5 max-w-3xl">
            {t.resultsStage.heatmap.subtitle}
          </p>
        </div>
        {/* Legend gradient bar */}
        <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#475569]">
          <span>-2.0σ</span>
          <div
            className="w-28 h-3 rounded border border-[#CBD5E1]"
            style={{
              background: 'linear-gradient(90deg, #1D4ED8 0%, #F8FAFC 50%, #C2410C 100%)',
            }}
          />
          <span>+2.0σ</span>
        </div>
      </div>

      <div className="overflow-x-auto border border-[#DDE3EA] rounded-md">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#DDE3EA] bg-[#F8FAFC] text-[#334155]">
              <th className="py-2.5 px-4 font-semibold">{t.resultsStage.heatmap.featureCol}</th>
              <th className="py-2.5 px-3 font-semibold text-right border-r border-[#DDE3EA]">
                {t.resultsStage.heatmap.globalMeanCol}
              </th>
              {result.profiles.map((p) => (
                <th key={p.clusterId} className="py-2.5 px-3 font-semibold text-center min-w-[120px]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ backgroundColor: getClusterColor(p.clusterId) }}
                    />
                    <span className="truncate max-w-[120px]">
                      {clusterNames[p.clusterId] || p.defaultLabel}
                    </span>
                  </span>
                  <div className="text-[10px] font-mono-num font-normal text-[#64748B]">
                    n={p.size} ({p.percentage.toFixed(1)}%)
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {result.features.map((feat, fIdx) => {
              const globalMean = result.means[fIdx];
              return (
                <tr key={feat}>
                  <td className="py-2.5 px-4 font-medium text-[#0F172A] bg-white whitespace-nowrap">
                    {feat}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num text-[#475569] bg-white border-r border-[#DDE3EA]">
                    {formatNumber(globalMean, 2)}
                  </td>
                  {result.profiles.map((profile) => {
                    const stat = profile.featureStats[fIdx];
                    const cellStyle = getHeatmapCellStyle(stat.zDeviation);
                    const deltaSign = stat.deltaFromGlobal >= 0 ? '+' : '';
                    const zSign = stat.zDeviation >= 0 ? '+' : '';
                    return (
                      <td
                        key={profile.clusterId}
                        style={{
                          backgroundColor: cellStyle.backgroundColor,
                          color: cellStyle.color,
                        }}
                        className="py-2 px-3 text-center border-l border-white/40 transition-colors"
                        title={`${feat} · ${clusterNames[profile.clusterId] || profile.defaultLabel}: Mean ${stat.clusterMean.toFixed(2)} (Global ${stat.globalMean.toFixed(2)}, Z ${zSign}${stat.zDeviation.toFixed(2)}σ)`}
                      >
                        <div className="font-mono-num font-semibold text-xs">
                          {formatNumber(stat.clusterMean, 2)}
                        </div>
                        <div className="font-mono-num text-[10px] opacity-90">
                          {deltaSign}
                          {formatNumber(stat.deltaFromGlobal, 1)} ({zSign}
                          {stat.zDeviation.toFixed(2)}σ)
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface ClusterProfilesViewProps {
  t: TranslationStrings;
  result: ClusteringResult;
  clusterNames: Record<number, string>;
}

export const ClusterProfilesView: React.FC<ClusterProfilesViewProps> = ({
  t,
  result,
  clusterNames,
}) => {
  const [chartMode, setChartMode] = useState<'bar' | 'radar'>('bar');
  const [selectedClusterId, setSelectedClusterId] = useState<number>(0);

  const safeClusterId =
    selectedClusterId < result.profiles.length ? selectedClusterId : 0;
  const activeProfile = result.profiles[safeClusterId];

  // Bounds for radar / grouped bar normalization
  const globalMin = Math.min(...result.profiles.flatMap((p) => p.featureStats.map((s) => s.clusterMean)));
  const globalMax = Math.max(...result.profiles.flatMap((p) => p.featureStats.map((s) => s.clusterMean)));
  const valMin = Math.min(0, Math.floor(globalMin * 0.9));
  const valMax = Math.ceil(globalMax * 1.05) || 100;
  const valSpan = valMax - valMin || 1;

  const dims = result.features.length;
  const radarSize = 360;
  const radarCx = radarSize / 2;
  const radarCy = radarSize / 2;
  const radarR = 122;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Left: Multi-Cluster Comparison Chart (Grouped Bar vs Global OR Radar) */}
      <div className="xl:col-span-7 border border-[#DDE3EA] rounded-md p-4 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            {t.resultsStage.profiles.comparisonTitle}
          </h3>
          <div className="inline-flex rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setChartMode('bar')}
              className={`px-2.5 py-1 rounded font-medium ${
                chartMode === 'bar' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              {t.resultsStage.profiles.modeBar}
            </button>
            <button
              type="button"
              onClick={() => setChartMode('radar')}
              className={`px-2.5 py-1 rounded font-medium ${
                chartMode === 'radar' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              {t.resultsStage.profiles.modeRadar}
            </button>
          </div>
        </div>

        {chartMode === 'bar' ? (
          <div className="mt-4 space-y-3.5">
            {result.features.map((feat, fIdx) => {
              const gMean = result.means[fIdx];
              const gPct = ((gMean - valMin) / valSpan) * 100;
              return (
                <div key={feat} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0F172A]">{feat}</span>
                    <span className="font-mono-num text-[11px] text-[#64748B]">
                      {t.resultsStage.profiles.globalBaseline}: {formatNumber(gMean, 1)}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {result.profiles.map((p) => {
                      const cMean = p.featureStats[fIdx].clusterMean;
                      const pct = Math.max(2, Math.min(100, ((cMean - valMin) / valSpan) * 100));
                      return (
                        <div key={p.clusterId} className="flex items-center gap-2 text-[11px]">
                          <span className="w-20 truncate text-[#475569] font-medium">
                            {clusterNames[p.clusterId] || `C${p.clusterId + 1}`}
                          </span>
                          <div className="relative flex-1 h-3.5 bg-[#F1F5F9] rounded-xs overflow-hidden">
                            <div
                              className="h-full rounded-xs transition-all"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: getClusterColor(p.clusterId),
                              }}
                            />
                            <div
                              className="absolute top-0 bottom-0 w-0.5 bg-[#0F172A]/70"
                              style={{ left: `${Math.max(0, Math.min(100, gPct))}%` }}
                              title={`Global mean: ${formatNumber(gMean, 2)}`}
                            />
                          </div>
                          <span className="w-11 text-right font-mono-num text-[#0F172A]">
                            {formatNumber(cMean, 1)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-3 flex flex-col items-center">
            {dims < 3 ? (
              <p className="text-xs text-[#64748B] py-12">
                Radar chart requires at least 3 selected attributes.
              </p>
            ) : (
              <svg viewBox={`0 0 ${radarSize} ${radarSize}`} className="w-full max-w-[380px] h-auto">
                {/* Concentric rings */}
                {[0.25, 0.5, 0.75, 1].map((ring) => {
                  const pts = Array.from({ length: dims }, (_, idx) => {
                    const angle = (Math.PI * 2 * idx) / dims - Math.PI / 2;
                    const r = radarR * ring;
                    return `${radarCx + Math.cos(angle) * r},${radarCy + Math.sin(angle) * r}`;
                  }).join(' ');
                  return (
                    <polygon
                      key={ring}
                      points={pts}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Axes & Labels */}
                {result.features.map((feat, idx) => {
                  const angle = (Math.PI * 2 * idx) / dims - Math.PI / 2;
                  const ex = radarCx + Math.cos(angle) * radarR;
                  const ey = radarCy + Math.sin(angle) * radarR;
                  const lx = radarCx + Math.cos(angle) * (radarR + 22);
                  const ly = radarCy + Math.sin(angle) * (radarR + 22);
                  return (
                    <g key={feat}>
                      <line x1={radarCx} y1={radarCy} x2={ex} y2={ey} stroke="#CBD5E1" strokeWidth="1" />
                      <text
                        x={lx}
                        y={ly + 3}
                        textAnchor={
                          Math.cos(angle) > 0.25
                            ? 'start'
                            : Math.cos(angle) < -0.25
                              ? 'end'
                              : 'middle'
                        }
                        className="fill-[#334155] text-[10px] font-medium"
                      >
                        {feat.replace('_score', '')}
                      </text>
                    </g>
                  );
                })}

                {/* Global Mean dashed polygon */}
                <polygon
                  points={result.means
                    .map((m, idx) => {
                      const angle = (Math.PI * 2 * idx) / dims - Math.PI / 2;
                      const norm = Math.max(0.05, Math.min(1, (m - valMin) / valSpan));
                      const r = radarR * norm;
                      return `${radarCx + Math.cos(angle) * r},${radarCy + Math.sin(angle) * r}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="#0F172A"
                  strokeDasharray="3 3"
                  strokeWidth="1.25"
                />

                {/* Cluster Polygons */}
                {result.profiles.map((p) => {
                  const color = getClusterColor(p.clusterId);
                  const polyPts = p.featureStats
                    .map((stat, idx) => {
                      const angle = (Math.PI * 2 * idx) / dims - Math.PI / 2;
                      const norm = Math.max(0.05, Math.min(1, (stat.clusterMean - valMin) / valSpan));
                      const r = radarR * norm;
                      return `${radarCx + Math.cos(angle) * r},${radarCy + Math.sin(angle) * r}`;
                    })
                    .join(' ');
                  return (
                    <polygon
                      key={p.clusterId}
                      points={polyPts}
                      fill={color}
                      fillOpacity={p.clusterId === safeClusterId ? 0.22 : 0.06}
                      stroke={color}
                      strokeWidth={p.clusterId === safeClusterId ? 2.5 : 1.4}
                    />
                  );
                })}
              </svg>
            )}
          </div>
        )}
      </div>

      {/* Right: Deep Single-Cluster Profile Inspector + Categorical Breakdown */}
      <div className="xl:col-span-5 border border-[#DDE3EA] rounded-md p-4 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            {t.resultsStage.profiles.inspectorTitle}
          </h3>
          <select
            value={safeClusterId}
            onChange={(e) => setSelectedClusterId(Number(e.target.value))}
            className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A]"
          >
            {result.profiles.map((p) => (
              <option key={p.clusterId} value={p.clusterId}>
                {clusterNames[p.clusterId] || p.defaultLabel} (n={p.size})
              </option>
            ))}
          </select>
        </div>

        {/* Strengths & Weaknesses */}
        <div className="space-y-3">
          <div>
            <div className="text-xs font-semibold text-[#065F46] mb-1.5">
              {t.resultsStage.profiles.strengths}
            </div>
            {activeProfile.topStrengths.length > 0 ? (
              <div className="space-y-1.5">
                {activeProfile.topStrengths.map((st) => (
                  <div
                    key={st.feature}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#ECFDF5] border border-[#A7F3D0] text-xs"
                  >
                    <span className="font-medium text-[#064E3B]">{st.feature}</span>
                    <span className="font-mono-num text-[#047857] font-semibold">
                      {formatNumber(st.clusterMean, 1)} (+{formatNumber(st.deltaFromGlobal, 1)} · +
                      {st.zDeviation.toFixed(2)}σ)
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">{t.resultsStage.profiles.noStrongDeviation}</p>
            )}
          </div>

          <div>
            <div className="text-xs font-semibold text-[#9A3412] mb-1.5">
              {t.resultsStage.profiles.weaknesses}
            </div>
            {activeProfile.topWeaknesses.length > 0 ? (
              <div className="space-y-1.5">
                {activeProfile.topWeaknesses.map((wk) => (
                  <div
                    key={wk.feature}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#FFF7ED] border border-[#FED7AA] text-xs"
                  >
                    <span className="font-medium text-[#7C2D12]">{wk.feature}</span>
                    <span className="font-mono-num text-[#C2410C] font-semibold">
                      {formatNumber(wk.clusterMean, 1)} ({formatNumber(wk.deltaFromGlobal, 1)} ·{' '}
                      {wk.zDeviation.toFixed(2)}σ)
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">{t.resultsStage.profiles.noStrongDeviation}</p>
            )}
          </div>
        </div>

        {/* Categorical Metadata Breakdown (Dataiku style) */}
        {activeProfile.categoricalBreakdowns.length > 0 && (
          <div className="pt-3 border-t border-[#E2E8F0] space-y-3">
            <div className="text-xs font-semibold text-[#0F172A]">
              {t.resultsStage.profiles.categoricalTitle}
            </div>
            {activeProfile.categoricalBreakdowns.map((cat) => (
              <div key={cat.column} className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  {cat.column}
                </div>
                <div className="space-y-1">
                  {cat.distribution.map((item) => (
                    <div key={item.value} className="flex items-center gap-2 text-xs">
                      <span className="w-28 truncate text-[#334155]" title={item.value}>
                        {item.value}
                      </span>
                      <div className="flex-1 h-2.5 bg-[#F1F5F9] rounded-xs overflow-hidden">
                        <div
                          className="h-full rounded-xs"
                          style={{
                            width: `${Math.min(100, item.percent)}%`,
                            backgroundColor: getClusterColor(activeProfile.clusterId),
                          }}
                        />
                      </div>
                      <span className="w-24 text-right font-mono-num text-[11px] text-[#475569]">
                        {item.percent.toFixed(1)}% ({t.resultsStage.profiles.globalBaseline}{' '}
                        {item.globalPercent.toFixed(0)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
