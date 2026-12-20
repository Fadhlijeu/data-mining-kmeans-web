import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Loader2, Search, Upload } from 'lucide-react';
import { formatFeatureLabel, formatInt, formatNumber } from '../constants/palette';
import type { TranslationStrings } from '../i18n/translations';
import type { ParsedDataset } from '../types/clustering';

interface DataStageProps {
  t: TranslationStrings;
  dataset: ParsedDataset | null;
  selectedFeatures: string[];
  onToggleFeature: (featureName: string) => void;
  onUploadFile: (file: File) => void;
  onLoadBenchmark: () => void;
  loadingBenchmark: boolean;
  parseError: string | null;
}

export const DataStage: React.FC<DataStageProps> = ({
  t,
  dataset,
  selectedFeatures,
  onToggleFeature,
  onUploadFile,
  onLoadBenchmark,
  loadingBenchmark,
  parseError,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [viewMode, setViewMode] = useState<'summary' | 'preview'>('summary');
  const [showTechStats, setShowTechStats] = useState(false);
  const [showSensitiveCols, setShowSensitiveCols] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 15;

  const isSensitiveColumn = (name: string) => {
    const lower = name.toLowerCase();
    return lower.includes('email') || lower.includes('phone') || lower.includes('telepon');
  };

  const visibleHeaders = useMemo(() => {
    if (!dataset) return [];
    if (showSensitiveCols) return dataset.headers;
    return dataset.headers.filter((h) => !isSensitiveColumn(h));
  }, [dataset, showSensitiveCols]);

  const hasHiddenSensitiveCols = useMemo(
    () => Boolean(dataset?.headers.some(isSensitiveColumn)),
    [dataset]
  );

  const isScDataset =
    (dataset?.fileName.toLowerCase().includes('student_scores') ||
      dataset?.fileName.toLowerCase().includes('student-scores')) ??
    false;

  const filteredRows = useMemo(() => {
    if (!dataset) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dataset.rows.map((row, idx) => ({ idx, row }));
    return dataset.rows
      .map((row, idx) => ({ idx, row }))
      .filter(({ row }) =>
        dataset.headers.some((h) => (row[h] ?? '').toLowerCase().includes(q))
      );
  }, [dataset, searchQuery]);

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
          <h2 className="text-xl font-semibold text-[#111827]">{t.dataStage.emptyTitle}</h2>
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
    <div className="p-5 lg:p-7 max-w-6xl mx-auto space-y-5">
      {parseError && (
        <div className="p-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-sm text-[#991B1B]">
          {parseError}
        </div>
      )}

      {/* Calm 1-line summary + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-sm text-[#374151]">
          <span className="font-semibold text-[#111827]">{dataset.fileName}</span>
          <span className="text-[#D1D5DB]">•</span>
          <span className="font-mono-num">
            {formatInt(dataset.rowCount)} {t.rowsShort}
          </span>
          <span className="text-[#D1D5DB]">•</span>
          <span className="font-mono-num">
            {dataset.columnCount} {t.colsShort}
          </span>
          <span className="text-[#D1D5DB]">•</span>
          {dataset.totalMissingCells === 0 ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#059669]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t.dataStage.summaryClean}
            </span>
          ) : (
            <span className="text-xs font-medium text-[#D97706]">
              {dataset.totalMissingCells} {t.dataStage.summaryMissing}
            </span>
          )}
        </div>

        <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-white p-1 text-xs">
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
      </div>

      {viewMode === 'summary' ? (
        <section className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E5E7EB] flex items-center justify-between gap-2 bg-[#F9FAFB]">
            <span className="text-xs font-semibold text-[#374151]">
              {t.dataStage.viewSummary} ({selectedFeatures.length} aktif)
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
                  <th className="py-2.5 px-4 font-medium w-12 text-center">
                    {t.dataStage.colInclude}
                  </th>
                  <th className="py-2.5 px-4 font-medium">{t.dataStage.colName}</th>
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
                  const canSelect = col.kind === 'numeric';
                  const isSelected = selectedFeatures.includes(col.name);
                  return (
                    <tr
                      key={col.name}
                      className={isSelected ? 'bg-[#EFF6FF]/45' : 'hover:bg-[#F9FAFB]'}
                    >
                      <td className="py-2.5 px-4 text-center">
                        {canSelect ? (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onToggleFeature(col.name)}
                            aria-label={`Include ${col.name}`}
                            className="rounded border-[#D1D5DB] text-[#2563EB]"
                          />
                        ) : (
                          <span className="text-[#D1D5DB]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#111827]">
                        {formatFeatureLabel(col.name)}{' '}
                        <span className="text-[11px] text-[#9CA3AF] font-normal">({col.name})</span>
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
                    onChange={(e) => setShowSensitiveCols(e.target.checked)}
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
