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
    <aside className="w-full lg:w-[298px] shrink-0 bg-gradient-to-b from-[#F4EFE4] to-[#E8E1D2] border-r border-[#C8BFA9] flex flex-col h-full overflow-hidden shadow-[inset_-1px_0_0_rgba(255,255,255,0.55)]">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* 1. Dataset Source */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#534D42]">
              {t.sidebar.datasetLabel}
            </span>
            {dataset && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-semibold text-[#1B449E] hover:underline"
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
            <div className="rounded-xl skeuo-card-soft px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#1F242D] truncate">
                  {dataset.fileName}
                </div>
                <div className="text-[11px] text-[#534D42] font-mono-num">
                  {formatInt(dataset.rowCount)} {t.rowsShort} · {dataset.columnCount} {t.colsShort}
                </div>
              </div>
              <div className="w-7 h-7 rounded-lg skeuo-well-light flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4 text-[#0D7A67]" />
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full skeuo-btn flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#3C372E]"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.sidebar.uploadNew}</span>
              </button>
              <button
                type="button"
                disabled={loadingBenchmark}
                onClick={onLoadBenchmark}
                className="w-full skeuo-btn flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[#1F242D] disabled:opacity-50"
              >
                {loadingBenchmark ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1B449E]" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#0D7A67]" />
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
          <section className="space-y-2.5 pt-3.5 border-t border-[#CFC6B4] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setFeaturesExpanded((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#534D42] hover:text-[#1F242D]"
              >
                {featuresExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
                <span>{t.sidebar.featuresTitle}</span>
                <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded-md skeuo-well-light text-[#163C8C]">
                  {selectedFeatures.length}
                </span>
              </button>

              {featuresExpanded && scoreColumns.length >= 2 && (
                <button
                  type="button"
                  onClick={() => onSelectFeaturesPreset('scores')}
                  className="text-[11px] font-semibold text-[#1B449E] hover:underline"
                >
                  {t.sidebar.selectScoresPreset}
                </button>
              )}
            </div>

            {featuresExpanded && (
              <>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1.5 rounded-xl skeuo-well-light">
                  {primaryList.map((col) => {
                    const active = selectedFeatures.includes(col.name);
                    return (
                      <button
                        key={col.name}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onToggleFeature(col.name)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          active ? 'skeuo-pill-active' : 'skeuo-pill'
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
                      className="text-[11px] font-medium text-[#534D42] hover:text-[#1F242D] inline-flex items-center gap-1"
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
                      <div className="mt-2 flex flex-wrap gap-1.5 p-1.5 rounded-xl skeuo-well-light">
                        {extraList.map((col) => {
                          const active = selectedFeatures.includes(col.name);
                          return (
                            <button
                              key={col.name}
                              type="button"
                              aria-pressed={active}
                              onClick={() => onToggleFeature(col.name)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                                active ? 'skeuo-pill-active' : 'skeuo-pill'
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
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] pt-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.sidebar.minFeaturesError}</span>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* 3. K-Means Parameters */}
        <section className="space-y-3.5 pt-3.5 border-t border-[#CFC6B4] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#534D42]">
            {t.sidebar.kmeansTitle}
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl skeuo-well">
            <button
              type="button"
              onClick={() => onConfigChange({ kMode: 'fixed' })}
              className={`px-2 py-1.5 text-xs rounded-lg transition-all ${
                config.kMode === 'fixed'
                  ? 'skeuo-tab-active font-bold text-[#1F242D]'
                  : 'text-[#534D42] font-medium hover:text-[#1F242D]'
              }`}
            >
              {t.sidebar.kModeFixed}
            </button>
            <button
              type="button"
              onClick={() => onConfigChange({ kMode: 'range' })}
              className={`px-2 py-1.5 text-xs rounded-lg transition-all ${
                config.kMode === 'range'
                  ? 'skeuo-tab-active font-bold text-[#1F242D]'
                  : 'text-[#534D42] font-medium hover:text-[#1F242D]'
              }`}
            >
              {t.sidebar.kModeRange}
            </button>
          </div>

          {config.kMode === 'fixed' ? (
            <div className="space-y-2 skeuo-card-soft rounded-xl p-3">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="k-slider" className="text-[#3C372E] font-semibold">
                  {t.sidebar.clustersK}
                </label>
                <span className="font-mono-num font-bold text-[#163C8C] skeuo-well-light px-2 py-0.5 rounded-md">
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
                className="w-full skeuo-slider cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono-num font-semibold text-[#6E6759]">
                <span>2</span>
                <span>{Math.round((2 + maxAllowedK) / 2)}</span>
                <span>{maxAllowedK}</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 skeuo-card-soft rounded-xl p-3">
              <div>
                <label htmlFor="k-min" className="block text-[11px] font-semibold text-[#534D42] mb-1">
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
                  className="w-full font-mono-num text-xs font-semibold px-2.5 py-1.5 rounded-lg skeuo-input"
                />
              </div>
              <div>
                <label htmlFor="k-max" className="block text-[11px] font-semibold text-[#534D42] mb-1">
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
                  className="w-full font-mono-num text-xs font-semibold px-2.5 py-1.5 rounded-lg skeuo-input"
                />
              </div>
            </div>
          )}

          <label className="flex items-start gap-2.5 text-xs text-[#3C372E] cursor-pointer skeuo-card-soft rounded-xl p-2.5">
            <input
              type="checkbox"
              checked={config.standardize}
              onChange={(e) => onConfigChange({ standardize: e.target.checked })}
              className="mt-0.5 rounded border-[#B7AD99] text-[#1B449E] accent-[#1B449E]"
            />
            <span>
              <span className="block font-semibold text-[#1F242D]">{t.sidebar.standardizeLabel}</span>
              <span className="block text-[11px] text-[#534D42] mt-0.5 leading-snug">
                {t.sidebar.standardizeHint}
              </span>
            </span>
          </label>

          {/* Advanced collapsed cleanly */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-[11px] font-semibold text-[#534D42] hover:text-[#1F242D] inline-flex items-center gap-1"
            >
              {showAdvanced ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <span>{t.sidebar.advancedToggle}</span>
            </button>

            {showAdvanced && (
              <div className="mt-2.5 p-3 rounded-xl skeuo-card-soft space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#534D42] font-medium">{t.sidebar.initMethod}</span>
                  <select
                    value={config.initMethod}
                    onChange={(e) =>
                      onConfigChange({ initMethod: e.target.value as 'kmeans++' | 'random' })
                    }
                    className="rounded-lg skeuo-input px-2 py-1 text-xs font-medium"
                  >
                    <option value="kmeans++">{t.sidebar.kmeansPlusPlus}</option>
                    <option value="random">{t.sidebar.randomInit}</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#534D42] font-medium">{t.sidebar.missingLabel}</span>
                  <select
                    value={config.missingStrategy}
                    onChange={(e) =>
                      onConfigChange({ missingStrategy: e.target.value as 'drop' | 'mean' })
                    }
                    className="rounded-lg skeuo-input px-2 py-1 text-xs font-medium"
                  >
                    <option value="drop">{t.sidebar.missingDrop}</option>
                    <option value="mean">{t.sidebar.missingMean}</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#534D42] font-medium">{t.sidebar.delimiter}</span>
                  <select
                    value={delimiterChoice}
                    onChange={(e) =>
                      onDelimiterChange(e.target.value as 'auto' | ',' | ';' | '\t')
                    }
                    className="rounded-lg skeuo-input px-2 py-1 text-xs font-medium"
                  >
                    <option value="auto">{t.sidebar.autoDetected}</option>
                    <option value=",">Comma (,)</option>
                    <option value=";">Semicolon (;)</option>
                    <option value={'\t'}>Tab</option>
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <div>
                    <label className="block text-[10px] font-semibold text-[#534D42] mb-0.5">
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
                      className="w-full font-mono-num text-xs px-2 py-1 rounded-lg skeuo-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#534D42] mb-0.5">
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
                      className="w-full font-mono-num text-xs px-2 py-1 rounded-lg skeuo-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#534D42] mb-0.5">
                      {t.sidebar.seedLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={config.seed}
                      onChange={(e) =>
                        onConfigChange({ seed: Math.max(0, Number(e.target.value) || 42) })
                      }
                      className="w-full font-mono-num text-xs px-2 py-1 rounded-lg skeuo-input"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Clear Pre-Run Summary + Primary Tactile Action */}
      <div className="p-4 bg-gradient-to-b from-[#FAF8F2] to-[#ECE6D8] border-t border-[#C8BFA9] shrink-0 space-y-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
        <div
          className="text-[11px] font-mono-num text-[#534D42] leading-snug skeuo-well-light rounded-lg px-2.5 py-1.5"
          title={summaryLine}
        >
          <span className="font-sans font-semibold text-[#1F242D]">{t.sidebar.configSummaryLabel}:</span>{' '}
          {summaryLine}
        </div>
        <button
          type="button"
          disabled={!dataset || !hasMinFeatures || isComputing}
          onClick={onRunAction}
          className="w-full skeuo-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold disabled:opacity-45 disabled:cursor-not-allowed"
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
