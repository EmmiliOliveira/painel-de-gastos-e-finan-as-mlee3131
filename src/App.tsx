import { useEffect, useMemo, useState } from 'react';
import { AddTransactionModal } from './components/AddTransactionModal';
import { CashFlowTab } from './components/CashFlowTab';
import { DebtsTab } from './components/DebtsTab';
import { ProjectionTab } from './components/ProjectionTab';
import { TopBar } from './components/TopBar';
import { createInitialState } from './data/initialData';
import {
  ActiveTab,
  AppState,
  ExpenseCategory,
  ExpenseItem,
  Fortnight,
  MonthKey,
  PicPaySimulationConfig,
} from './types/finance';
import {
  calculateMonthlySummary,
  calculateThirteenthSummary,
  generateProjection2027,
  loadAppState,
  saveAppState,
  simulatePicPayAmortization,
} from './utils/finance';

function formatShortDateBR(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('fluxo');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);

  // Persist every change automatically to localStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Allow exiting Focus Mode with Escape when modal is not open
  useEffect(() => {
    if (!isFocusMode || isAddModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          setIsFocusMode(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFocusMode, isAddModalOpen]);

  const handleSelectTab = (tab: ActiveTab) => {
    if (tab !== 'fluxo') {
      setIsFocusMode(false);
    }
    setActiveTab(tab);
  };

  const activeExpenses = state.expensesByMonth[state.activeMonth] ?? [];

  const monthlySummary = useMemo(
    () =>
      calculateMonthlySummary(
        activeExpenses,
        state.incomes.q1,
        state.incomes.q2,
      ),
    [activeExpenses, state.incomes.q1, state.incomes.q2],
  );

  const thirteenthSummary = useMemo(
    () => calculateThirteenthSummary(state.thirteenthItems),
    [state.thirteenthItems],
  );

  const picPay1Debt = state.debts.find((d) => d.id === 'debt-picpay-1');
  const picPay2Debt = state.debts.find((d) => d.id === 'debt-picpay-2');

  const picPayResult = useMemo(
    () =>
      simulatePicPayAmortization(
        state.picPaySim,
        picPay1Debt?.paidInstallments ?? 0,
        picPay2Debt?.paidInstallments ?? 0,
      ),
    [state.picPaySim, picPay1Debt?.paidInstallments, picPay2Debt?.paidInstallments],
  );

  const projection = useMemo(
    () =>
      generateProjection2027(
        state.picPaySim.appliedToProjection,
        picPayResult,
      ),
    [state.picPaySim.appliedToProjection, picPayResult],
  );

  const handleSelectMonth = (month: MonthKey) => {
    setState((prev) => ({ ...prev, activeMonth: month }));
  };

  const handleToggleExpensePaid = (id: string) => {
    setState((prev) => {
      const list = prev.expensesByMonth[prev.activeMonth] ?? [];
      return {
        ...prev,
        expensesByMonth: {
          ...prev.expensesByMonth,
          [prev.activeMonth]: list.map((item) =>
            item.id === id ? { ...item, paid: !item.paid } : item,
          ),
        },
      };
    });
  };

  const handleUpdateExpenseAmount = (id: string, newAmount: number) => {
    setState((prev) => {
      const list = prev.expensesByMonth[prev.activeMonth] ?? [];
      return {
        ...prev,
        expensesByMonth: {
          ...prev.expensesByMonth,
          [prev.activeMonth]: list.map((item) =>
            item.id === id ? { ...item, amount: newAmount } : item,
          ),
        },
      };
    });
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => {
      const list = prev.expensesByMonth[prev.activeMonth] ?? [];
      return {
        ...prev,
        expensesByMonth: {
          ...prev.expensesByMonth,
          [prev.activeMonth]: list.filter((item) => item.id !== id),
        },
      };
    });
  };

  const handleAddExpense = (payload: {
    title: string;
    amount: number;
    category: ExpenseCategory;
    fortnight: Fortnight;
    date: string;
    paid: boolean;
    note?: string;
  }) => {
    const newItem: ExpenseItem = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: payload.title,
      amount: payload.amount,
      category: payload.category,
      fortnight: payload.fortnight,
      dueLabel: `Dia ${formatShortDateBR(payload.date)}`,
      note: payload.note,
      paid: payload.paid,
      isCustom: true,
      date: payload.date,
    };

    setState((prev) => {
      const list = prev.expensesByMonth[prev.activeMonth] ?? [];
      return {
        ...prev,
        expensesByMonth: {
          ...prev.expensesByMonth,
          [prev.activeMonth]: [newItem, ...list],
        },
      };
    });

    setActiveTab('fluxo');
  };

  const handleToggleThirteenthCompleted = (id: string) => {
    setState((prev) => ({
      ...prev,
      thirteenthItems: prev.thirteenthItems.map((entry) =>
        entry.id === id ? { ...entry, completed: !entry.completed } : entry,
      ),
    }));
  };

  const handleAdjustDebtPaid = (id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.map((debt) => {
        if (debt.id !== id) return debt;
        if (debt.id === 'debt-ml') {
          return {
            ...debt,
            remainingNominal: delta > 0 ? 0 : 84.18,
          };
        }
        const nextPaid = Math.max(
          0,
          Math.min(debt.totalInstallments, debt.paidInstallments + delta),
        );
        return { ...debt, paidInstallments: nextPaid };
      }),
    }));
  };

  const handleUpdatePicPaySim = (patch: Partial<PicPaySimulationConfig>) => {
    setState((prev) => ({
      ...prev,
      picPaySim: { ...prev.picPaySim, ...patch },
    }));
  };

  const handleGoToPicPayWithThirteenth = () => {
    setIsFocusMode(false);
    setState((prev) => ({
      ...prev,
      picPaySim: {
        ...prev.picPaySim,
        target: 'picpay1',
        contribution: thirteenthSummary.netExtraordinarySurplus,
      },
    }));
    setActiveTab('dividas');
  };

  const handleResetAllData = () => {
    setState(createInitialState());
  };

  const showFocusChrome = isFocusMode && activeTab === 'fluxo';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {!showFocusChrome && (
        <TopBar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onOpenAddModal={() => setIsAddModalOpen(true)}
        />
      )}

      <main
        className={`mx-auto max-w-6xl px-4 sm:px-6 ${
          showFocusChrome ? 'pb-10 pt-4 sm:pt-6' : 'pb-28 pt-6 md:pb-12'
        }`}
      >
        {activeTab === 'fluxo' && (
          <CashFlowTab
            activeMonth={state.activeMonth}
            onSelectMonth={handleSelectMonth}
            expenses={activeExpenses}
            monthlySummary={monthlySummary}
            thirteenthItems={state.thirteenthItems}
            thirteenthSummary={thirteenthSummary}
            isFocusMode={isFocusMode}
            onToggleFocusMode={() => setIsFocusMode((prev) => !prev)}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            onToggleExpensePaid={handleToggleExpensePaid}
            onUpdateExpenseAmount={handleUpdateExpenseAmount}
            onDeleteExpense={handleDeleteExpense}
            onToggleThirteenthCompleted={handleToggleThirteenthCompleted}
            onGoToPicPayWithThirteenth={handleGoToPicPayWithThirteenth}
            onResetAllData={handleResetAllData}
          />
        )}

        {activeTab === 'dividas' && (
          <DebtsTab
            debts={state.debts}
            onAdjustDebtPaid={handleAdjustDebtPaid}
            picPaySim={state.picPaySim}
            picPayResult={picPayResult}
            onUpdatePicPaySim={handleUpdatePicPaySim}
            onGoToProjection={() => handleSelectTab('projecao')}
          />
        )}

        {activeTab === 'projecao' && (
          <ProjectionTab
            projection={projection}
            picPaySim={state.picPaySim}
            picPayResult={picPayResult}
            onToggleApplySimulation={() =>
              handleUpdatePicPaySim({
                appliedToProjection: !state.picPaySim.appliedToProjection,
              })
            }
          />
        )}
      </main>

      <AddTransactionModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddExpense}
      />
    </div>
  );
}
