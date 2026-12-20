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
    <header className="bg-white border-b border-[#E2E8F0] shrink-0">
      <div className="px-4 lg:px-6 h-14 flex items-center justify-between gap-4">
        {/* Left: Clean ClustVis Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]"
            aria-label="Toggle sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          <div
            className="w-8 h-8 rounded-md bg-[#2563EB] text-white flex items-center justify-center shrink-0 pointer-events-none"
            aria-hidden="true"
          >
            <Layers className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-[#111827] truncate leading-tight">
              {t.appTitle}
            </h1>
            <p className="text-[11px] text-[#64748B] truncate leading-tight hidden sm:block">
              {t.appSubtitle}
            </p>
          </div>
        </div>

        {/* Center: Clean ClustVis Horizontal Tabs */}
        <nav
          className="hidden md:flex items-center gap-1"
          role="tablist"
          aria-label="Analysis steps"
        >
          {tabs.map((tab, idx) => {
            const isActive = activeTab === tab.id;
            return (
              <React.Fragment key={tab.id}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1] shrink-0" />}
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  disabled={tab.disabled}
                  onClick={() => onTabChange(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                    isActive
                      ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold border border-[#BFDBFE]'
                      : 'text-[#475569] font-medium hover:text-[#111827] hover:bg-[#F8FAFC] border border-transparent'
                  } disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                  {tab.label}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Right: Flat Language Switch */}
        <div className="inline-flex rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleLang('id')}
            className={`px-2.5 py-1 text-xs rounded transition-colors ${
              lang === 'id'
                ? 'bg-white text-[#111827] font-semibold border border-[#E2E8F0]'
                : 'text-[#64748B] font-medium hover:text-[#111827] border border-transparent'
            }`}
          >
            ID
          </button>
          <button
            type="button"
            onClick={() => onToggleLang('en')}
            className={`px-2.5 py-1 text-xs rounded transition-colors ${
              lang === 'en'
                ? 'bg-white text-[#111827] font-semibold border border-[#E2E8F0]'
                : 'text-[#64748B] font-medium hover:text-[#111827] border border-transparent'
            }`}
          >
            EN
          </button>
        </div>
      </div>

      {/* Mobile step bar */}
      <nav
        className="md:hidden px-3 py-1.5 flex items-center gap-1 overflow-x-auto border-t border-[#E2E8F0] bg-white"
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
              className={`px-2.5 py-1 rounded-md text-[11px] whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold border border-[#BFDBFE]'
                  : 'text-[#475569] font-medium border border-transparent'
              } disabled:opacity-40`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
