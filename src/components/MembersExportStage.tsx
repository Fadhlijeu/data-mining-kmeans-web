import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Download, FileJson, FileSpreadsheet, Search } from 'lucide-react';
import { formatInt, getClusterColor } from '../constants/palette';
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
}

type SortField = 'row' | 'cluster' | 'distance' | 'silhouette';

export const MembersExportStage: React.FC<MembersExportStageProps> = ({
  t,
  dataset,
  result,
  sweep,
  clusterNames,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [clusterFilter, setClusterFilter] = useState<number | 'all'>('all');
  const [sortField, setSortField] = useState<SortField>('row');
  const [sortAsc, setSortAsc] = useState(true);
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(0);

  // Pick compact display columns: identifier/name/career + selected numeric features
  const displayMetaColumns = useMemo(() => {
    const preferred = ['id', 'first_name', 'last_name', 'gender', 'career_aspiration'];
    const foundPreferred = preferred.filter((col) => dataset.headers.includes(col));
    if (foundPreferred.length > 0) return foundPreferred;
    return dataset.headers
      .filter((h) => !result.features.includes(h))
      .slice(0, 4);
  }, [dataset.headers, result.features]);

  const enrichedRows = useMemo(() => {
    return result.rowIndices.map((origIdx, i) => ({
      origIdx,
      row: dataset.rows[origIdx],
      clusterId: result.assignments[i],
      distance: result.distancesToCentroid[i],
      silhouette: result.sampleSilhouettes[i],
    }));
  }, [dataset.rows, result]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = enrichedRows.filter((item) => {
      if (clusterFilter !== 'all' && item.clusterId !== clusterFilter) return false;
      if (!q) return true;
      return dataset.headers.some((h) => (item.row[h] ?? '').toLowerCase().includes(q));
    });

    const sorted = [...filtered].sort((a, b) => {
      let diff = 0;
      if (sortField === 'row') diff = a.origIdx - b.origIdx;
      else if (sortField === 'cluster') diff = a.clusterId - b.clusterId;
      else if (sortField === 'distance') diff = a.distance - b.distance;
      else if (sortField === 'silhouette') diff = a.silhouette - b.silhouette;
      return sortAsc ? diff : -diff;
    });

    return sorted;
  }, [enrichedRows, clusterFilter, searchQuery, dataset.headers, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const visibleRows = filteredAndSorted.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((v) => !v);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const baseName = dataset.fileName.replace(/\.[^.]+$/, '');

  const handleExportFullCsv = () => {
    const csv = buildClusteredDatasetCsv(dataset, result, clusterNames);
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
    <div className="p-5 lg:p-6 space-y-5">
      {/* Export Actions Bar */}
      <section className="bg-white border border-[#DDE3EA] rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0F172A]">{t.membersStage.title}</h2>
          <p className="text-xs text-[#64748B] font-mono-num mt-0.5">
            {formatInt(result.rowIndices.length)} {t.rowsShort} · K = {result.config.k} · Silhouette{' '}
            {result.silhouetteScore.toFixed(4)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportFullCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.membersStage.exportCsvFull}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCentroidsCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC] transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#0D9488]" />
            <span>{t.membersStage.exportCentroids}</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC] transition-colors"
          >
            <FileJson className="w-3.5 h-3.5 text-[#D97706]" />
            <span>{t.membersStage.exportJson}</span>
          </button>
        </div>
      </section>

      {/* Filter & Paginated Cluster Members Table */}
      <section className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-[#DDE3EA] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                }}
                placeholder={t.membersStage.searchPlaceholder}
                className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-[#CBD5E1] bg-white w-64"
              />
            </div>

            <select
              value={clusterFilter === 'all' ? 'all' : String(clusterFilter)}
              onChange={(e) => {
                setClusterFilter(e.target.value === 'all' ? 'all' : Number(e.target.value));
                setPage(0);
              }}
              aria-label={t.membersStage.filterCluster}
              className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
            >
              <option value="all">{t.membersStage.allClusters}</option>
              {result.profiles.map((p) => (
                <option key={p.clusterId} value={p.clusterId}>
                  {clusterNames[p.clusterId] || p.defaultLabel} ({p.size})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#475569] font-mono-num">
            <label className="inline-flex items-center gap-1.5 font-sans">
              <span>{t.membersStage.rowsPerPage}:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(0);
                }}
                className="rounded border border-[#CBD5E1] bg-white px-1.5 py-1 text-xs font-mono-num"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </label>

            <span>
              {filteredAndSorted.length === 0 ? 0 : safePage * pageSize + 1}–
              {Math.min(filteredAndSorted.length, (safePage + 1) * pageSize)} /{' '}
              {formatInt(filteredAndSorted.length)}
            </span>

            <div className="inline-flex gap-1">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-2 py-1 rounded border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] disabled:opacity-40"
              >
                ‹
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="px-2 py-1 rounded border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] disabled:opacity-40"
              >
                ›
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DDE3EA] bg-white text-[#334155]">
                <th className="py-2.5 px-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('row')}
                    className="inline-flex items-center gap-1 hover:text-[#1D4ED8]"
                  >
                    <span>#</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('cluster')}
                    className="inline-flex items-center gap-1 hover:text-[#1D4ED8]"
                  >
                    <span>{t.membersStage.colCluster}</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                {displayMetaColumns.map((col) => (
                  <th key={col} className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {col}
                  </th>
                ))}
                {result.features.map((feat) => (
                  <th key={feat} className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                    {feat.replace('_score', '')}
                  </th>
                ))}
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('distance')}
                    className="inline-flex items-center gap-1 hover:text-[#1D4ED8]"
                  >
                    <span>{t.membersStage.colDist}</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('silhouette')}
                    className="inline-flex items-center gap-1 hover:text-[#1D4ED8]"
                  >
                    <span>{t.membersStage.colSil}</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {visibleRows.map((item) => {
                const label = clusterNames[item.clusterId] || `Cluster ${item.clusterId + 1}`;
                const color = getClusterColor(item.clusterId);
                return (
                  <tr key={item.origIdx} className="hover:bg-[#F8FAFC]">
                    <td className="py-2 px-3 font-mono-num text-[#64748B]">{item.origIdx + 1}</td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span>{label}</span>
                      </span>
                    </td>
                    {displayMetaColumns.map((col) => (
                      <td key={col} className="py-2 px-3 whitespace-nowrap text-[#334155]">
                        {item.row[col] || '—'}
                      </td>
                    ))}
                    {result.features.map((feat) => (
                      <td
                        key={feat}
                        className="py-2 px-3 text-right font-mono-num text-[#0F172A] font-medium"
                      >
                        {item.row[feat]}
                      </td>
                    ))}
                    <td className="py-2 px-3 text-right font-mono-num text-[#475569]">
                      {item.distance.toFixed(3)}
                    </td>
                    <td
                      className={`py-2 px-3 text-right font-mono-num font-semibold ${
                        item.silhouette >= 0.25
                          ? 'text-[#059669]'
                          : item.silhouette < 0
                            ? 'text-[#DC2626]'
                            : 'text-[#475569]'
                      }`}
                    >
                      {item.silhouette.toFixed(3)}
                    </td>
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
