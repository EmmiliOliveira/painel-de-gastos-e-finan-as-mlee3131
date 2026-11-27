import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  ExpenseItem,
  Fortnight,
  MonthKey,
  ThirteenthItem,
} from '../types/finance';
import { MONTH_OPTIONS } from '../data/initialData';
import {
  FortnightSummary,
  MonthlySummary,
  ThirteenthSummary,
  formatBRL,
  formatPercent,
} from '../utils/finance';

interface CashFlowTabProps {
  activeMonth: MonthKey;
  onSelectMonth: (month: MonthKey) => void;
  expenses: ExpenseItem[];
  monthlySummary: MonthlySummary;
  thirteenthItems: ThirteenthItem[];
  thirteenthSummary: ThirteenthSummary;
  isFocusMode: boolean;
  onToggleFocusMode: () => void;
  onOpenAddModal: () => void;
  onToggleExpensePaid: (id: string) => void;
  onUpdateExpenseAmount: (id: string, newAmount: number) => void;
  onDeleteExpense: (id: string) => void;
  onToggleThirteenthCompleted: (id: string) => void;
  onGoToPicPayWithThirteenth: () => void;
  onResetAllData: () => void;
}

type StatusFilter = 'todos' | 'pendentes' | 'pagos';
type FocusFortnightScope = 'ambas' | 'q1' | 'q2';

