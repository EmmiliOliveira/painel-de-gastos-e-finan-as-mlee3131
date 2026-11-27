import { BarChart3, CreditCard, Plus, Wallet } from 'lucide-react';
import { ActiveTab } from '../types/finance';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenAddModal: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; mobileLabel: string; icon: typeof Wallet }[] = [
  { id: 'fluxo', label: 'Fluxo Quinzenal', mobileLabel: 'Fluxo', icon: Wallet },
  { id: 'dividas', label: 'Dívidas & PicPay', mobileLabel: 'Dívidas', icon: CreditCard },
  { id: 'projecao', label: 'Projeção 2027', mobileLabel: '2027', icon: BarChart3 },
];

export function TopBar({ activeTab, onSelectTab, onOpenAddModal }: TopBarProps) {
  return (
    <>
      {/* Desktop & Mobile Compact Top Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('fluxo')}
            className="shrink-0 whitespace-nowrap text-left text-lg font-bold tracking-tight text-slate-50 transition-colors hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md"
          >
            FinFluxo
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Tabs */}
          <nav
            role="tablist"
            aria-label="Seções principais"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectTab(item.id)}
                  className={`relative flex h-14 items-center whitespace-nowrap shrink-0 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    isActive
                      ? 'text-slate-50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              <span className="hidden sm:inline">Novo Lançamento</span>
              <span className="sm:hidden">Lançar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation Bar */}
      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-900/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${
                  isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenAddModal}
            aria-label="Adicionar novo lançamento"
            className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-emerald-400 transition-colors hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
          >
            <Plus className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              Lançar
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
