import React from 'react';
import { Download, Layers, PanelLeft, Sparkles } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { ClusteringResult, Language, ParsedDataset } from '../types/clustering';

export type ActiveTab = 'data' | 'optimalK' | 'results' | 'members';

interface HeaderBarProps {
  t: TranslationStrings;
  lang: Language;
  onToggleLang: (lang: Language) => void;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  dataset: ParsedDataset | null;
  selectedFeatureCount: number;
  result: ClusteringResult | null;
  onQuickExportCsv: () => void;
  onToggleMobileSidebar: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  t,
  lang,
  onToggleLang,
  activeTab,
  onTabChange,
  dataset,
  selectedFeatureCount,
  result,
  onQuickExportCsv,
  onToggleMobileSidebar,
}) => {
  const tabs: Array<{ id: ActiveTab; label: string; disabled?: boolean }> = [
    { id: 'data', label: t.tabs.data },
    { id: 'optimalK', label: t.tabs.optimalK, disabled: !dataset },
    { id: 'results', label: t.tabs.results, disabled: !dataset },
    { id: 'members', label: t.tabs.members, disabled: !result },
  ];

  return (
    <header className="bg-white border-b border-[#DDE3EA] shrink-0">
      <div className="px-4 lg:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            aria-label="Toggle configuration sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-[#162447] text-white flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-[#0F172A] truncate leading-tight">
                {t.appTitle}
              </h1>
              <p className="text-xs text-[#64748B] truncate leading-tight hidden sm:block">
                {t.appSubtitle}
              </p>
            </div>
          </div>

          {dataset ? (
            <div className="hidden xl:flex items-center gap-2 ml-3 px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-[#DDE3EA] text-xs text-[#334155] font-mono-num">
              <span className="font-semibold text-[#0F172A] truncate max-w-[180px]">
                {dataset.fileName}
              </span>
              <span className="text-[#94A3B8]">·</span>
              <span>
                {dataset.rowCount.toLocaleString('en-US')} {t.rowsShort}
              </span>
              <span className="text-[#94A3B8]">·</span>
              <span>
                {selectedFeatureCount} {t.featuresShort}
              </span>
            </div>
          ) : (
            <div className="hidden xl:flex items-center gap-1.5 ml-3 px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-[#DDE3EA] text-xs text-[#64748B]">
              <span>{t.noDatasetLoaded}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {result && (
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E40AF] font-mono-num">
              <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>K = {result.config.k}</span>
              <span className="text-[#93C5FD]">|</span>
              <span>Sil {result.silhouetteScore.toFixed(3)}</span>
            </div>
          )}

          <div
            className="inline-flex rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-0.5"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => onToggleLang('id')}
              className={`px-2 py-1 text-xs font-semibold rounded transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                lang === 'id'
                  ? 'bg-[#162447] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => onToggleLang('en')}
              className={`px-2 py-1 text-xs font-semibold rounded transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                lang === 'en'
                  ? 'bg-[#162447] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            disabled={!result}
            onClick={onQuickExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border border-[#162447] bg-[#162447] text-white hover:bg-[#1E3363] disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CSV</span>
          </button>
        </div>
      </div>

      <nav
        className="px-4 lg:px-6 flex items-center gap-1 overflow-x-auto border-t border-[#F1F5F9] bg-white"
        role="tablist"
        aria-label="Analysis pipeline stages"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={tab.disabled}
              onClick={() => onTabChange(tab.id)}
              className={`relative px-3.5 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                isActive
                  ? 'border-[#1D4ED8] text-[#1D4ED8] font-semibold'
                  : 'border-transparent text-[#475569] hover:text-[#0F172A] hover:border-[#CBD5E1]'
              } disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
