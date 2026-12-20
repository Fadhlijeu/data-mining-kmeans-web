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
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-8">
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
            {t.dataStage.emptyTitle}
          </h2>
          <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">{t.dataStage.emptyDesc}</p>

          {parseError && (
            <div className="mt-4 p-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-sm text-[#991B1B]">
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
            className={`mt-6 border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-[#2563EB] bg-[#EFF6FF]'
                : 'border-[#D1D5DB] bg-[#F9FAFB] hover:border-[#9CA3AF]'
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
            <div className="w-11 h-11 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mx-auto">
              <Upload className="w-5 h-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#111827]">
              {t.dataStage.dropzoneTitle}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">{t.dataStage.dropzoneMeta}</p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F3F4F6]">
            <p className="text-[11px] text-[#6B7280] max-w-md leading-relaxed">
              {t.dataStage.scAttribution}{' '}
              <a
                href="https://www.slingacademy.com/article/student-scores-sample-data-csv-json-xlsx-xml/"
                target="_blank"
                rel="noreferrer"
                className="text-[#2563EB] underline hover:text-[#1D4ED8]"
              >
                {t.dataStage.scAttributionLink}
              </a>
            </p>
            <button
              type="button"
              disabled={loadingBenchmark}
              onClick={onLoadBenchmark}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#111827] text-white text-sm font-semibold hover:bg-[#1F2937] disabled:opacity-50 transition-colors shrink-0"
            >
              {loadingBenchmark ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4 text-[#34D399]" />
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
        <div className="p-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-sm text-[#991B1B]">
          {parseError}
        </div>
      )}

      {/* Clear Stage Header + View Mode Switch */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-[#111827]">
              {t.dataStage.pageTitle}
            </h2>
            {dataset.totalMissingCells === 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#ECFDF5] text-[#065F46]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t.dataStage.readinessOk}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FFFBEB] text-[#92400E]">
                <AlertTriangle className="w-3.5 h-3.5" />
                {t.dataStage.readinessWarn}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#4B5563]">{t.dataStage.pageSubtitle}</p>
        </div>

        <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-white p-1 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('summary')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              viewMode === 'summary' ? 'bg-[#EFF6FF] text-[#1D4ED8]' : 'text-[#6B7280]'
            }`}
          >
            {t.dataStage.viewSummary}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              viewMode === 'preview' ? 'bg-[#EFF6FF] text-[#1D4ED8]' : 'text-[#6B7280]'
            }`}
          >
            {t.dataStage.viewPreview}
          </button>
        </div>
      </header>

      {/* Unified Dataset Quality Strip (single segmented strip, not 5 separate cards) */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB]">
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#6B7280]">{t.dataStage.metricRows}</div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#111827]">
            {formatInt(dataset.rowCount)}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#6B7280]">
            {t.dataStage.metricActiveFeatures}
          </div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#2563EB]">
            {selectedFeatures.length}
            <span className="text-xs font-normal text-[#9CA3AF]">/{dataset.columnCount}</span>
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#6B7280]">{t.dataStage.metricMissing}</div>
          <div
            className={`mt-0.5 text-lg font-bold font-mono-num ${
              dataset.totalMissingCells === 0 ? 'text-[#059669]' : 'text-[#D97706]'
            }`}
          >
            {formatInt(dataset.totalMissingCells)}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#6B7280]">
            {t.dataStage.metricDuplicates}
          </div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#111827]">
            {formatInt(dataset.duplicateRowCount)}
          </div>
        </div>
        <div className="px-4 py-3.5 col-span-2 sm:col-span-1">
          <div className="text-[11px] font-medium text-[#6B7280]">{t.dataStage.metricOutliers}</div>
          <div className="mt-0.5 text-lg font-bold font-mono-num text-[#111827]">
            {formatInt(totalOutliers)}
          </div>
        </div>
      </section>

      {viewMode === 'summary' ? (
        <div className="space-y-5">
          {/* Active Features Visual Profile (focused on the 7 academic subjects) */}
          {activeFeatureCols.length > 0 && (
            <section className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#111827]">
                    {t.dataStage.subjectFocusTitle}
                  </h3>
                  <p className="text-xs text-[#6B7280]">{t.dataStage.subjectFocusSub}</p>
                </div>
                <button
                  type="button"
                  onClick={onOpenSidebar}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-medium text-[#374151]"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{t.dataStage.manageFeaturesBtn}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5">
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
                      <span className="w-24 font-medium text-[#111827] truncate">
                        {formatFeatureLabel(col.name)}
                      </span>
                      <div className="relative flex-1 h-2.5 bg-[#F3F4F6] rounded-full overflow-hidden">
                        <div
                          className="absolute top-0 bottom-0 bg-[#BFDBFE] rounded-full"
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        />
                        <div
                          className="absolute top-0 bottom-0 w-1.5 bg-[#2563EB] rounded-full"
                          style={{ left: `calc(${meanPct}% - 3px)` }}
                          title={`Mean: ${formatNumber(mean, 1)}`}
                        />
                      </div>
                      <span className="w-28 text-right font-mono-num text-[11px] text-[#4B5563] shrink-0">
                        <strong className="text-[#111827]">{formatNumber(mean, 1)}</strong> ({formatNumber(min, 0)}–{formatNumber(max, 0)})
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Read-only Schema Table (single source of truth stays in Sidebar!) */}
          <section className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 bg-[#F9FAFB]">
              <span className="text-xs font-semibold text-[#374151]">
                {t.dataStage.viewSummary}
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showTechStats}
                  onChange={(e) => setShowTechStats(e.target.checked)}
                  className="rounded border-[#D1D5DB] text-[#2563EB]"
                />
                <span>{t.dataStage.showTechStats}</span>
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                    <th className="py-2.5 px-4 font-medium">{t.dataStage.colName}</th>
                    <th className="py-2.5 px-4 font-medium">{t.dataStage.colStatus}</th>
                    <th className="py-2.5 px-4 font-medium">{t.dataStage.colType}</th>
                    <th className="py-2.5 px-4 font-medium text-right">{t.dataStage.colMean}</th>
                    <th className="py-2.5 px-4 font-medium text-right">{t.dataStage.colRange}</th>
                    {showTechStats && (
                      <>
                        <th className="py-2.5 px-4 font-medium text-right">
                          {t.dataStage.colMedianIqr}
                        </th>
                        <th className="py-2.5 px-4 font-medium text-right">
                          {t.dataStage.colMissing}
                        </th>
                        <th className="py-2.5 px-4 font-medium text-right">
                          {t.dataStage.colOutliers}
                        </th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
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
                        className={isSelected ? 'bg-[#EFF6FF]/35' : 'hover:bg-[#F9FAFB]'}
                      >
                        <td className="py-2.5 px-4 font-medium text-[#111827]">
                          {formatFeatureLabel(col.name)}{' '}
                          <span className="text-[11px] text-[#9CA3AF] font-normal">
                            ({col.name})
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              isSelected
                                ? 'bg-[#DBEAFE] text-[#1E40AF]'
                                : 'bg-[#F3F4F6] text-[#6B7280]'
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-[#4B5563]">
                          {t.dataStage.typeLabels[col.kind]}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-num text-[#111827]">
                          {col.mean !== undefined
                            ? formatNumber(col.mean, 1)
                            : `${col.uniqueCount} unik`}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-num text-[#4B5563]">
                          {col.min !== undefined && col.max !== undefined
                            ? `${formatNumber(col.min, 0)} – ${formatNumber(col.max, 0)}`
                            : '—'}
                        </td>
                        {showTechStats && (
                          <>
                            <td className="py-2.5 px-4 text-right font-mono-num text-[#4B5563]">
                              {col.median !== undefined &&
                              col.q1 !== undefined &&
                              col.q3 !== undefined
                                ? `${formatNumber(col.median, 1)} (${formatNumber(col.q1, 0)}–${formatNumber(col.q3, 0)})`
                                : '—'}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono-num text-[#4B5563]">
                              {col.missingCount}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono-num text-[#4B5563]">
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
        <section className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E5E7EB] bg-[#F9FAFB] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(0);
                  }}
                  placeholder={t.dataStage.searchPlaceholder}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#E5E7EB] bg-white w-60"
                />
              </div>

              {hasHiddenSensitiveCols && (
                <label className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showSensitiveCols}
                    onChange={(e) => onToggleSensitiveCols(e.target.checked)}
                    className="rounded border-[#D1D5DB] text-[#2563EB]"
                  />
                  <span>{t.dataStage.showSensitiveCols}</span>
                </label>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#6B7280] font-mono-num">
              <span>
                {t.dataStage.showingRows} {filteredRows.length === 0 ? 0 : safePage * pageSize + 1}–
                {Math.min(filteredRows.length, (safePage + 1) * pageSize)} {t.dataStage.of}{' '}
                {formatInt(filteredRows.length)}
              </span>
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-2 py-1 rounded border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] disabled:opacity-40"
              >
                ‹
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="px-2 py-1 rounded border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] disabled:opacity-40"
              >
                ›
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[#4B5563]">
                  <th className="py-2.5 px-3 font-mono-num text-[#9CA3AF] w-10">#</th>
                  {visibleHeaders.map((header) => {
                    const isFeature = selectedFeatures.includes(header);
                    return (
                      <th
                        key={header}
                        className={`py-2.5 px-3 font-medium whitespace-nowrap ${
                          isFeature ? 'bg-[#EFF6FF]/60 text-[#1D4ED8]' : ''
                        }`}
                      >
                        {header}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {pagedRows.map(({ idx, row }) => (
                  <tr key={idx} className="hover:bg-[#F9FAFB]">
                    <td className="py-2 px-3 font-mono-num text-[#9CA3AF]">{idx + 1}</td>
                    {visibleHeaders.map((header) => {
                      const isFeature = selectedFeatures.includes(header);
                      return (
                        <td
                          key={header}
                          className={`py-2 px-3 whitespace-nowrap ${
                            isFeature ? 'font-mono-num text-[#111827]' : 'text-[#4B5563]'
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
        <p className="text-[11px] text-[#6B7280] leading-relaxed">
          {t.dataStage.scAttribution}{' '}
          <a
            href="https://www.slingacademy.com/article/student-scores-sample-data-csv-json-xlsx-xml/"
            target="_blank"
            rel="noreferrer"
            className="text-[#2563EB] underline hover:text-[#1D4ED8]"
          >
            {t.dataStage.scAttributionLink}
          </a>
        </p>
      )}
    </div>
  );
};
