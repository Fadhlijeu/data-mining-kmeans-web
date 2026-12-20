import React from 'react';
import { ChevronRight, Layers, PanelLeft } from 'lucide-react';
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
  result: ClusteringResult | null;
  onToggleMobileSidebar: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  t,
  lang,
  onToggleLang,
  activeTab,
  onTabChange,
  dataset,
  result,
  onToggleMobileSidebar,
}) => {
  const tabs: Array<{ id: ActiveTab; label: string; disabled?: boolean }> = [
    { id: 'data', label: t.tabs.data },
    { id: 'optimalK', label: t.tabs.optimalK, disabled: !dataset },
    { id: 'results', label: t.tabs.results, disabled: !dataset },
    { id: 'members', label: t.tabs.members, disabled: !result },
  ];

  return (
    <header className="skeuo-header shrink-0 relative z-20">
      <div className="px-4 lg:px-6 h-15 flex items-center justify-between gap-4">
        {/* Left: Tactile Lab Emblem & Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="lg:hidden skeuo-btn inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#464036]"
            aria-label="Toggle sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          <div
            className="w-9 h-9 rounded-xl skeuo-btn-primary flex items-center justify-center shrink-0 pointer-events-none"
            aria-hidden="true"
          >
            <Layers className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-[#1F242D] truncate leading-tight tracking-tight">
              {t.appTitle}
            </h1>
            <p className="text-[11px] text-[#534D42] truncate leading-tight hidden sm:block">
              {t.appSubtitle}
            </p>
          </div>
        </div>

        {/* Center: Carved Hardware Segmented Workflow Track */}
        <nav
          className="hidden md:flex items-center gap-1 skeuo-well rounded-xl p-1"
          role="tablist"
          aria-label="Analysis steps"
        >
          {tabs.map((tab, idx) => {
            const isActive = activeTab === tab.id;
            return (
              <React.Fragment key={tab.id}>
                {idx > 0 && <ChevronRight className="w-3 h-3 text-[#9C927E] shrink-0" />}
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  disabled={tab.disabled}
                  onClick={() => onTabChange(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                    isActive
                      ? 'skeuo-tab-active font-bold text-[#163C8C]'
                      : 'text-[#464036] font-medium hover:text-[#1F242D]'
                  } disabled:opacity-45 disabled:cursor-not-allowed`}
                >
                  {tab.label}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Right: Tactile Rocker Switch (ID / EN) */}
        <div className="inline-flex rounded-xl skeuo-well p-1 shrink-0 gap-0.5">
          <button
            type="button"
            onClick={() => onToggleLang('id')}
            className={`px-2.5 py-1 text-xs rounded-lg transition-all ${
              lang === 'id'
                ? 'skeuo-tab-active font-bold text-[#1F242D]'
                : 'text-[#534D42] font-medium hover:text-[#1F242D]'
            }`}
          >
            ID
          </button>
          <button
            type="button"
            onClick={() => onToggleLang('en')}
            className={`px-2.5 py-1 text-xs rounded-lg transition-all ${
              lang === 'en'
                ? 'skeuo-tab-active font-bold text-[#1F242D]'
                : 'text-[#534D42] font-medium hover:text-[#1F242D]'
            }`}
          >
            EN
          </button>
        </div>
      </div>

      {/* Mobile step bar */}
      <nav
        className="md:hidden px-3 py-2 flex items-center gap-1.5 overflow-x-auto border-t border-[#D5CCBA] bg-[#EFE9DC]"
        role="tablist"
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
              className={`px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap transition-all ${
                isActive
                  ? 'skeuo-tab-active font-bold text-[#163C8C]'
                  : 'skeuo-pill font-medium'
              } disabled:opacity-45`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
