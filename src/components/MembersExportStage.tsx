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
          <h2 className="text-xl font-bold tracking-tight text-[#1F242D]">
            {t.membersStage.pageTitle}
          </h2>
          <p className="mt-1 text-sm text-[#534D42]">
            {t.membersStage.pageSubtitle}{' '}
            <span className="font-mono-num text-xs text-[#6E6759]">
              ({formatInt(result.rowIndices.length)} {t.rowsShort} · K = {result.config.k})
            </span>
          </p>
          {result.silhouetteSampled && (
            <p className="mt-1 text-xs font-medium text-[#92400E]">{t.membersStage.sampledNotice}</p>
          )}
        </div>
      </header>

      {/* Cohesive Tactile Export Action Deck + Sensitive Data Switch */}
      <section className="skeuo-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#534D42] mr-1">
            {t.membersStage.exportGroupLabel}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportFullCsv}
              className="skeuo-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.membersStage.exportCsvFull}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCentroidsCsv}
              className="skeuo-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#1F242D]"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#0D7A67]" />
              <span>{t.membersStage.exportCentroids}</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="skeuo-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#1F242D]"
            >
              <FileJson className="w-3.5 h-3.5 text-[#B45309]" />
              <span>{t.membersStage.exportJson}</span>
            </button>
          </div>
        </div>

        {hasSensitiveColumns && (
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#534D42] cursor-pointer">
            <input
              type="checkbox"
              checked={showSensitiveCols}
              onChange={(e) => onToggleSensitiveCols(e.target.checked)}
              className="rounded border-[#B7AD99] accent-[#1B449E]"
            />
            <span>{t.membersStage.includeSensitiveExport}</span>
          </label>
        )}
      </section>

      {/* Search, Column Visibility & Sticky-Left Ledger Table */}
      <section className="skeuo-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#D5CCBA] bg-gradient-to-b from-[#FAF8F2] to-[#EFE9DC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6E6759] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                }}
                placeholder={t.membersStage.searchPlaceholder}
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg skeuo-input w-56"
              />
            </div>

            <select
              value={clusterFilter === 'all' ? 'all' : String(clusterFilter)}
              onChange={(e) => {
                setClusterFilter(e.target.value === 'all' ? 'all' : Number(e.target.value));
                setPage(0);
              }}
              aria-label={t.membersStage.allClusters}
              className="rounded-lg skeuo-input px-2.5 py-1.5 text-xs font-medium text-[#1F242D]"
            >
              <option value="all">{t.membersStage.allClusters}</option>
              {result.profiles.map((p) => (
                <option key={p.clusterId} value={p.clusterId}>
                  {clusterNames[p.clusterId] || p.defaultLabel} ({p.size})
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#534D42] pl-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showMetaCols}
                  onChange={(e) => setShowMetaCols(e.target.checked)}
                  className="rounded border-[#B7AD99] accent-[#1B449E]"
                />
                <span>{t.membersStage.showMetaCols}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showScoreCols}
                  onChange={(e) => setShowScoreCols(e.target.checked)}
                  className="rounded border-[#B7AD99] accent-[#1B449E]"
                />
                <span>{t.membersStage.showScoreCols}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showTechCols}
                  onChange={(e) => setShowTechCols(e.target.checked)}
                  className="rounded border-[#B7AD99] accent-[#1B449E]"
                />
                <span>{t.membersStage.showTechCols}</span>
              </label>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#534D42] font-mono-num">
            <span>
              {filteredAndSorted.length === 0 ? 0 : safePage * pageSize + 1}–
              {Math.min(filteredAndSorted.length, (safePage + 1) * pageSize)} /{' '}
              {formatInt(filteredAndSorted.length)}
            </span>
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="skeuo-btn px-2.5 py-1 rounded-lg disabled:opacity-40 font-bold"
            >
              ‹
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="skeuo-btn px-2.5 py-1 rounded-lg disabled:opacity-40 font-bold"
            >
              ›
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DCD4C3] text-[#534D42] bg-[#F8F5EC]">
                <th className="py-2.5 px-3 font-semibold sticky left-0 bg-[#F8F5EC] z-10 w-12">
                  <button
                    type="button"
                    onClick={() => toggleSort('row')}
                    className="inline-flex items-center gap-1 hover:text-[#1F242D]"
                  >
                    <span>#</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 font-semibold sticky left-12 bg-[#F8F5EC] z-10 border-r border-[#DCD4C3]">
                  <button
                    type="button"
                    onClick={() => toggleSort('cluster')}
                    className="inline-flex items-center gap-1 hover:text-[#1F242D]"
                  >
                    <span>{t.membersStage.colCluster}</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                {showMetaCols &&
                  displayMetaColumns.map((col, idx) => (
                    <th
                      key={col}
                      className={`py-2.5 px-3 font-semibold whitespace-nowrap ${
                        idx === displayMetaColumns.length - 1 ? 'border-r border-[#DCD4C3]' : ''
                      }`}
                    >
                      {formatFeatureLabel(col)}
                    </th>
                  ))}
                {showScoreCols &&
                  result.features.map((feat) => (
                    <th
                      key={feat}
                      className="py-2.5 px-2 font-semibold text-right whitespace-nowrap"
                    >
                      {formatFeatureLabel(feat)}
                    </th>
                  ))}
                <th className="py-2.5 px-2.5 font-semibold text-right whitespace-nowrap border-l border-[#DCD4C3]">
                  <button
                    type="button"
                    onClick={() => toggleSort('avg')}
                    className="inline-flex items-center gap-1 hover:text-[#1F242D]"
                  >
                    <span>
                      {hasPureScoreAvg ? t.membersStage.colAvg : t.membersStage.colFeatureMean}
                    </span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                {showTechCols && (
                  <>
                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('distance')}
                        className="inline-flex items-center gap-1 hover:text-[#1F242D]"
                      >
                        <span>{t.membersStage.colDist}</span>
                        <ArrowDownUp className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('silhouette')}
                        className="inline-flex items-center gap-1 hover:text-[#1F242D]"
                      >
                        <span>{t.membersStage.colSil}</span>
                        <ArrowDownUp className="w-3 h-3" />
                      </button>
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4D7] bg-[#FDFCF8]">
              {visibleRows.map((item) => {
                const label = clusterNames[item.clusterId] || `Cluster ${item.clusterId + 1}`;
                const color = getClusterColor(item.clusterId);
                return (
                  <tr key={item.origIdx} className="hover:bg-[#F5F1E8] group">
                    <td className="py-2 px-3 font-mono-num text-[#6E6759] sticky left-0 bg-[#FDFCF8] group-hover:bg-[#F5F1E8] z-10">
                      {item.origIdx + 1}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap sticky left-12 bg-[#FDFCF8] group-hover:bg-[#F5F1E8] z-10 border-r border-[#EAE4D7]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F242D]">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 skeuo-badge-led"
                          style={{ backgroundColor: color }}
                        />
                        <span>{label}</span>
                      </span>
                    </td>
                    {showMetaCols &&
                      displayMetaColumns.map((col, idx) => (
                        <td
                          key={col}
                          className={`py-2 px-3 whitespace-nowrap text-[#534D42] ${
                            idx === displayMetaColumns.length - 1 ? 'border-r border-[#EAE4D7]' : ''
                          }`}
                        >
                          {item.row[col] || '—'}
                        </td>
                      ))}
                    {showScoreCols &&
                      result.features.map((feat) => (
                        <td
                          key={feat}
                          className="py-2 px-2 text-right font-mono-num text-[#1F242D]"
                        >
                          {item.row[feat]}
                        </td>
                      ))}
                    <td className="py-2 px-2.5 text-right font-mono-num font-bold text-[#1F242D] border-l border-[#EAE4D7]">
                      {item.avgScore !== null ? item.avgScore.toFixed(1) : '—'}
                    </td>
                    {showTechCols && (
                      <>
                        <td className="py-2 px-3 text-right font-mono-num text-[#534D42]">
                          {item.distance.toFixed(2)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-num text-[#534D42]">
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
