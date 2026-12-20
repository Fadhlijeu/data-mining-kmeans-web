import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Search,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { formatFeatureLabel, formatInt, formatNumber } from '../constants/palette';
import { isSensitiveColumnName } from '../core/csvParser';
import type { TranslationStrings } from '../i18n/translations';
import type { ParsedDataset } from '../types/clustering';

interface DataStageProps {
  t: TranslationStrings;
  dataset: ParsedDataset | null;
  selectedFeatures: string[];
  showSensitiveCols: boolean;
  onToggleSensitiveCols: (show: boolean) => void;
  onOpenSidebar: () => void;
  onUploadFile: (file: File) => void;
  onLoadBenchmark: () => void;
  loadingBenchmark: boolean;
  parseError: string | null;
}

export const DataStage: React.FC<DataStageProps> = ({
  t,
  dataset,
  selectedFeatures,
  showSensitiveCols,
  onToggleSensitiveCols,
  onOpenSidebar,
  onUploadFile,
  onLoadBenchmark,
  loadingBenchmark,
  parseError,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [viewMode, setViewMode] = useState<'summary' | 'preview'>('summary');
  const [showTechStats, setShowTechStats] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 15;

  const visibleHeaders = useMemo(() => {
    if (!dataset) return [];
    if (showSensitiveCols) return dataset.headers;
    return dataset.headers.filter((h) => !isSensitiveColumnName(h));
  }, [dataset, showSensitiveCols]);

  const hasHiddenSensitiveCols = useMemo(
    () => Boolean(dataset?.headers.some(isSensitiveColumnName)),
    [dataset]
  );

  const isScDataset =
    (dataset?.fileName.toLowerCase().includes('student_scores') ||
      dataset?.fileName.toLowerCase().includes('student-scores')) ??
    false;

  const totalOutliers = useMemo(() => {
    if (!dataset) return 0;
    return dataset.columns
      .filter((c) => selectedFeatures.includes(c.name))
      .reduce((acc, c) => acc + (c.outlierCount ?? 0), 0);
  }, [dataset, selectedFeatures]);

  const activeFeatureCols = useMemo(
    () => dataset?.columns.filter((c) => selectedFeatures.includes(c.name)) ?? [],
    [dataset, selectedFeatures]
  );

  const filteredRows = useMemo(() => {
    if (!dataset) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dataset.rows.map((row, idx) => ({ idx, row }));
    return dataset.rows
      .map((row, idx) => ({ idx, row }))
      .filter(({ row }) =>
        visibleHeaders.some((h) => (row[h] ?? '').toLowerCase().includes(q))
      );
  }, [dataset, searchQuery, visibleHeaders]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pagedRows = filteredRows.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadFile(file);
  };

  if (!dataset) {
    return (
      <div className="p-6 lg:p-12 max-w-3xl mx-auto">
        <div className="skeuo-card rounded-2xl p-8">
          <h2 className="text-2xl font-bold tracking-tight text-[#1F242D]">
            {t.dataStage.emptyTitle}
          </h2>
          <p className="mt-2 text-sm text-[#534D42] leading-relaxed">{t.dataStage.emptyDesc}</p>

          {parseError && (
            <div className="mt-4 p-3 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] text-sm text-[#991B1B] shadow-inner">
              {parseError}
            </div>
          )}

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className={`mt-6 border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-[#2E60C8] bg-[#EFF6FF] shadow-inner'
                : 'skeuo-well border-[#BEB49F] hover:border-[#2E60C8]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(file);
                e.target.value = '';
              }}
            />
            <div className="w-12 h-12 rounded-2xl skeuo-btn-primary flex items-center justify-center mx-auto">
              <Upload className="w-5 h-5" />
            </div>
            <p className="mt-3.5 text-sm font-bold text-[#1F242D]">
              {t.dataStage.dropzoneTitle}
            </p>
            <p className="mt-1 text-xs text-[#534D42]">{t.dataStage.dropzoneMeta}</p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#DCD4C3]">
            <p className="text-[11px] text-[#534D42] max-w-md leading-relaxed">
              {t.dataStage.scAttribution}{' '}
              <a
                href="https://www.slingacademy.com/article/student-scores-sample-data-csv-json-xlsx-xml/"
                target="_blank"
                rel="noreferrer"
                className="text-[#1B449E] font-medium underline hover:text-[#163C8C]"
              >
                {t.dataStage.scAttributionLink}
              </a>
            </p>
            <button
              type="button"
              disabled={loadingBenchmark}
              onClick={onLoadBenchmark}
              className="skeuo-btn-emerald inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50 shrink-0"
            >
              {loadingBenchmark ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
              <span>{t.dataStage.loadScButton}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 lg:p-7 max-w-6xl mx-auto space-y-6">
      {parseError && (
        <div className="p-3 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] text-sm text-[#991B1B]">
          {parseError}
        </div>
      )}

      {/* Clear Stage Header + Tactile Rocker Switch */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-[#1F242D]">
              {t.dataStage.pageTitle}
            </h2>
            {dataset.totalMissingCells === 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E6F7F1] border border-[#8FD4BC] text-[#065F46] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t.dataStage.readinessOk}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] border border-[#E5C158] text-[#854D0E] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
                <AlertTriangle className="w-3.5 h-3.5" />
                {t.dataStage.readinessWarn}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#534D42]">{t.dataStage.pageSubtitle}</p>
        </div>

        <div className="inline-flex rounded-xl skeuo-well p-1 text-xs shrink-0 gap-1">
          <button
            type="button"
            onClick={() => setViewMode('summary')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              viewMode === 'summary'
                ? 'skeuo-tab-active font-bold text-[#163C8C]'
                : 'text-[#534D42] font-medium hover:text-[#1F242D]'
            }`}
          >
            {t.dataStage.viewSummary}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              viewMode === 'preview'
                ? 'skeuo-tab-active font-bold text-[#163C8C]'
                : 'text-[#534D42] font-medium hover:text-[#1F242D]'
            }`}
          >
            {t.dataStage.viewPreview}
          </button>
        </div>
      </header>

      {/* Unified Tactile Quality Plaque Strip */}
      <section className="skeuo-card rounded-2xl grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#DDD5C5]">
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#534D42]">
            {t.dataStage.metricRows}
          </div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#1F242D]">
            {formatInt(dataset.rowCount)}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#534D42]">
            {t.dataStage.metricActiveFeatures}
          </div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#1B449E]">
            {selectedFeatures.length}
            <span className="text-xs font-normal text-[#6E6759]">/{dataset.columnCount}</span>
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#534D42]">
            {t.dataStage.metricMissing}
          </div>
          <div
            className={`mt-0.5 text-lg font-bold font-mono-num ${
              dataset.totalMissingCells === 0 ? 'text-[#0D7A58]' : 'text-[#B45309]'
            }`}
          >
            {formatInt(dataset.totalMissingCells)}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#534D42]">
            {t.dataStage.metricDuplicates}
          </div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#1F242D]">
            {formatInt(dataset.duplicateRowCount)}
          </div>
        </div>
        <div className="px-4 py-3.5 col-span-2 sm:col-span-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#534D42]">
            {t.dataStage.metricOutliers}
          </div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#1F242D]">
            {formatInt(totalOutliers)}
          </div>
        </div>
      </section>

      {viewMode === 'summary' ? (
        <div className="space-y-5">
          {/* Active Features Visual Meter Gauge */}
          {activeFeatureCols.length > 0 && (
            <section className="skeuo-card rounded-2xl p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#1F242D]">
                    {t.dataStage.subjectFocusTitle}
                  </h3>
                  <p className="text-xs text-[#534D42]">{t.dataStage.subjectFocusSub}</p>
                </div>
                <button
                  type="button"
                  onClick={onOpenSidebar}
                  className="lg:hidden skeuo-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#3C372E]"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{t.dataStage.manageFeaturesBtn}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
                {activeFeatureCols.map((col) => {
                  const mean = col.mean ?? 0;
                  const min = col.min ?? 0;
                  const max = col.max ?? 100;
                  const scaleTop = max <= 100 && min >= 0 ? 100 : max || 1;
                  const leftPct = Math.max(0, Math.min(100, (min / scaleTop) * 100));
                  const widthPct = Math.max(2, Math.min(100 - leftPct, ((max - min) / scaleTop) * 100));
                  const meanPct = Math.max(0, Math.min(100, (mean / scaleTop) * 100));
                  return (
                    <div key={col.name} className="flex items-center gap-3 text-xs">
                      <span className="w-24 font-semibold text-[#1F242D] truncate">
                        {formatFeatureLabel(col.name)}
                      </span>
                      <div className="relative flex-1 h-3 skeuo-well rounded-full overflow-hidden">
                        <div
                          className="absolute top-0 bottom-0 bg-gradient-to-b from-[#93C5FD] to-[#60A5FA] rounded-full opacity-75"
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        />
                        <div
                          className="absolute top-0 bottom-0 w-2 bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] rounded-full shadow-xs"
                          style={{ left: `calc(${meanPct}% - 4px)` }}
                          title={`Mean: ${formatNumber(mean, 1)}`}
                        />
                      </div>
                      <span className="w-28 text-right font-mono-num text-[11px] text-[#534D42] shrink-0">
                        <strong className="text-[#1F242D]">{formatNumber(mean, 1)}</strong> ({formatNumber(min, 0)}–{formatNumber(max, 0)})
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Read-only Ledger Schema Table */}
          <section className="skeuo-card rounded-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-[#D5CCBA] flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-[#FAF8F2] to-[#EFE9DC]">
              <span className="text-xs font-bold text-[#3C372E]">
                {t.dataStage.viewSummary}
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#534D42] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showTechStats}
                  onChange={(e) => setShowTechStats(e.target.checked)}
                  className="rounded border-[#B7AD99] accent-[#1B449E]"
                />
                <span>{t.dataStage.showTechStats}</span>
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DCD4C3] bg-[#F8F5EC] text-[#534D42]">
                    <th className="py-2.5 px-4 font-semibold">{t.dataStage.colName}</th>
                    <th className="py-2.5 px-4 font-semibold">{t.dataStage.colStatus}</th>
                    <th className="py-2.5 px-4 font-semibold">{t.dataStage.colType}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">{t.dataStage.colMean}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">{t.dataStage.colRange}</th>
                    {showTechStats && (
                      <>
                        <th className="py-2.5 px-4 font-semibold text-right">
                          {t.dataStage.colMedianIqr}
                        </th>
                        <th className="py-2.5 px-4 font-semibold text-right">
                          {t.dataStage.colMissing}
                        </th>
                        <th className="py-2.5 px-4 font-semibold text-right">
                          {t.dataStage.colOutliers}
                        </th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4D7]">
                  {dataset.columns.map((col) => {
                    const isSelected = selectedFeatures.includes(col.name);
                    const statusLabel = isSelected
                      ? t.dataStage.statusActive
                      : col.kind === 'numeric'
                        ? t.dataStage.statusNumeric
                        : col.kind === 'identifier'
                          ? t.dataStage.statusId
                          : t.dataStage.statusMeta;
                    return (
                      <tr
                        key={col.name}
                        className={isSelected ? 'bg-[#EFF6FF]/45' : 'hover:bg-[#F9F6EE]'}
                      >
                        <td className="py-2.5 px-4 font-semibold text-[#1F242D]">
                          {formatFeatureLabel(col.name)}{' '}
                          <span className="text-[11px] text-[#6E6759] font-normal">
                            ({col.name})
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              isSelected ? 'skeuo-pill-active' : 'skeuo-well-light text-[#534D42]'
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-[#534D42]">
                          {t.dataStage.typeLabels[col.kind]}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-num font-semibold text-[#1F242D]">
                          {col.mean !== undefined
                            ? formatNumber(col.mean, 1)
                            : `${col.uniqueCount} unik`}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-num text-[#534D42]">
                          {col.min !== undefined && col.max !== undefined
                            ? `${formatNumber(col.min, 0)} – ${formatNumber(col.max, 0)}`
                            : '—'}
                        </td>
                        {showTechStats && (
                          <>
                            <td className="py-2.5 px-4 text-right font-mono-num text-[#534D42]">
                              {col.median !== undefined &&
                              col.q1 !== undefined &&
                              col.q3 !== undefined
                                ? `${formatNumber(col.median, 1)} (${formatNumber(col.q1, 0)}–${formatNumber(col.q3, 0)})`
                                : '—'}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono-num text-[#534D42]">
                              {col.missingCount}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono-num text-[#534D42]">
                              {col.outlierCount !== undefined ? formatInt(col.outlierCount) : '—'}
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
      ) : (
        <section className="skeuo-card rounded-2xl overflow-hidden">
          <div className="px-5 py-3 border-b border-[#D5CCBA] bg-gradient-to-b from-[#FAF8F2] to-[#EFE9DC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6E6759] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(0);
                  }}
                  placeholder={t.dataStage.searchPlaceholder}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg skeuo-input w-60"
                />
              </div>

              {hasHiddenSensitiveCols && (
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#534D42] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showSensitiveCols}
                    onChange={(e) => onToggleSensitiveCols(e.target.checked)}
                    className="rounded border-[#B7AD99] accent-[#1B449E]"
                  />
                  <span>{t.dataStage.showSensitiveCols}</span>
                </label>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#534D42] font-mono-num">
              <span>
                {t.dataStage.showingRows} {filteredRows.length === 0 ? 0 : safePage * pageSize + 1}–
                {Math.min(filteredRows.length, (safePage + 1) * pageSize)} {t.dataStage.of}{' '}
                {formatInt(filteredRows.length)}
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
                <tr className="border-b border-[#DCD4C3] bg-[#F8F5EC] text-[#534D42]">
                  <th className="py-2.5 px-3 font-mono-num text-[#6E6759] w-10">#</th>
                  {visibleHeaders.map((header) => {
                    const isFeature = selectedFeatures.includes(header);
                    return (
                      <th
                        key={header}
                        className={`py-2.5 px-3 font-semibold whitespace-nowrap ${
                          isFeature ? 'bg-[#E8F0FE] text-[#163C8C]' : ''
                        }`}
                      >
                        {header}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4D7]">
                {pagedRows.map(({ idx, row }) => (
                  <tr key={idx} className="hover:bg-[#F9F6EE]">
                    <td className="py-2 px-3 font-mono-num text-[#6E6759]">{idx + 1}</td>
                    {visibleHeaders.map((header) => {
                      const isFeature = selectedFeatures.includes(header);
                      return (
                        <td
                          key={header}
                          className={`py-2 px-3 whitespace-nowrap ${
                            isFeature ? 'font-mono-num font-medium text-[#1F242D]' : 'text-[#534D42]'
                          }`}
                        >
                          {row[header] || '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {isScDataset && (
        <p className="text-[11px] text-[#534D42] leading-relaxed">
          {t.dataStage.scAttribution}{' '}
          <a
            href="https://www.slingacademy.com/article/student-scores-sample-data-csv-json-xlsx-xml/"
            target="_blank"
            rel="noreferrer"
            className="text-[#1B449E] font-medium underline hover:text-[#163C8C]"
          >
            {t.dataStage.scAttributionLink}
          </a>
        </p>
      )}
    </div>
  );
};
