import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  Loader2,
  Play,
  Upload,
} from 'lucide-react';
import { formatFeatureLabel, formatInt } from '../constants/palette';
import type { TranslationStrings } from '../i18n/translations';
import type { KMeansConfig, ParsedDataset } from '../types/clustering';

interface SidebarConfigProps {
  t: TranslationStrings;
  dataset: ParsedDataset | null;
  selectedFeatures: string[];
  onToggleFeature: (featureName: string) => void;
  onSelectFeaturesPreset: (preset: 'scores' | 'all') => void;
  config: KMeansConfig;
  onConfigChange: (patch: Partial<KMeansConfig>) => void;
  delimiterChoice: 'auto' | ',' | ';' | '\t';
  onDelimiterChange: (delimiter: 'auto' | ',' | ';' | '\t') => void;
  onUploadFile: (file: File) => void;
  onLoadBenchmark: () => void;
  loadingBenchmark: boolean;
  isComputing: boolean;
  progressText: string | null;
  onRunAction: () => void;
}

export const SidebarConfig: React.FC<SidebarConfigProps> = ({
  t,
  dataset,
  selectedFeatures,
  onToggleFeature,
  onSelectFeaturesPreset,
  config,
  onConfigChange,
  delimiterChoice,
  onDelimiterChange,
  onUploadFile,
  onLoadBenchmark,
  loadingBenchmark,
  isComputing,
  progressText,
  onRunAction,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [featuresExpanded, setFeaturesExpanded] = useState(true);
  const [showOtherNumeric, setShowOtherNumeric] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const numericColumns = dataset?.columns.filter((c) => c.kind === 'numeric') ?? [];
  const scoreColumns = numericColumns.filter((c) => c.isScoreColumn);
  const otherNumericColumns = numericColumns.filter((c) => !c.isScoreColumn);

  const primaryList = scoreColumns.length >= 2 ? scoreColumns : numericColumns;
  const extraList = scoreColumns.length >= 2 ? otherNumericColumns : [];

  const hasMinFeatures = selectedFeatures.length >= 2;
  const maxAllowedK = dataset ? Math.max(2, Math.min(10, dataset.rowCount - 1)) : 10;

  const summaryLine = dataset
    ? `${selectedFeatures.length} ${t.featuresShort} · ${
        config.standardize ? 'Z-Score ON' : 'Z-Score OFF'
      } · ${config.kMode === 'range' ? `K = ${config.kMin}..${config.kMax}` : `K = ${config.k}`}`
    : t.noDatasetLoaded;

  return (
    <aside className="w-full lg:w-[288px] shrink-0 bg-[#F3F4F6] border-r border-[#E2E8F0] flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* 1. Dataset Source */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
              {t.sidebar.datasetLabel}
            </span>
            {dataset && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-medium text-[#2563EB] hover:underline"
              >
                {t.sidebar.uploadNew}
              </button>
            )}
          </div>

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

          {dataset ? (
            <div className="rounded-md bg-white border border-[#E2E8F0] px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#111827] truncate">
                  {dataset.fileName}
                </div>
                <div className="text-[11px] text-[#64748B] font-mono-num">
                  {formatInt(dataset.rowCount)} {t.rowsShort} · {dataset.columnCount} {t.colsShort}
                </div>
              </div>
              <FileSpreadsheet className="w-4 h-4 text-[#0D9488] shrink-0" />
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-dashed border-[#CBD5E1] bg-white text-xs font-medium text-[#334155] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.sidebar.uploadNew}</span>
              </button>
              <button
                type="button"
                disabled={loadingBenchmark}
                onClick={onLoadBenchmark}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#D1D5DB] bg-white text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC] disabled:opacity-50"
              >
                {loadingBenchmark ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#0D9488]" />
                )}
                <span>
                  {loadingBenchmark ? t.sidebar.loadingBenchmark : t.sidebar.loadBenchmark}
                </span>
              </button>
            </div>
          )}
        </section>

        {/* 2. Single Source of Truth for Feature Selection */}
        {dataset && (
          <section className="space-y-2.5 pt-3.5 border-t border-[#E2E8F0]">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setFeaturesExpanded((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#475569] hover:text-[#111827]"
              >
                {featuresExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
                <span>{t.sidebar.featuresTitle}</span>
                <span className="font-mono-num text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                  {selectedFeatures.length}
                </span>
              </button>

              {featuresExpanded && scoreColumns.length >= 2 && (
                <button
                  type="button"
                  onClick={() => onSelectFeaturesPreset('scores')}
                  className="text-[11px] font-medium text-[#2563EB] hover:underline"
                >
                  {t.sidebar.selectScoresPreset}
                </button>
              )}
            </div>

            {featuresExpanded && (
              <>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                  {primaryList.map((col) => {
                    const active = selectedFeatures.includes(col.name);
                    return (
                      <button
                        key={col.name}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onToggleFeature(col.name)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1D4ED8]'
                            : 'bg-white border-[#CBD5E1] text-[#64748B] hover:text-[#111827]'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        <span>{formatFeatureLabel(col.name)}</span>
                      </button>
                    );
                  })}
                </div>

                {extraList.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowOtherNumeric((v) => !v)}
                      className="text-[11px] text-[#64748B] hover:text-[#111827] inline-flex items-center gap-1"
                    >
                      {showOtherNumeric ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                      <span>
                        {showOtherNumeric ? t.sidebar.hideMoreCols : t.sidebar.showMoreCols} (+
                        {extraList.length})
                      </span>
                    </button>

                    {showOtherNumeric && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {extraList.map((col) => {
                          const active = selectedFeatures.includes(col.name);
                          return (
                            <button
                              key={col.name}
                              type="button"
                              aria-pressed={active}
                              onClick={() => onToggleFeature(col.name)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                                active
                                  ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1D4ED8]'
                                  : 'bg-white border-[#CBD5E1] text-[#64748B] hover:text-[#111827]'
                              }`}
                            >
                              {active && <Check className="w-3 h-3" />}
                              <span>{col.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {!hasMinFeatures && (
                  <div className="flex items-center gap-1.5 text-xs text-[#DC2626] pt-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.sidebar.minFeaturesError}</span>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* 3. K-Means Parameters */}
        <section className="space-y-3.5 pt-3.5 border-t border-[#E2E8F0]">
          <div className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
            {t.sidebar.kmeansTitle}
          </div>

          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[#E2E8F0]">
            <button
              type="button"
              onClick={() => onConfigChange({ kMode: 'fixed' })}
              className={`px-2 py-1.5 text-xs font-medium rounded transition-colors ${
                config.kMode === 'fixed'
                  ? 'bg-white text-[#111827]'
                  : 'text-[#475569] hover:text-[#111827]'
              }`}
            >
              {t.sidebar.kModeFixed}
            </button>
            <button
              type="button"
              onClick={() => onConfigChange({ kMode: 'range' })}
              className={`px-2 py-1.5 text-xs font-medium rounded transition-colors ${
                config.kMode === 'range'
                  ? 'bg-white text-[#111827]'
                  : 'text-[#475569] hover:text-[#111827]'
              }`}
            >
              {t.sidebar.kModeRange}
            </button>
          </div>

          {config.kMode === 'fixed' ? (
            <div className="space-y-1.5 bg-white border border-[#E2E8F0] rounded-md p-3">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="k-slider" className="text-[#334155] font-medium">
                  {t.sidebar.clustersK}
                </label>
                <span className="font-mono-num font-semibold text-[#1D4ED8] bg-[#EFF6FF] px-2 py-0.5 rounded">
                  K = {config.k}
                </span>
              </div>
              <input
                id="k-slider"
                type="range"
                min={2}
                max={maxAllowedK}
                value={config.k}
                onChange={(e) => onConfigChange({ k: Number(e.target.value) })}
                className="w-full accent-[#2563EB] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono-num text-[#64748B]">
                <span>2</span>
                <span>{Math.round((2 + maxAllowedK) / 2)}</span>
                <span>{maxAllowedK}</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="k-min" className="block text-[11px] text-[#475569] mb-1">
                  {t.sidebar.rangeFrom}
                </label>
                <input
                  id="k-min"
                  type="number"
                  min={2}
                  max={Math.max(2, config.kMax - 1)}
                  value={config.kMin}
                  onChange={(e) => {
                    const val = Math.max(2, Math.min(9, Number(e.target.value) || 2));
                    onConfigChange({ kMin: val, kMax: Math.max(val + 1, config.kMax) });
                  }}
                  className="w-full font-mono-num text-xs px-2.5 py-1.5 rounded-md border border-[#CBD5E1] bg-white"
                />
              </div>
              <div>
                <label htmlFor="k-max" className="block text-[11px] text-[#475569] mb-1">
                  {t.sidebar.rangeTo}
                </label>
                <input
                  id="k-max"
                  type="number"
                  min={config.kMin + 1}
                  max={maxAllowedK}
                  value={config.kMax}
                  onChange={(e) => {
                    const val = Math.max(
                      config.kMin + 1,
                      Math.min(maxAllowedK, Number(e.target.value) || 10)
                    );
                    onConfigChange({ kMax: val });
                  }}
                  className="w-full font-mono-num text-xs px-2.5 py-1.5 rounded-md border border-[#CBD5E1] bg-white"
                />
              </div>
            </div>
          )}

          <label className="flex items-start gap-2 text-xs text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={config.standardize}
              onChange={(e) => onConfigChange({ standardize: e.target.checked })}
              className="mt-0.5 rounded border-[#CBD5E1] accent-[#2563EB]"
            />
            <span>
              <span className="block font-medium text-[#111827]">{t.sidebar.standardizeLabel}</span>
              <span className="block text-[11px] text-[#64748B] mt-0.5 leading-snug">
                {t.sidebar.standardizeHint}
              </span>
            </span>
          </label>

          {/* Advanced collapsed cleanly */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-[11px] font-medium text-[#64748B] hover:text-[#111827] inline-flex items-center gap-1"
            >
              {showAdvanced ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <span>{t.sidebar.advancedToggle}</span>
            </button>

            {showAdvanced && (
              <div className="mt-2.5 p-3 rounded-md bg-white border border-[#E2E8F0] space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#475569]">{t.sidebar.initMethod}</span>
                  <select
                    value={config.initMethod}
                    onChange={(e) =>
                      onConfigChange({ initMethod: e.target.value as 'kmeans++' | 'random' })
                    }
                    className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs"
                  >
                    <option value="kmeans++">{t.sidebar.kmeansPlusPlus}</option>
                    <option value="random">{t.sidebar.randomInit}</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#475569]">{t.sidebar.missingLabel}</span>
                  <select
                    value={config.missingStrategy}
                    onChange={(e) =>
                      onConfigChange({ missingStrategy: e.target.value as 'drop' | 'mean' })
                    }
                    className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs"
                  >
                    <option value="drop">{t.sidebar.missingDrop}</option>
                    <option value="mean">{t.sidebar.missingMean}</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#475569]">{t.sidebar.delimiter}</span>
                  <select
                    value={delimiterChoice}
                    onChange={(e) =>
                      onDelimiterChange(e.target.value as 'auto' | ',' | ';' | '\t')
                    }
                    className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs"
                  >
                    <option value="auto">{t.sidebar.autoDetected}</option>
                    <option value=",">Comma (,)</option>
                    <option value=";">Semicolon (;)</option>
                    <option value={'\t'}>Tab</option>
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <div>
                    <label className="block text-[10px] text-[#64748B] mb-0.5">
                      {t.sidebar.rerunsLabel}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={config.nInit}
                      onChange={(e) =>
                        onConfigChange({
                          nInit: Math.max(1, Math.min(30, Number(e.target.value) || 10)),
                        })
                      }
                      className="w-full font-mono-num text-xs px-2 py-1 rounded border border-[#CBD5E1]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#64748B] mb-0.5">
                      {t.sidebar.maxIterLabel}
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={1000}
                      step={50}
                      value={config.maxIterations}
                      onChange={(e) =>
                        onConfigChange({
                          maxIterations: Math.max(10, Math.min(1000, Number(e.target.value) || 300)),
                        })
                      }
                      className="w-full font-mono-num text-xs px-2 py-1 rounded border border-[#CBD5E1]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#64748B] mb-0.5">
                      {t.sidebar.seedLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={config.seed}
                      onChange={(e) =>
                        onConfigChange({ seed: Math.max(0, Number(e.target.value) || 42) })
                      }
                      className="w-full font-mono-num text-xs px-2 py-1 rounded border border-[#CBD5E1]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Clear Pre-Run Summary + Primary Action */}
      <div className="p-4 bg-white border-t border-[#E2E8F0] shrink-0 space-y-2">
        <div
          className="text-[11px] font-mono-num text-[#475569] leading-snug"
          title={summaryLine}
        >
          <span className="font-sans font-medium text-[#111827]">{t.sidebar.configSummaryLabel}:</span>{' '}
          {summaryLine}
        </div>
        <button
          type="button"
          disabled={!dataset || !hasMinFeatures || isComputing}
          onClick={onRunAction}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          {isComputing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{progressText || t.sidebar.running}</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>
                {config.kMode === 'range' ? t.sidebar.runSweepAndKMeans : t.sidebar.runKMeans}
              </span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
