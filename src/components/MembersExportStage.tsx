import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Download, FileJson, FileSpreadsheet, Search } from 'lucide-react';
import { formatFeatureLabel, formatInt, getClusterColor } from '../constants/palette';
import { isSensitiveColumnName, parseNumericValue } from '../core/csvParser';
import {
  buildCentroidsCsv,
  buildClusteredDatasetCsv,
  buildJsonReport,
  triggerDownload,
} from '../core/exporter';
import type { TranslationStrings } from '../i18n/translations';
import type { ClusteringResult, ParsedDataset, SweepResult } from '../types/clustering';

interface MembersExportStageProps {
  t: TranslationStrings;
  dataset: ParsedDataset;
  result: ClusteringResult;
  sweep: SweepResult | null;
  clusterNames: Record<number, string>;
  showSensitiveCols: boolean;
  onToggleSensitiveCols: (show: boolean) => void;
}

type SortField = 'row' | 'cluster' | 'avg' | 'distance' | 'silhouette';

export const MembersExportStage: React.FC<MembersExportStageProps> = ({
  t,
  dataset,
  result,
  sweep,
  clusterNames,
  showSensitiveCols,
  onToggleSensitiveCols,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [clusterFilter, setClusterFilter] = useState<number | 'all'>('all');
  const [showMetaCols, setShowMetaCols] = useState(true);
  const [showScoreCols, setShowScoreCols] = useState(true);
  const [showTechCols, setShowTechCols] = useState(false);
  const [sortField, setSortField] = useState<SortField>('row');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(0);
  const pageSize = 25;

  const hasSensitiveColumns = useMemo(
    () => dataset.headers.some(isSensitiveColumnName),
    [dataset.headers]
  );

  // Exclude sensitive columns by default unless user explicitly opted in
  const displayMetaColumns = useMemo(() => {
    const preferred = ['id', 'first_name', 'last_name', 'career_aspiration'];
    const basePool = dataset.headers.filter(
      (h) => showSensitiveCols || !isSensitiveColumnName(h)
    );
    const found = preferred.filter((col) => basePool.includes(col));
    if (found.length > 0) return found;
    return basePool.filter((h) => !result.features.includes(h)).slice(0, 3);
  }, [dataset.headers, result.features, showSensitiveCols]);

  const scoreFeaturesForAvg = useMemo(() => {
    const scoreCols = result.features.filter((feat) =>
      dataset.columns.find((c) => c.name === feat)?.isScoreColumn
    );
    return scoreCols.length > 0 ? scoreCols : result.features;
  }, [dataset.columns, result.features]);

  const hasPureScoreAvg = useMemo(
    () =>
      result.features.some((feat) => dataset.columns.find((c) => c.name === feat)?.isScoreColumn),
    [dataset.columns, result.features]
  );

  const enrichedRows = useMemo(() => {
    return result.rowIndices.map((origIdx, i) => {
      const row = dataset.rows[origIdx];
      let sum = 0;
      let cnt = 0;
      for (const feat of scoreFeaturesForAvg) {
        const val = parseNumericValue(row[feat]);
        if (val !== null) {
          sum += val;
          cnt++;
        }
      }
      return {
        origIdx,
        row,
        clusterId: result.assignments[i],
        avgScore: cnt > 0 ? sum / cnt : null,
        distance: result.distancesToCentroid[i],
        silhouette: result.sampleSilhouettes[i],
      };
    });
  }, [dataset.rows, result, scoreFeaturesForAvg]);

  const searchableHeaders = useMemo(
    () => dataset.headers.filter((h) => showSensitiveCols || !isSensitiveColumnName(h)),
    [dataset.headers, showSensitiveCols]
  );

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = enrichedRows.filter((item) => {
      if (clusterFilter !== 'all' && item.clusterId !== clusterFilter) return false;
      if (!q) return true;
      return searchableHeaders.some((h) => (item.row[h] ?? '').toLowerCase().includes(q));
    });

    return [...filtered].sort((a, b) => {
      let diff = 0;
      if (sortField === 'row') diff = a.origIdx - b.origIdx;
      else if (sortField === 'cluster') diff = a.clusterId - b.clusterId;
      else if (sortField === 'avg') diff = (a.avgScore ?? -Infinity) - (b.avgScore ?? -Infinity);
      else if (sortField === 'distance') diff = a.distance - b.distance;
      else if (sortField === 'silhouette')
        diff = (a.silhouette ?? -Infinity) - (b.silhouette ?? -Infinity);
      return sortAsc ? diff : -diff;
    });
  }, [enrichedRows, clusterFilter, searchQuery, searchableHeaders, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const visibleRows = filteredAndSorted.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortAsc((v) => !v);
    else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const baseName = dataset.fileName.replace(/\.[^.]+$/, '');

  const handleExportFullCsv = () => {
    const csv = buildClusteredDatasetCsv(dataset, result, clusterNames, showSensitiveCols);
    triggerDownload(csv, `${baseName}_clustered_k${result.config.k}.csv`, 'text/csv;charset=utf-8');
  };

  const handleExportCentroidsCsv = () => {
    const csv = buildCentroidsCsv(result, clusterNames);
    triggerDownload(csv, `${baseName}_centroids_k${result.config.k}.csv`, 'text/csv;charset=utf-8');
  };

  const handleExportJson = () => {
    const report = buildJsonReport(dataset, result, sweep, clusterNames);
    triggerDownload(
      JSON.stringify(report, null, 2),
      `${baseName}_report_k${result.config.k}.json`,
      'application/json;charset=utf-8'
    );
  };

  return (
    <div className="p-5 lg:p-7 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#111827]">
            {t.membersStage.pageTitle}
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            {t.membersStage.pageSubtitle}{' '}
            <span className="font-mono-num text-xs text-[#64748B]">
              ({formatInt(result.rowIndices.length)} {t.rowsShort} · K = {result.config.k})
            </span>
          </p>
          {result.silhouetteSampled && (
            <p className="mt-1 text-xs text-[#92400E]">{t.membersStage.sampledNotice}</p>
          )}
        </div>
      </header>

      {/* Cohesive Export Action Group + Sensitive Data Switch */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#334155] mr-1">
            {t.membersStage.exportGroupLabel}
          </span>
          <div className="inline-flex flex-wrap rounded-md border border-[#CBD5E1] overflow-hidden divide-x divide-[#CBD5E1]">
            <button
              type="button"
              onClick={handleExportFullCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.membersStage.exportCsvFull}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCentroidsCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[#334155] text-xs font-medium hover:bg-[#F8FAFC]"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#0D9488]" />
              <span>{t.membersStage.exportCentroids}</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[#334155] text-xs font-medium hover:bg-[#F8FAFC]"
            >
              <FileJson className="w-3.5 h-3.5 text-[#D97706]" />
              <span>{t.membersStage.exportJson}</span>
            </button>
          </div>
        </div>

        {hasSensitiveColumns && (
          <label className="inline-flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
            <input
              type="checkbox"
              checked={showSensitiveCols}
              onChange={(e) => onToggleSensitiveCols(e.target.checked)}
              className="rounded border-[#CBD5E1] accent-[#2563EB]"
            />
            <span>{t.membersStage.includeSensitiveExport}</span>
          </label>
        )}
      </section>

      {/* Search, Column Visibility & Sticky-Left Paginated Table */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                }}
                placeholder={t.membersStage.searchPlaceholder}
                className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-[#CBD5E1] bg-white w-56"
              />
            </div>

            <select
              value={clusterFilter === 'all' ? 'all' : String(clusterFilter)}
              onChange={(e) => {
                setClusterFilter(e.target.value === 'all' ? 'all' : Number(e.target.value));
                setPage(0);
              }}
              aria-label={t.membersStage.allClusters}
              className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#334155]"
            >
              <option value="all">{t.membersStage.allClusters}</option>
              {result.profiles.map((p) => (
                <option key={p.clusterId} value={p.clusterId}>
                  {clusterNames[p.clusterId] || p.defaultLabel} ({p.size})
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B] pl-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showMetaCols}
                  onChange={(e) => setShowMetaCols(e.target.checked)}
                  className="rounded border-[#CBD5E1] accent-[#2563EB]"
                />
                <span>{t.membersStage.showMetaCols}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showScoreCols}
                  onChange={(e) => setShowScoreCols(e.target.checked)}
                  className="rounded border-[#CBD5E1] accent-[#2563EB]"
                />
                <span>{t.membersStage.showScoreCols}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showTechCols}
                  onChange={(e) => setShowTechCols(e.target.checked)}
                  className="rounded border-[#CBD5E1] accent-[#2563EB]"
                />
                <span>{t.membersStage.showTechCols}</span>
              </label>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#64748B] font-mono-num">
            <span>
              {filteredAndSorted.length === 0 ? 0 : safePage * pageSize + 1}–
              {Math.min(filteredAndSorted.length, (safePage + 1) * pageSize)} /{' '}
              {formatInt(filteredAndSorted.length)}
            </span>
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-2 py-1 rounded border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              ‹
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="px-2 py-1 rounded border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              ›
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#475569] bg-white">
                <th className="py-2.5 px-3 font-medium sticky left-0 bg-white z-10 w-12">
                  <button
                    type="button"
                    onClick={() => toggleSort('row')}
                    className="inline-flex items-center gap-1 hover:text-[#111827]"
                  >
                    <span>#</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 font-medium sticky left-12 bg-white z-10 border-r border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => toggleSort('cluster')}
                    className="inline-flex items-center gap-1 hover:text-[#111827]"
                  >
                    <span>{t.membersStage.colCluster}</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                {showMetaCols &&
                  displayMetaColumns.map((col, idx) => (
                    <th
                      key={col}
                      className={`py-2.5 px-3 font-medium whitespace-nowrap ${
                        idx === displayMetaColumns.length - 1 ? 'border-r border-[#E2E8F0]' : ''
                      }`}
                    >
                      {formatFeatureLabel(col)}
                    </th>
                  ))}
                {showScoreCols &&
                  result.features.map((feat) => (
                    <th
                      key={feat}
                      className="py-2.5 px-2 font-medium text-right whitespace-nowrap"
                    >
                      {formatFeatureLabel(feat)}
                    </th>
                  ))}
                <th className="py-2.5 px-2.5 font-medium text-right whitespace-nowrap border-l border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => toggleSort('avg')}
                    className="inline-flex items-center gap-1 hover:text-[#111827]"
                  >
                    <span>
                      {hasPureScoreAvg ? t.membersStage.colAvg : t.membersStage.colFeatureMean}
                    </span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                {showTechCols && (
                  <>
                    <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('distance')}
                        className="inline-flex items-center gap-1 hover:text-[#111827]"
                      >
                        <span>{t.membersStage.colDist}</span>
                        <ArrowDownUp className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('silhouette')}
                        className="inline-flex items-center gap-1 hover:text-[#111827]"
                      >
                        <span>{t.membersStage.colSil}</span>
                        <ArrowDownUp className="w-3 h-3" />
                      </button>
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {visibleRows.map((item) => {
                const label = clusterNames[item.clusterId] || `Cluster ${item.clusterId + 1}`;
                const color = getClusterColor(item.clusterId);
                return (
                  <tr key={item.origIdx} className="hover:bg-[#F8FAFC] group">
                    <td className="py-2 px-3 font-mono-num text-[#94A3B8] sticky left-0 bg-white group-hover:bg-[#F8FAFC] z-10">
                      {item.origIdx + 1}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap sticky left-12 bg-white group-hover:bg-[#F8FAFC] z-10 border-r border-[#F1F5F9]">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#111827]">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span>{label}</span>
                      </span>
                    </td>
                    {showMetaCols &&
                      displayMetaColumns.map((col, idx) => (
                        <td
                          key={col}
                          className={`py-2 px-3 whitespace-nowrap text-[#475569] ${
                            idx === displayMetaColumns.length - 1 ? 'border-r border-[#F1F5F9]' : ''
                          }`}
                        >
                          {item.row[col] || '—'}
                        </td>
                      ))}
                    {showScoreCols &&
                      result.features.map((feat) => (
                        <td
                          key={feat}
                          className="py-2 px-2 text-right font-mono-num text-[#111827]"
                        >
                          {item.row[feat]}
                        </td>
                      ))}
                    <td className="py-2 px-2.5 text-right font-mono-num font-semibold text-[#111827] border-l border-[#F1F5F9]">
                      {item.avgScore !== null ? item.avgScore.toFixed(1) : '—'}
                    </td>
                    {showTechCols && (
                      <>
                        <td className="py-2 px-3 text-right font-mono-num text-[#64748B]">
                          {item.distance.toFixed(2)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-num text-[#64748B]">
                          {item.silhouette !== null
                            ? item.silhouette.toFixed(3)
                            : t.membersStage.notSampledLabel}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