export function CashFlowTab({
  activeMonth,
  onSelectMonth,
  expenses,
  monthlySummary,
  thirteenthItems,
  thirteenthSummary,
  isFocusMode,
  onToggleFocusMode,
  onOpenAddModal,
  onToggleExpensePaid,
  onUpdateExpenseAmount,
  onDeleteExpense,
  onToggleThirteenthCompleted,
  onGoToPicPayWithThirteenth,
  onResetAllData,
}: CashFlowTabProps) {
  const [filter, setFilter] = useState<StatusFilter>('todos');
  const [focusScope, setFocusScope] = useState<FocusFortnightScope>('ambas');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState<string>('');
  const [confirmReset, setConfirmReset] = useState(false);

  const activeMonthMeta =
    MONTH_OPTIONS.find((m) => m.key === activeMonth) ?? MONTH_OPTIONS[0];

  const startEditing = (item: ExpenseItem) => {
    setEditingId(item.id);
    setEditingValue(item.amount.toFixed(2).replace('.', ','));
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingValue('');
  };

  const commitEditing = (id: string) => {
    const normalized = editingValue.replace(/\./g, '').replace(',', '.').trim();
    const parsed = Number.parseFloat(normalized);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onUpdateExpenseAmount(id, parsed);
    }
    setEditingId(null);
    setEditingValue('');
  };

  const filterList = (fortnight: Fortnight) =>
    expenses.filter((item) => {
      if (item.fortnight !== fortnight) return false;
      if (filter === 'pendentes') return !item.paid;
      if (filter === 'pagos') return item.paid;
      return true;
    });

  const q1Items = filterList('q1');
  const q2Items = filterList('q2');

  const renderFortnightSection = (
    title: string,
    subtitle: string,
    summary: FortnightSummary,
    items: ExpenseItem[],
    showUpcomingPosNote: boolean,
  ) => {
    const isNegativeProjected = summary.projectedFreeBalance < 0;
    const isNegativeCurrent = summary.remainingAfterPaid < 0;

    return (
      <section
        aria-label={title}
        className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900"
      >
        {/* Fortnight Header */}
        <div className="border-b border-slate-800 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-50">{title}</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {subtitle} · Base {formatBRL(summary.availableBase)}
              </p>
            </div>
            <div className="text-right">
              <span className="block text-[11px] font-medium text-slate-400">
                Livre em conta agora
              </span>
              <span
                data-testid={`remaining-${summary.fortnight}`}
                className={`font-numeric text-lg font-bold tracking-tight ${
                  isNegativeCurrent ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {formatBRL(summary.remainingAfterPaid)}
              </span>
            </div>
          </div>

          {/* Progress & Forecast Bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                Pago:{' '}
                <strong className="font-numeric font-medium text-slate-200">
                  {formatBRL(summary.paidTotal)}
                </strong>{' '}
                de{' '}
                <span className="font-numeric text-slate-300">
                  {formatBRL(summary.plannedTotal)}
                </span>
              </span>
              <span>
                {summary.paidCount}/{summary.totalCount} pagos
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-200"
                style={{ width: `${summary.progressPercent}%` }}
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Sobra livre prevista na quinzena</span>
              <span
                className={`font-numeric font-semibold ${
                  isNegativeProjected ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {formatBRL(summary.projectedFreeBalance)}
              </span>
            </div>
          </div>
        </div>

        {/* Expense Items List */}
        {items.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-400">
            {filter === 'pendentes'
              ? 'Todas as contas desta quinzena estão pagas.'
              : filter === 'pagos'
                ? 'Nenhuma conta marcada como paga ainda.'
                : 'Nenhum lançamento nesta quinzena.'}
          </div>
        ) : (
          <ul className="divide-y divide-slate-800/80">
            {items.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <li
                  key={item.id}
                  className={`flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-slate-800/40 sm:px-5 ${
                    item.paid ? 'bg-slate-900/40' : ''
                  }`}
                >
                  {/* Accessible 44x44 Touch Checkbox */}
                  <label className="relative flex min-h-[44px] min-w-[44px] -ml-2 cursor-pointer items-center justify-center rounded-lg">
                    <input
                      type="checkbox"
                      checked={item.paid}
                      onChange={() => onToggleExpensePaid(item.id)}
                      aria-label={`Marcar ${item.title} como pago`}
                      className="peer sr-only"
                    />
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-md border text-slate-950 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-slate-900 ${
                        item.paid
                          ? 'border-emerald-500 bg-emerald-500'
                          : 'border-slate-600 bg-slate-950'
                      }`}
                    >
                      {item.paid && <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />}
                    </span>
                  </label>

                  {/* Title & Clean Unboxed Metadata */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`truncate text-sm font-medium ${
                          item.paid ? 'text-slate-500 line-through' : 'text-slate-100'
                        }`}
                      >
                        {item.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      <span>{item.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{item.dueLabel}</span>
                      <span aria-hidden="true"> · </span>
                      <span className={item.paid ? 'text-emerald-400' : 'text-slate-400'}>
                        {item.paid ? 'Pago' : 'Pendente'}
                      </span>
                    </p>
                    {item.note && (
                      <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                        {item.note}
                      </p>
                    )}
                  </div>

                  {/* Value & Inline Edit / Delete Controls */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitEditing(item.id);
                        }}
                        className="flex items-center gap-1"
                      >
                        <input
                          type="text"
                          inputMode="decimal"
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') cancelEditing();
                          }}
                          aria-label={`Novo valor para ${item.title}`}
                          autoFocus
                          className="font-numeric w-24 rounded-md border border-emerald-500 bg-slate-950 px-2 py-1.5 text-right text-sm text-slate-100 focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label={`Salvar valor de ${item.title}`}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditing}
                          aria-label={`Cancelar edição de ${item.title}`}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-slate-700 text-slate-400 hover:text-slate-200"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEditing(item)}
                          aria-label={`Editar valor de ${item.title}`}
                          title="Clique para editar o valor"
                          className={`group inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2 py-1 text-right transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                            item.paid ? 'text-slate-500' : 'text-rose-300'
                          }`}
                        >
                          <span className="font-numeric text-sm font-semibold">
                            {formatBRL(item.amount)}
                          </span>
                          <Pencil
                            className="h-3.5 w-3.5 text-slate-500 opacity-70 transition-opacity group-hover:text-slate-200 group-hover:opacity-100"
                            aria-hidden="true"
                          />
                        </button>
                        {item.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteExpense(item.id)}
                            aria-label={`Excluir ${item.title}`}
                            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Scheduled Upcoming Pós-Graduação Note in December */}
        {showUpcomingPosNote && (
          <div className="border-t border-slate-800/80 bg-slate-950/40 px-5 py-3 text-xs text-slate-400 flex items-center justify-between gap-3">
            <div>
              <span className="font-medium text-slate-300">
                Pós-Graduação (Engenharia de Segurança)
              </span>
              <span aria-hidden="true"> · </span>
              <span>Inicia em Jan/2027 (todo dia 10 · 6 parcelas)</span>
            </div>
            <span className="font-numeric shrink-0 text-slate-400">
              {formatBRL(143.65)}/mês
            </span>
          </div>
        )}
      </section>
    );
  };

  const totalPendingCount =
    monthlySummary.q1.totalCount +
    monthlySummary.q2.totalCount -
    (monthlySummary.q1.paidCount + monthlySummary.q2.paidCount);

  return (
    <div className="space-y-5 sm:space-y-6">
      {isFocusMode ? (
        /* Concentrated Mode Minimal Sticky Top Strip + Scrollable Quick Controls */
        <div className="space-y-3">
          <section
            aria-label="Barra do modo concentrado"
            className="sticky top-0 z-20 -mx-4 flex h-14 items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-950/95 px-4 backdrop-blur-md sm:-mx-6 sm:px-6"
          >
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-slate-50 sm:text-base">
                <span className="sm:hidden">Modo Foco · {activeMonthMeta.shortLabel}</span>
                <span className="hidden sm:inline">
                  Modo Concentrado · {activeMonthMeta.fullLabel}
                </span>
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onOpenAddModal}
                className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                <span>Lançar</span>
              </button>
              <button
                type="button"
                onClick={onToggleFocusMode}
                aria-pressed={true}
                className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-600 hover:bg-slate-800"
              >
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sair do Foco</span>
              </button>
            </div>
          </section>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-400">
              <span>{totalPendingCount} pendentes</span>
              <span aria-hidden="true"> · </span>
              <span>
                Pago:{' '}
                <strong className="font-numeric text-slate-200">
                  {formatBRL(monthlySummary.totalPaid)}
                </strong>
              </span>
              <span aria-hidden="true"> · </span>
              <span>
                Restam:{' '}
                <strong className="font-numeric text-rose-300">
                  {formatBRL(monthlySummary.totalPending)}
                </strong>
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Filtrar lançamentos por status"
                className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-900 p-1"
              >
                {(
                  [
                    { id: 'todos', label: 'Todos' },
                    { id: 'pendentes', label: 'Pendentes' },
                    { id: 'pagos', label: 'Pagos' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilter(opt.id)}
                    className={`min-h-[34px] whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                      filter === opt.id
                        ? 'bg-slate-800 text-slate-50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div
                role="group"
                aria-label="Escolher quinzena em foco"
                className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-900 p-1"
              >
                {(
                  [
                    { id: 'ambas', label: 'Ambas' },
                    { id: 'q1', label: '1ª Q (5º DU)' },
                    { id: 'q2', label: '2ª Q (Dia 20)' },
                  ] as const
                ).map((scope) => (
                  <button
                    key={scope.id}
                    type="button"
                    onClick={() => setFocusScope(scope.id)}
                    className={`min-h-[34px] whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                      focusScope === scope.id
                        ? 'bg-slate-800 text-slate-50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {scope.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Page Title & Month / Reset Toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-50 sm:text-3xl [text-wrap:balance]">
                Fluxo Quinzenal · {activeMonthMeta.fullLabel}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-400">
                Marque contas pagas ou toque em qualquer valor para editar — tudo fica salvo no dispositivo.
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end sm:gap-3">
              {/* Month Segmented Switcher */}
              <div
                role="group"
                aria-label="Selecionar mês ativo"
                className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-900 p-1"
              >
                {MONTH_OPTIONS.map((m) => {
                  const isSelected = m.key === activeMonth;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => onSelectMonth(m.key)}
                      className={`min-h-[36px] whitespace-nowrap rounded-md px-2.5 sm:px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        isSelected
                          ? 'bg-slate-800 text-slate-50'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {m.shortLabel}
                    </button>
                  );
                })}
              </div>

              {/* Safe Inline Reset Confirmation (no window.confirm) */}
              {confirmReset ? (
                <div className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-slate-900 px-2 py-1 text-xs">
                  <span className="text-slate-300 hidden sm:inline">Restaurar tudo?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllData();
                      setConfirmReset(false);
                    }}
                    className="min-h-[32px] rounded px-2 font-semibold text-rose-400 hover:bg-rose-500/10"
                  >
                    Sim
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[32px] rounded px-2 text-slate-400 hover:text-slate-200"
                  >
                    Não
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  aria-label="Restaurar dados padrão"
                  className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-800 bg-slate-900 px-2.5 sm:px-3 text-xs font-medium text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Restaurar padrão</span>
                  <span className="sm:hidden">Resetar</span>
                </button>
              )}
            </div>
          </div>

          {/* 4-Column KPI Strip */}
          <section
            aria-label="Resumo financeiro do mês"
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
          >
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-400">Renda do Mês</p>
              <p
                data-testid="kpi-income"
                className="font-numeric mt-2 text-lg font-bold tracking-tight text-emerald-400 sm:text-2xl"
              >
                {formatBRL(monthlySummary.totalIncome)}
              </p>
              <p className="mt-1 flex flex-wrap gap-x-1.5 text-[11px] sm:text-xs text-slate-500">
                <span className="whitespace-nowrap">5º DU {formatBRL(monthlySummary.q1.availableBase)}</span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">Dia 20 {formatBRL(monthlySummary.q2.availableBase)}</span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-400">Despesas Previstas</p>
              <p
                data-testid="kpi-planned"
                className="font-numeric mt-2 text-lg font-bold tracking-tight text-rose-400 sm:text-2xl"
              >
                {formatBRL(monthlySummary.plannedExpenses)}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-slate-500">
                {expenses.length} itens · Restam {formatBRL(monthlySummary.totalPending)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-400">Total Real Pago</p>
              <p
                data-testid="kpi-paid"
                className="font-numeric mt-2 text-lg font-bold tracking-tight text-slate-50 sm:text-2xl"
              >
                {formatBRL(monthlySummary.totalPaid)}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-slate-500">
                {monthlySummary.q1.paidCount + monthlySummary.q2.paidCount} de{' '}
                {monthlySummary.q1.totalCount + monthlySummary.q2.totalCount} quitadas
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-400">Sobra Líquida Projetada</p>
              <p
                data-testid="kpi-surplus"
                className={`font-numeric mt-2 text-lg font-bold tracking-tight sm:text-2xl ${
                  monthlySummary.projectedNetSurplus >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatBRL(monthlySummary.projectedNetSurplus)}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-slate-500">
                {formatPercent(monthlySummary.surplusRatePercent)} da renda líquida base
              </p>
            </div>
          </section>

          {/* Filter & Focus Mode Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filtrar lançamentos por status"
              className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-900 p-1"
            >
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'pendentes', label: 'Pendentes' },
                  { id: 'pagos', label: 'Pagos' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`min-h-[36px] whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors ${
                    filter === opt.id
                      ? 'bg-slate-800 text-slate-50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <p className="hidden text-xs text-slate-500 sm:block">
                Clique no valor de qualquer item para ajustar
              </p>
              <button
                type="button"
                onClick={() => {
                  setFocusScope('ambas');
                  onToggleFocusMode();
                }}
                aria-pressed={false}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-emerald-500/50 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Modo Concentrado</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Fortnight Grids (1 or 2 columns depending on Focus Scope) */}
      <div
        className={
          isFocusMode && focusScope !== 'ambas'
            ? 'mx-auto max-w-3xl'
            : 'grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start'
        }
      >
        {(!isFocusMode || focusScope !== 'q2') &&
          renderFortnightSection(
            '1ª Quinzena — 5º Dia Útil',
            'Saldo de salário',
            monthlySummary.q1,
            q1Items,
            activeMonth === '2026-12',
          )}
        {(!isFocusMode || focusScope !== 'q1') &&
          renderFortnightSection(
            '2ª Quinzena — Dia 20',
            'Adiantamento quinzenal',
            monthlySummary.q2,
            q2Items,
            false,
          )}
      </div>

      {/* Special Block: 13º Salário & Pendências (Hidden during Focus Mode) */}
      {!isFocusMode && (
      <section
        aria-label="13º Salário e Pendências"
        className="rounded-2xl border border-slate-800 bg-slate-900"
      >
        <div className="flex flex-col gap-3 border-b border-slate-800 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-50">
              13º Salário &amp; Pendências de Final de Ano
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Entradas extras de Nov/Dez menos a conta atrasada de internet — sobra direcionada para reserva ou amortização PicPay.
            </p>
          </div>
          <div className="sm:text-right">
            <span className="block text-[11px] font-medium text-slate-400">
              Sobra líquida extraordinária
            </span>
            <span
              data-testid="thirteenth-net-surplus"
              className="font-numeric text-xl font-bold text-emerald-400"
            >
              {formatBRL(thirteenthSummary.netExtraordinarySurplus)}
            </span>
          </div>
        </div>

        <ul className="divide-y divide-slate-800/80">
          {thirteenthItems.map((entry) => {
            const isIncome = entry.type === 'income';
            return (
              <li
                key={entry.id}
                className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-slate-800/40 sm:px-5"
              >
                <label className="relative flex min-h-[44px] min-w-[44px] -ml-2 cursor-pointer items-center justify-center rounded-lg">
                  <input
                    type="checkbox"
                    checked={entry.completed}
                    onChange={() => onToggleThirteenthCompleted(entry.id)}
                    aria-label={
                      isIncome
                        ? `Marcar ${entry.title} como recebido`
                        : `Marcar ${entry.title} como quitada`
                    }
                    className="peer sr-only"
                  />
                  <span className="flex h-5 w-5 items-center justify-center rounded-md border border-slate-600 bg-slate-950 text-slate-950 transition-colors peer-checked:border-emerald-500 peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400">
                    {entry.completed && (
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    )}
                  </span>
                </label>

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium ${
                      entry.completed ? 'text-slate-500 line-through' : 'text-slate-100'
                    }`}
                  >
                    {entry.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    <span>{entry.dateLabel}</span>
                    <span aria-hidden="true"> · </span>
                    <span
                      className={
                        entry.completed
                          ? 'text-emerald-400'
                          : isIncome
                            ? 'text-emerald-400/90'
                            : 'text-amber-400'
                      }
                    >
                      {entry.completed
                        ? isIncome
                          ? 'Recebido'
                          : 'Quitada'
                        : isIncome
                          ? 'Entrada extra'
                          : 'Pendência atrasada'}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{entry.note}</span>
                  </p>
                </div>

                <span
                  className={`font-numeric shrink-0 text-sm font-semibold ${
                    isIncome ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isIncome ? '+' : '-'} {formatBRL(entry.amount)}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col gap-3 border-t border-slate-800 bg-slate-950/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-400">
            <span>
              Total 13º previsto:{' '}
              <strong className="font-numeric text-slate-200">
                {formatBRL(thirteenthSummary.totalExpectedIncome)}
              </strong>
            </span>
            <span>
              Pendência internet:{' '}
              <strong className="font-numeric text-rose-400">
                -{formatBRL(thirteenthSummary.totalPendingDebts)}
              </strong>
            </span>
            <span>
              Em caixa agora:{' '}
              <strong className="font-numeric text-emerald-400">
                {formatBRL(thirteenthSummary.availableRightNow)}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onGoToPicPayWithThirteenth}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
          >
            <span>Simular amortização no PicPay</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>
      )}
    </div>
  );
}
