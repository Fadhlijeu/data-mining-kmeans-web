import React, { useState } from 'react';
import {
  formatFeatureLabel,
  formatNumber,
  getClusterColor,
  getHeatmapCellStyle,
} from '../constants/palette';
import type { TranslationStrings } from '../i18n/translations';
import type { ClusteringResult } from '../types/clustering';

interface ClusterIdentityCardProps {
  t: TranslationStrings;
  result: ClusteringResult;
  clusterNames: Record<number, string>;
  activeClusterId: number;
  onSelectClusterId: (id: number) => void;
}

/**
 * Inspired directly by Dataiku's "Cluster Identity Card" (Image 4):
 * Explains what makes each cluster distinct in approachable plain language (% difference vs overall mean).
 */
export const ClusterIdentityCard: React.FC<ClusterIdentityCardProps> = ({
  t,
  result,
  clusterNames,
  activeClusterId,
  onSelectClusterId,
}) => {
  const safeId = activeClusterId < result.profiles.length ? activeClusterId : 0;
  const profile = result.profiles[safeId];

  const sortedByAbsPct = [...profile.featureStats]
    .map((stat) => {
      const pctDiff =
        Math.abs(stat.globalMean) > 1e-6
          ? ((stat.clusterMean - stat.globalMean) / Math.abs(stat.globalMean)) * 100
          : 0;
      return { ...stat, pctDiff };
    })
    .filter((s) => Math.abs(s.pctDiff) >= 1.5)
    .sort((a, b) => Math.abs(b.pctDiff) - Math.abs(a.pctDiff));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">{t.resultsStage.identity.title}</h3>
          <p className="text-xs text-[#64748B] mt-0.5">{t.resultsStage.identity.subtitle}</p>
        </div>

        <select
          value={safeId}
          onChange={(e) => onSelectClusterId(Number(e.target.value))}
          className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111827]"
        >
          {result.profiles.map((p) => (
            <option key={p.clusterId} value={p.clusterId}>
              {clusterNames[p.clusterId] || p.defaultLabel} ({p.size})
            </option>
          ))}
        </select>
      </div>

      {/* Cluster quick metric summary line */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
        <span className="inline-flex items-center gap-2 font-semibold text-[#111827] whitespace-nowrap shrink-0">
          <span
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: getClusterColor(profile.clusterId) }}
          />
          {clusterNames[profile.clusterId] || profile.defaultLabel}
        </span>
        <span className="font-mono-num text-[#475569]">
          {t.resultsStage.identity.clusterAvgLabel}:{' '}
          <strong className="text-[#111827]">{formatNumber(profile.overallMeanScore, 1)}</strong> ·{' '}
          {t.resultsStage.identity.globalAvgLabel}:{' '}
          <strong className="text-[#111827]">{formatNumber(profile.globalMeanScore, 1)}</strong>
        </span>
      </div>

      {/* Dataiku Plain-Language Difference Bullets */}
      <div className="space-y-2">
        {sortedByAbsPct.length === 0 ? (
          <p className="text-xs text-[#64748B] py-2">{t.resultsStage.identity.nearAvg}</p>
        ) : (
          <ul className="space-y-2">
            {sortedByAbsPct.slice(0, 6).map((item) => {
              const isHigher = item.pctDiff >= 0;
              return (
                <li key={item.feature} className="flex items-start gap-2.5 text-xs leading-relaxed">
                  <span
                    className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                      isHigher ? 'bg-[#EA580C]' : 'bg-[#2563EB]'
                    }`}
                  />
                  <span className="text-[#334155]">
                    <strong className="text-[#111827]">{formatFeatureLabel(item.feature)}</strong>{' '}
                    <strong className={isHigher ? 'text-[#C2410C]' : 'text-[#1D4ED8]'}>
                      {Math.abs(item.pctDiff).toFixed(1)}%{' '}
                      {isHigher
                        ? t.resultsStage.identity.higherThanAvg
                        : t.resultsStage.identity.lowerThanAvg}
                    </strong>{' '}
                    <span className="font-mono-num text-[#64748B]">
                      ({formatNumber(item.clusterMean, 1)} vs {formatNumber(item.globalMean, 1)})
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Clean Categorical Snapshot */}
      {profile.categoricalBreakdowns.length > 0 && (
        <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
          <div className="text-xs font-semibold text-[#334155]">
            {t.resultsStage.identity.backgroundTitle}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {profile.categoricalBreakdowns.slice(0, 2).map((cat) => (
              <div key={cat.column} className="bg-[#F8FAFC] rounded-md p-2.5 border border-[#E2E8F0]">
                <div className="text-[11px] font-medium text-[#64748B] mb-1.5">
                  {formatFeatureLabel(cat.column)}
                </div>
                <div className="space-y-1">
                  {cat.distribution.slice(0, 3).map((d) => (
                    <div key={d.value} className="flex items-center justify-between text-xs gap-2">
                      <span className="truncate text-[#334155]">{d.value}</span>
                      <span className="font-mono-num text-[#111827] font-medium shrink-0">
                        {d.percent.toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const DataikuHeatmapView: React.FC<{
  t: TranslationStrings;
  result: ClusteringResult;
  clusterNames: Record<number, string>;
}> = ({ t, result, clusterNames }) => {
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-[#111827]">{t.resultsStage.heatmap.title}</h3>
        <p className="text-xs text-[#64748B] mt-0.5">{t.resultsStage.heatmap.subtitle}</p>
      </div>

      <div className="overflow-x-auto border border-[#E2E8F0] rounded-md">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
              <th className="py-2 px-3 font-medium">{t.resultsStage.heatmap.featureCol}</th>
              <th className="py-2 px-2.5 font-medium text-right border-r border-[#E2E8F0]">
                {t.resultsStage.heatmap.globalMeanCol}
              </th>
              {result.profiles.map((p) => (
                <th key={p.clusterId} className="py-2 px-2.5 font-medium text-center">
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: getClusterColor(p.clusterId) }}
                    />
                    <span className="truncate max-w-[88px]">
                      {clusterNames[p.clusterId] || `C${p.clusterId + 1}`}
                    </span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {result.features.map((feat, fIdx) => (
              <tr key={feat}>
                <td className="py-2 px-3 font-medium text-[#111827] bg-white whitespace-nowrap">
                  {formatFeatureLabel(feat)}
                </td>
                <td className="py-2 px-2.5 text-right font-mono-num text-[#64748B] bg-white border-r border-[#E2E8F0]">
                  {formatNumber(result.means[fIdx], 1)}
                </td>
                {result.profiles.map((p) => {
                  const stat = p.featureStats[fIdx];
                  const style = getHeatmapCellStyle(stat.zDeviation);
                  const pctDiff =
                    Math.abs(stat.globalMean) > 1e-6
                      ? ((stat.clusterMean - stat.globalMean) / Math.abs(stat.globalMean)) * 100
                      : 0;
                  return (
                    <td
                      key={p.clusterId}
                      style={style}
                      className="py-1.5 px-2.5 text-center font-mono-num"
                      title={`${formatFeatureLabel(feat)}: ${formatNumber(stat.clusterMean, 2)} (${pctDiff >= 0 ? '+' : ''}${pctDiff.toFixed(1)}%)`}
                    >
                      <div className="font-semibold">{formatNumber(stat.clusterMean, 1)}</div>
                      <div className="text-[10px] opacity-85">
                        {pctDiff >= 0 ? '+' : ''}
                        {pctDiff.toFixed(0)}%
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ClusterProfilesView: React.FC<{
  t: TranslationStrings;
  result: ClusteringResult;
  clusterNames: Record<number, string>;
}> = ({ t, result, clusterNames }) => {
  const [mode, setMode] = useState<'bar' | 'radar' | 'centroid'>('bar');
  const [centroidScale, setCentroidScale] = useState<'original' | 'z'>('original');

  const globalMin = Math.min(
    ...result.profiles.flatMap((p) => p.featureStats.map((s) => s.clusterMean))
  );
  const globalMax = Math.max(
    ...result.profiles.flatMap((p) => p.featureStats.map((s) => s.clusterMean))
  );
  const valMin = Math.min(0, Math.floor(globalMin * 0.9));
  const valMax = Math.ceil(globalMax * 1.05) || 100;
  const valSpan = valMax - valMin || 1;

  const dims = result.features.length;
  const radarSize = 320;
  const cx = radarSize / 2;
  const cy = radarSize / 2;
  const radius = 105;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('bar')}
            className={`px-2.5 py-1 rounded font-medium ${
              mode === 'bar'
                ? 'bg-white text-[#111827] border border-[#E2E8F0]'
                : 'text-[#64748B] border border-transparent'
            }`}
          >
            {t.resultsStage.profiles.modeBar}
          </button>
          <button
            type="button"
            onClick={() => setMode('radar')}
            className={`px-2.5 py-1 rounded font-medium ${
              mode === 'radar'
                ? 'bg-white text-[#111827] border border-[#E2E8F0]'
                : 'text-[#64748B] border border-transparent'
            }`}
          >
            {t.resultsStage.profiles.modeRadar}
          </button>
          <button
            type="button"
            onClick={() => setMode('centroid')}
            className={`px-2.5 py-1 rounded font-medium ${
              mode === 'centroid'
                ? 'bg-white text-[#111827] border border-[#E2E8F0]'
                : 'text-[#64748B] border border-transparent'
            }`}
          >
            {t.resultsStage.profiles.modeCentroid}
          </button>
        </div>

        {mode === 'centroid' && (
          <div className="inline-flex rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setCentroidScale('original')}
              className={`px-2 py-0.5 rounded font-medium ${
                centroidScale === 'original'
                  ? 'bg-white text-[#111827] border border-[#E2E8F0]'
                  : 'text-[#64748B] border border-transparent'
              }`}
            >
              {t.resultsStage.profiles.scaleOriginal}
            </button>
            <button
              type="button"
              onClick={() => setCentroidScale('z')}
              className={`px-2 py-0.5 rounded font-medium ${
                centroidScale === 'z'
                  ? 'bg-white text-[#111827] border border-[#E2E8F0]'
                  : 'text-[#64748B] border border-transparent'
              }`}
            >
              {t.resultsStage.profiles.scaleZ}
            </button>
          </div>
        )}
      </div>

      {mode === 'bar' && (
        <div className="space-y-3">
          {result.features.map((feat, fIdx) => {
            const gMean = result.means[fIdx];
            const gPct = ((gMean - valMin) / valSpan) * 100;
            return (
              <div key={feat} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111827]">{formatFeatureLabel(feat)}</span>
                  <span className="font-mono-num text-[11px] text-[#64748B]">
                    {t.resultsStage.profiles.globalBaseline}: {formatNumber(gMean, 1)}
                  </span>
                </div>
                <div className="space-y-1">
                  {result.profiles.map((p) => {
                    const cMean = p.featureStats[fIdx].clusterMean;
                    const pct = Math.max(2, Math.min(100, ((cMean - valMin) / valSpan) * 100));
                    const fullLabel = clusterNames[p.clusterId] || `Cluster ${p.clusterId + 1}`;
                    return (
                      <div key={p.clusterId} className="flex items-center gap-2 text-[11px]">
                        <span
                          className="w-28 truncate text-[#475569] font-medium shrink-0"
                          title={fullLabel}
                        >
                          {fullLabel}
                        </span>
                        <div className="relative flex-1 h-2.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: getClusterColor(p.clusterId),
                            }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-[#111827]/70"
                            style={{ left: `${Math.max(0, Math.min(100, gPct))}%` }}
                          />
                        </div>
                        <span className="w-9 text-right font-mono-num text-[#111827]">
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
      )}

      {mode === 'radar' && (
        <div className="flex justify-center">
          {dims < 3 ? (
            <p className="text-xs text-[#6B7280] py-10">
              Radar membutuhkan minimal 3 atribut.
            </p>
          ) : (
            <svg viewBox={`0 0 ${radarSize} ${radarSize}`} className="w-full max-w-[320px] h-auto">
              {[0.33, 0.66, 1].map((ring) => {
                const pts = Array.from({ length: dims }, (_, idx) => {
                  const angle = (Math.PI * 2 * idx) / dims - Math.PI / 2;
                  const r = radius * ring;
                  return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
                }).join(' ');
                return (
                  <polygon key={ring} points={pts} fill="none" stroke="#E5E7EB" strokeWidth="1" />
                );
              })}

              {result.features.map((feat, idx) => {
                const angle = (Math.PI * 2 * idx) / dims - Math.PI / 2;
                const ex = cx + Math.cos(angle) * radius;
                const ey = cy + Math.sin(angle) * radius;
                const lx = cx + Math.cos(angle) * (radius + 20);
                const ly = cy + Math.sin(angle) * (radius + 20);
                return (
                  <g key={feat}>
                    <line x1={cx} y1={cy} x2={ex} y2={ey} stroke="#E5E7EB" strokeWidth="1" />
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
                      className="fill-[#4B5563] text-[10px] font-medium"
                    >
                      {formatFeatureLabel(feat)}
                    </text>
                  </g>
                );
              })}

              {result.profiles.map((p) => {
                const color = getClusterColor(p.clusterId);
                const polyPts = p.featureStats
                  .map((stat, idx) => {
                    const angle = (Math.PI * 2 * idx) / dims - Math.PI / 2;
                    const norm = Math.max(0.05, Math.min(1, (stat.clusterMean - valMin) / valSpan));
                    const r = radius * norm;
                    return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={p.clusterId}
                    points={polyPts}
                    fill={color}
                    fillOpacity={0.1}
                    stroke={color}
                    strokeWidth={2}
                  />
                );
              })}
            </svg>
          )}
        </div>
      )}

      {mode === 'centroid' && (
        <div className="overflow-x-auto border border-[#E2E8F0] rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
                <th className="py-2 px-3 font-medium">{t.resultsStage.heatmap.featureCol}</th>
                {result.profiles.map((p) => (
                  <th key={p.clusterId} className="py-2 px-2.5 font-medium text-right">
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-1"
                      style={{ backgroundColor: getClusterColor(p.clusterId) }}
                    />
                    C{p.clusterId + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] bg-white font-mono-num">
              {result.features.map((feat, fIdx) => (
                <tr key={feat} className="hover:bg-[#F8FAFC]">
                  <td className="py-2 px-3 font-sans font-medium text-[#111827]">
                    {formatFeatureLabel(feat)}
                  </td>
                  {result.profiles.map((p) => {
                    const val =
                      centroidScale === 'original'
                        ? result.centroidsOriginal[p.clusterId][fIdx]
                        : result.centroidsScaled[p.clusterId][fIdx];
                    return (
                      <td key={p.clusterId} className="py-2 px-2.5 text-right text-[#334155]">
                        {formatNumber(val, centroidScale === 'original' ? 1 : 2)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
