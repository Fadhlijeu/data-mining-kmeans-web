import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Search,
  Upload,
} from 'lucide-react';
import { formatInt, formatNumber } from '../constants/palette';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 15;

  const totalOutliers = useMemo(() => {
    if (!dataset) return 0;
    return dataset.columns
      .filter((c) => selectedFeatures.includes(c.name))
      .reduce((acc, c) => acc + (c.outlierCount ?? 0), 0);
  }, [dataset, selectedFeatures]);

  const numericColCount = useMemo(
    () => dataset?.columns.filter((c) => c.kind === 'numeric').length ?? 0,
    [dataset]
  );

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
      <div className="p-6 lg:p-10 max-w-4xl mx-auto">
        <div className="bg-white border border-[#DDE3EA] rounded-lg p-8">
          <h2 className="text-xl font-semibold text-[#0F172A] tracking-tight">
            {t.dataStage.emptyTitle}
          </h2>
          <p className="mt-2 text-sm text-[#475569] leading-relaxed max-w-2xl">
            {t.dataStage.emptyDesc}
          </p>

          {parseError && (
            <div className="mt-4 p-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-sm text-[#991B1B]">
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
            className={`mt-6 border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
              isDragging
                ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#64748B]'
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
            <div className="w-11 h-11 rounded-full bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mx-auto">
              <Upload className="w-5 h-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#0F172A]">
              {t.dataStage.dropzoneTitle}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">{t.dataStage.dropzoneMeta}</p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[#E2E8F0]">
            <div className="text-xs text-[#475569]">
              <span className="font-semibold text-[#0F172A]">SC Benchmark:</span>{' '}
              <span className="font-mono-num">
                student-scores.csv (2,000 × 17 · 7 score attributes)
              </span>
            </div>
            <button
              type="button"
              disabled={loadingBenchmark}
              onClick={onLoadBenchmark}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#162447] text-white text-sm font-semibold hover:bg-[#1E3363] disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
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
    <div className="p-5 lg:p-6 space-y-5">
      {parseError && (
        <div className="p-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-sm text-[#991B1B]">
          {parseError}
        </div>
      )}

      {/* Unified Dataset Health Bar (Single hairline strip, not card grid) */}
      <section className="bg-white border border-[#DDE3EA] rounded-md grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-[#DDE3EA]">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">{t.dataStage.healthBar.rows}</div>
          <div className="mt-0.5 text-lg font-semibold font-mono-num text-[#0F172A]">
            {formatInt(dataset.rowCount)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.dataStage.healthBar.columns}
          </div>
          <div className="mt-0.5 text-lg font-semibold font-mono-num text-[#0F172A]">
            {formatInt(dataset.columnCount)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.dataStage.healthBar.numericCols}
          </div>
          <div className="mt-0.5 text-lg font-semibold font-mono-num text-[#0F172A]">
            {formatInt(numericColCount)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.dataStage.healthBar.activeFeatures}
          </div>
          <div className="mt-0.5 text-lg font-semibold font-mono-num text-[#1D4ED8]">
            {formatInt(selectedFeatures.length)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.dataStage.healthBar.missingCells}
          </div>
          <div
            className={`mt-0.5 text-lg font-semibold font-mono-num inline-flex items-center gap-1.5 ${
              dataset.totalMissingCells === 0 ? 'text-[#059669]' : 'text-[#D97706]'
            }`}
          >
            {dataset.totalMissingCells === 0 && <CheckCircle2 className="w-4 h-4" />}
            {formatInt(dataset.totalMissingCells)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.dataStage.healthBar.duplicates}
          </div>
          <div className="mt-0.5 text-lg font-semibold font-mono-num text-[#0F172A]">
            {formatInt(dataset.duplicateRowCount)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">
            {t.dataStage.healthBar.outliers}
          </div>
          <div className="mt-0.5 text-lg font-semibold font-mono-num text-[#0F172A]">
            {formatInt(totalOutliers)}
          </div>
        </div>
      </section>

      {/* Column Schema & Statistical Summary */}
      <section className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-[#DDE3EA] flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC]">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">{t.dataStage.schemaTitle}</h2>
            <p className="text-xs text-[#64748B]">{t.dataStage.schemaHint}</p>
          </div>
          <span className="text-xs font-mono-num text-[#475569]">
            Delimiter: {dataset.delimiter === '\t' ? 'TAB' : `"${dataset.delimiter}"`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DDE3EA] text-[#475569] bg-white">
                <th className="py-2.5 px-3 font-semibold w-12 text-center">
                  {t.dataStage.colInclude}
                </th>
                <th className="py-2.5 px-3 font-semibold">{t.dataStage.colName}</th>
                <th className="py-2.5 px-3 font-semibold">{t.dataStage.colType}</th>
                <th className="py-2.5 px-3 font-semibold text-right">{t.dataStage.colMissing}</th>
                <th className="py-2.5 px-3 font-semibold text-right">{t.dataStage.colMinMax}</th>
                <th className="py-2.5 px-3 font-semibold text-right">{t.dataStage.colMeanStd}</th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  {t.dataStage.colMedianIqr}
                </th>
                <th className="py-2.5 px-3 font-semibold text-right">{t.dataStage.colOutliers}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {dataset.columns.map((col) => {
                const isSelectable = col.kind === 'numeric' || col.kind === 'identifier';
                const isSelected = selectedFeatures.includes(col.name);
                return (
                  <tr
                    key={col.name}
                    className={`transition-colors ${
                      isSelected ? 'bg-[#EFF6FF]/60' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <td className="py-2 px-3 text-center">
                      {isSelectable ? (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onToggleFeature(col.name)}
                          aria-label={`Include ${col.name}`}
                          className="rounded border-[#94A3B8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                        />
                      ) : (
                        <span className="text-[#CBD5E1]">—</span>
                      )}
                    </td>
                    <td className="py-2 px-3 font-medium text-[#0F172A]">
                      <span>{col.name}</span>
                      {col.isScoreColumn && (
                        <span className="ml-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#DBEAFE] text-[#1E40AF]">
                          Score
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                          col.kind === 'numeric'
                            ? 'bg-[#ECFDF5] text-[#065F46]'
                            : col.kind === 'identifier'
                              ? 'bg-[#FEF3C7] text-[#92400E]'
                              : 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        {t.dataStage.typeLabels[col.kind]}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num text-[#334155]">
                      {col.missingCount}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num text-[#334155]">
                      {col.min !== undefined && col.max !== undefined
                        ? `${formatNumber(col.min, 1)} – ${formatNumber(col.max, 1)}`
                        : '—'}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num text-[#334155]">
                      {col.mean !== undefined && col.std !== undefined
                        ? `${formatNumber(col.mean, 2)} ± ${formatNumber(col.std, 2)}`
                        : `${col.uniqueCount} unique`}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num text-[#334155]">
                      {col.median !== undefined && col.q1 !== undefined && col.q3 !== undefined
                        ? `${formatNumber(col.median, 1)} (${formatNumber(col.q1, 0)}–${formatNumber(col.q3, 0)})`
                        : '—'}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num text-[#334155]">
                      {col.outlierCount !== undefined ? formatInt(col.outlierCount) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Raw Data Preview */}
      <section className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-[#DDE3EA] flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC]">
          <h2 className="text-sm font-semibold text-[#0F172A]">{t.dataStage.previewTitle}</h2>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                }}
                placeholder={t.dataStage.searchPlaceholder}
                className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-[#CBD5E1] bg-white w-56 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
              />
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#475569] font-mono-num">
              <span>
                {t.dataStage.showingRows}{' '}
                {filteredRows.length === 0 ? 0 : safePage * pageSize + 1}–
                {Math.min(filteredRows.length, (safePage + 1) * pageSize)} {t.dataStage.of}{' '}
                {formatInt(filteredRows.length)}
              </span>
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
                <th className="py-2 px-3 font-mono-num text-[#64748B] w-12">#</th>
                {dataset.headers.map((header) => {
                  const isFeature = selectedFeatures.includes(header);
                  return (
                    <th
                      key={header}
                      className={`py-2 px-3 font-semibold whitespace-nowrap ${
                        isFeature ? 'bg-[#EFF6FF] text-[#1E40AF]' : ''
                      }`}
                    >
                      {header}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {pagedRows.map(({ idx, row }) => (
                <tr key={idx} className="hover:bg-[#F8FAFC]">
                  <td className="py-1.5 px-3 font-mono-num text-[#94A3B8]">{idx + 1}</td>
                  {dataset.headers.map((header) => {
                    const col = dataset.columns.find((c) => c.name === header);
                    const isNum = col?.kind === 'numeric' || col?.kind === 'identifier';
                    const isFeature = selectedFeatures.includes(header);
                    return (
                      <td
                        key={header}
                        className={`py-1.5 px-3 whitespace-nowrap ${
                          isNum ? 'font-mono-num' : ''
                        } ${isFeature ? 'bg-[#EFF6FF]/35 text-[#0F172A] font-medium' : 'text-[#334155]'}`}
                      >
                        {row[header] || <span className="text-[#CBD5E1]">—</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
