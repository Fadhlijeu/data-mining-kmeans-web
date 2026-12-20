import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Database,
  FileSpreadsheet,
  Loader2,
  Play,
  SlidersHorizontal,
  Square,
  Upload,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { KMeansConfig, ParsedDataset } from '../types/clustering';

interface SidebarConfigProps {
  t: TranslationStrings;
  dataset: ParsedDataset | null;
  selectedFeatures: string[];
  onToggleFeature: (featureName: string) => void;
  onSelectFeaturesPreset: (preset: 'scores' | 'all' | 'clear') => void;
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
  const [openDataSection, setOpenDataSection] = useState(true);
  const [openFeaturesSection, setOpenFeaturesSection] = useState(true);
  const [openKmeansSection, setOpenKmeansSection] = useState(true);
  const [openAdvanced, setOpenAdvanced] = useState(false);

  const numericColumns =
    dataset?.columns.filter((c) => c.kind === 'numeric' || c.kind === 'identifier') ?? [];
  const hasMinFeatures = selectedFeatures.length >= 2;
  const maxAllowedK = dataset ? Math.max(2, Math.min(12, dataset.rowCount - 1)) : 12;

  return (
    <aside className="w-full lg:w-[316px] shrink-0 bg-[#F8FAFC] border-r border-[#DDE3EA] flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-y-auto divide-y divide-[#DDE3EA]">
        {/* Section 1: ClustVis Data Import */}
        <section className="p-4">
          <button
            type="button"
            onClick={() => setOpenDataSection((v) => !v)}
            className="w-full flex items-center justify-between text-left text-xs font-semibold uppercase tracking-wider text-[#334155] hover:text-[#0F172A]"
          >
            <span className="inline-flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-[#1D4ED8]" />
              {t.sidebar.dataSource}
            </span>
            {openDataSection ? (
              <ChevronDown className="w-4 h-4 text-[#64748B]" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#64748B]" />
            )}
          </button>

          {openDataSection && (
            <div className="mt-3 space-y-2.5">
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
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-dashed border-[#94A3B8] bg-white text-xs font-medium text-[#1E293B] hover:border-[#1D4ED8] hover:bg-[#EFF6FF] transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
              >
                <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>{t.sidebar.uploadTitle}</span>
              </button>

              <button
                type="button"
                disabled={loadingBenchmark}
                onClick={onLoadBenchmark}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-xs font-semibold text-[#162447] hover:bg-[#F1F5F9] disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
              >
                {loadingBenchmark ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1D4ED8]" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#0D9488]" />
                )}
                <span>
                  {loadingBenchmark ? t.sidebar.loadingBenchmark : t.sidebar.loadBenchmark}
                </span>
              </button>

              <div className="flex items-center justify-between gap-2 pt-1">
                <label htmlFor="delim-select" className="text-xs text-[#475569]">
                  {t.sidebar.delimiter}
                </label>
                <select
                  id="delim-select"
                  value={delimiterChoice}
                  onChange={(e) =>
                    onDelimiterChange(e.target.value as 'auto' | ',' | ';' | '\t')
                  }
                  className="text-xs rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                >
                  <option value="auto">{t.sidebar.autoDetected}</option>
                  <option value=",">Comma (,)</option>
                  <option value=";">Semicolon (;)</option>
                  <option value={'\t'}>Tab (\t)</option>
                </select>
              </div>
            </div>
          )}
        </section>

        {/* Section 2: Numeric Feature Selection */}
        <section className="p-4">
          <button
            type="button"
            onClick={() => setOpenFeaturesSection((v) => !v)}
            className="w-full flex items-center justify-between text-left text-xs font-semibold uppercase tracking-wider text-[#334155] hover:text-[#0F172A]"
          >
            <span className="inline-flex items-center gap-2">
              <CheckSquare className="w-3.5 h-3.5 text-[#1D4ED8]" />
              {t.sidebar.featureSelection}
            </span>
            <span className="inline-flex items-center gap-1.5">
              {dataset && (
                <span className="text-[11px] font-mono-num font-semibold text-[#1D4ED8] bg-[#EFF6FF] px-1.5 py-0.5 rounded">
                  {selectedFeatures.length}/{numericColumns.length}
                </span>
              )}
              {openFeaturesSection ? (
                <ChevronDown className="w-4 h-4 text-[#64748B]" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#64748B]" />
              )}
            </span>
          </button>

          {openFeaturesSection && (
            <div className="mt-3 space-y-2.5">
              {!dataset ? (
                <p className="text-xs text-[#64748B]">{t.noDatasetLoaded}</p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {dataset.columns.some((c) => c.isScoreColumn) && (
                      <button
                        type="button"
                        onClick={() => onSelectFeaturesPreset('scores')}
                        className="px-2 py-1 text-[11px] font-medium rounded border border-[#CBD5E1] bg-white text-[#1E293B] hover:bg-[#EFF6FF] hover:border-[#93C5FD]"
                      >
                        {t.sidebar.selectScoresPreset}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectFeaturesPreset('all')}
                      className="px-2 py-1 text-[11px] font-medium rounded border border-[#CBD5E1] bg-white text-[#1E293B] hover:bg-[#F1F5F9]"
                    >
                      {t.sidebar.selectAllNumeric}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectFeaturesPreset('clear')}
                      className="px-2 py-1 text-[11px] font-medium rounded border border-[#CBD5E1] bg-white text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
                    >
                      {t.sidebar.clearSelection}
                    </button>
                  </div>

                  <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                    {numericColumns.map((col) => {
                      const checked = selectedFeatures.includes(col.name);
                      const isId = col.kind === 'identifier';
                      return (
                        <label
                          key={col.name}
                          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#0F172A]'
                              : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleFeature(col.name)}
                              className="rounded border-[#94A3B8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                            />
                            <span className="truncate font-medium">{col.name}</span>
                          </span>
                          <span className="shrink-0 inline-flex items-center gap-1">
                            {isId ? (
                              <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E]">
                                ID
                              </span>
                            ) : (
                              <span className="text-[11px] font-mono-num text-[#64748B]">
                                {col.min !== undefined && col.max !== undefined
                                  ? `${Math.round(col.min)}–${Math.round(col.max)}`
                                  : ''}
                              </span>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  {!hasMinFeatures && (
                    <div className="flex items-start gap-2 p-2 rounded border border-[#FECACA] bg-[#FEF2F2] text-xs text-[#991B1B]">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{t.sidebar.minFeaturesError}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>

        {/* Section 3: Orange-style K-Means Parameters */}
        <section className="p-4">
          <button
            type="button"
            onClick={() => setOpenKmeansSection((v) => !v)}
            className="w-full flex items-center justify-between text-left text-xs font-semibold uppercase tracking-wider text-[#334155] hover:text-[#0F172A]"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1D4ED8]" />
              {t.sidebar.kmeansSettings}
            </span>
            {openKmeansSection ? (
              <ChevronDown className="w-4 h-4 text-[#64748B]" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#64748B]" />
            )}
          </button>

          {openKmeansSection && (
            <div className="mt-3 space-y-3.5">
              {/* Fixed vs Range K (Orange signature) */}
              <div>
                <div className="text-xs font-medium text-[#334155] mb-1.5">
                  {t.sidebar.kModeLabel}
                </div>
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => onConfigChange({ kMode: 'fixed' })}
                    className={`px-2 py-1.5 text-xs font-medium rounded transition-colors ${
                      config.kMode === 'fixed'
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {t.sidebar.kModeFixed}
                  </button>
                  <button
                    type="button"
                    onClick={() => onConfigChange({ kMode: 'range' })}
                    className={`px-2 py-1.5 text-xs font-medium rounded transition-colors ${
                      config.kMode === 'range'
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {t.sidebar.kModeRange}
                  </button>
                </div>
              </div>

              {config.kMode === 'fixed' ? (
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="k-slider" className="font-medium text-[#334155]">
                      {t.sidebar.clustersK}
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={maxAllowedK}
                      value={config.k}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) {
                          onConfigChange({
                            k: Math.max(2, Math.min(maxAllowedK, Math.round(val))),
                          });
                        }
                      }}
                      className="w-16 text-right font-mono-num text-xs font-semibold px-2 py-1 rounded border border-[#CBD5E1] bg-white"
                    />
                  </div>
                  <input
                    id="k-slider"
                    type="range"
                    min={2}
                    max={maxAllowedK}
                    value={config.k}
                    onChange={(e) => onConfigChange({ k: Number(e.target.value) })}
                    className="w-full accent-[#1D4ED8] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono-num text-[#64748B]">
                    <span>2</span>
                    <span>{Math.round((2 + maxAllowedK) / 2)}</span>
                    <span>{maxAllowedK}</span>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="k-min-input"
                      className="block text-[11px] font-medium text-[#475569] mb-1"
                    >
                      {t.sidebar.rangeFrom}
                    </label>
                    <input
                      id="k-min-input"
                      type="number"
                      min={2}
                      max={Math.max(2, config.kMax - 1)}
                      value={config.kMin}
                      onChange={(e) => {
                        const val = Math.max(2, Math.min(10, Number(e.target.value) || 2));
                        onConfigChange({
                          kMin: val,
                          kMax: Math.max(val + 1, config.kMax),
                        });
                      }}
                      className="w-full font-mono-num text-xs px-2.5 py-1.5 rounded border border-[#CBD5E1] bg-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="k-max-input"
                      className="block text-[11px] font-medium text-[#475569] mb-1"
                    >
                      {t.sidebar.rangeTo}
                    </label>
                    <input
                      id="k-max-input"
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
                      className="w-full font-mono-num text-xs px-2.5 py-1.5 rounded border border-[#CBD5E1] bg-white"
                    />
                  </div>
                </div>
              )}

              {/* Initialization */}
              <div>
                <div className="text-xs font-medium text-[#334155] mb-1.5">
                  {t.sidebar.initMethod}
                </div>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs text-[#1E293B] cursor-pointer">
                    <input
                      type="radio"
                      name="initMethod"
                      checked={config.initMethod === 'kmeans++'}
                      onChange={() => onConfigChange({ initMethod: 'kmeans++' })}
                      className="text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <span>{t.sidebar.kmeansPlusPlus}</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-[#1E293B] cursor-pointer">
                    <input
                      type="radio"
                      name="initMethod"
                      checked={config.initMethod === 'random'}
                      onChange={() => onConfigChange({ initMethod: 'random' })}
                      className="text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <span>{t.sidebar.randomInit}</span>
                  </label>
                </div>
              </div>

              {/* Preprocessing */}
              <div className="pt-1 border-t border-[#E2E8F0]">
                <div className="text-xs font-medium text-[#334155] mb-2">
                  {t.sidebar.preprocessing}
                </div>
                <label className="flex items-start gap-2 text-xs text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.standardize}
                    onChange={(e) => onConfigChange({ standardize: e.target.checked })}
                    className="mt-0.5 rounded border-[#94A3B8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <span>
                    <span className="font-medium block">{t.sidebar.standardizeLabel}</span>
                    <span className="text-[11px] text-[#64748B] block mt-0.5">
                      {t.sidebar.standardizeHint}
                    </span>
                  </span>
                </label>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <label htmlFor="missing-strat" className="text-xs text-[#475569]">
                    {t.sidebar.missingLabel}
                  </label>
                  <select
                    id="missing-strat"
                    value={config.missingStrategy}
                    onChange={(e) =>
                      onConfigChange({ missingStrategy: e.target.value as 'drop' | 'mean' })
                    }
                    className="text-xs rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[#0F172A]"
                  >
                    <option value="drop">{t.sidebar.missingDrop}</option>
                    <option value="mean">{t.sidebar.missingMean}</option>
                  </select>
                </div>
              </div>

              {/* Advanced Orange Controls (Re-runs, Max Iter, Seed) */}
              <div className="pt-1 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setOpenAdvanced((v) => !v)}
                  className="text-xs font-medium text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-1"
                >
                  {openAdvanced ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {t.sidebar.rerunsLabel}: <span className="font-mono-num">{config.nInit}</span> ·
                    Iter: <span className="font-mono-num">{config.maxIterations}</span>
                  </span>
                </button>

                {openAdvanced && (
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    <div>
                      <label
                        htmlFor="ninit-input"
                        className="block text-[11px] text-[#475569] mb-1 truncate"
                        title={t.sidebar.rerunsLabel}
                      >
                        Re-runs
                      </label>
                      <input
                        id="ninit-input"
                        type="number"
                        min={1}
                        max={30}
                        value={config.nInit}
                        onChange={(e) =>
                          onConfigChange({
                            nInit: Math.max(1, Math.min(30, Number(e.target.value) || 10)),
                          })
                        }
                        className="w-full font-mono-num text-xs px-2 py-1 rounded border border-[#CBD5E1] bg-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="maxiter-input"
                        className="block text-[11px] text-[#475569] mb-1 truncate"
                        title={t.sidebar.maxIterLabel}
                      >
                        Max Iter
                      </label>
                      <input
                        id="maxiter-input"
                        type="number"
                        min={10}
                        max={1000}
                        step={50}
                        value={config.maxIterations}
                        onChange={(e) =>
                          onConfigChange({
                            maxIterations: Math.max(
                              10,
                              Math.min(1000, Number(e.target.value) || 300)
                            ),
                          })
                        }
                        className="w-full font-mono-num text-xs px-2 py-1 rounded border border-[#CBD5E1] bg-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="seed-input"
                        className="block text-[11px] text-[#475569] mb-1 truncate"
                        title={t.sidebar.seedLabel}
                      >
                        Seed
                      </label>
                      <input
                        id="seed-input"
                        type="number"
                        min={0}
                        max={999999}
                        value={config.seed}
                        onChange={(e) =>
                          onConfigChange({ seed: Math.max(0, Number(e.target.value) || 42) })
                        }
                        className="w-full font-mono-num text-xs px-2 py-1 rounded border border-[#CBD5E1] bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Sticky Run Action Footer */}
      <div className="p-4 bg-white border-t border-[#DDE3EA] shrink-0">
        <button
          type="button"
          disabled={!dataset || !hasMinFeatures || isComputing}
          onClick={onRunAction}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-45 disabled:cursor-not-allowed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
        >
          {isComputing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{progressText || t.sidebar.running}</span>
            </>
          ) : (
            <>
              {config.kMode === 'range' ? (
                <Square className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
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
