import {
  AppState,
  DebtItem,
  ExpenseItem,
  Fortnight,
  MonthProjectionPoint,
  PicPaySimulationConfig,
  PicPaySimulationResult,
  ThirteenthItem,
} from '../types/finance';
import { BASE_MONTHLY_INCOME, createInitialState } from '../data/initialData';

export const STORAGE_KEY = 'finfluxo_state_v1';

export const PICPAY_1_INSTALLMENT = 128.19;
export const PICPAY_1_TOTAL_INSTALLMENTS = 12;
export const PICPAY_2_INSTALLMENT = 95.6;
export const PICPAY_2_TOTAL_INSTALLMENTS = 48;

/** Fixed monthly non-debt living expenses from Jan/2027 onward (without one-time R$ 30 enrollment) */
export const STANDARD_LIVING_EXPENSES = 1967.0;
/** Dec/2026 includes the R$ 30,00 one-time volleyball enrollment fee */
export const DEC_2026_LIVING_EXPENSES = 1997.0;

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatPercent(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(1).replace('.', ',')}%`;
}

export interface FortnightSummary {
  fortnight: Fortnight;
  availableBase: number;
  plannedTotal: number;
  paidTotal: number;
  pendingTotal: number;
  remainingAfterPaid: number;
  projectedFreeBalance: number;
  paidCount: number;
  totalCount: number;
  progressPercent: number;
}

export function calculateFortnightSummary(
  items: ExpenseItem[],
  fortnight: Fortnight,
  availableBase: number,
): FortnightSummary {
  const scoped = items.filter((item) => item.fortnight === fortnight);
  const plannedTotal = roundCurrency(scoped.reduce((sum, item) => sum + item.amount, 0));
  const paidTotal = roundCurrency(
    scoped.filter((item) => item.paid).reduce((sum, item) => sum + item.amount, 0),
  );
  const pendingTotal = roundCurrency(plannedTotal - paidTotal);
  const remainingAfterPaid = roundCurrency(availableBase - paidTotal);
  const projectedFreeBalance = roundCurrency(availableBase - plannedTotal);
  const paidCount = scoped.filter((item) => item.paid).length;
  const totalCount = scoped.length;
  const progressPercent = plannedTotal > 0 ? Math.min(100, (paidTotal / plannedTotal) * 100) : 0;

  return {
    fortnight,
    availableBase: roundCurrency(availableBase),
    plannedTotal,
    paidTotal,
    pendingTotal,
    remainingAfterPaid,
    projectedFreeBalance,
    paidCount,
    totalCount,
    progressPercent,
  };
}

export interface MonthlySummary {
  totalIncome: number;
  plannedExpenses: number;
  totalPaid: number;
  totalPending: number;
  projectedNetSurplus: number;
  surplusRatePercent: number;
  q1: FortnightSummary;
  q2: FortnightSummary;
}

export function calculateMonthlySummary(
  items: ExpenseItem[],
  q1Income: number,
  q2Income: number,
): MonthlySummary {
  const q1 = calculateFortnightSummary(items, 'q1', q1Income);
  const q2 = calculateFortnightSummary(items, 'q2', q2Income);
  const totalIncome = roundCurrency(q1Income + q2Income);
  const plannedExpenses = roundCurrency(q1.plannedTotal + q2.plannedTotal);
  const totalPaid = roundCurrency(q1.paidTotal + q2.paidTotal);
  const totalPending = roundCurrency(plannedExpenses - totalPaid);
  const projectedNetSurplus = roundCurrency(totalIncome - plannedExpenses);
  const surplusRatePercent = totalIncome > 0 ? (projectedNetSurplus / totalIncome) * 100 : 0;

  return {
    totalIncome,
    plannedExpenses,
    totalPaid,
    totalPending,
    projectedNetSurplus,
    surplusRatePercent,
    q1,
    q2,
  };
}

export interface ThirteenthSummary {
  totalExpectedIncome: number;
  totalReceivedIncome: number;
  totalPendingDebts: number;
  totalPaidDebts: number;
  netExtraordinarySurplus: number;
  availableRightNow: number;
}

export function calculateThirteenthSummary(items: ThirteenthItem[]): ThirteenthSummary {
  const incomes = items.filter((item) => item.type === 'income');
  const expenses = items.filter((item) => item.type === 'pending_expense');

  const totalExpectedIncome = roundCurrency(incomes.reduce((acc, i) => acc + i.amount, 0));
  const totalReceivedIncome = roundCurrency(
    incomes.filter((i) => i.completed).reduce((acc, i) => acc + i.amount, 0),
  );
  const totalPendingDebts = roundCurrency(expenses.reduce((acc, e) => acc + e.amount, 0));
  const totalPaidDebts = roundCurrency(
    expenses.filter((e) => e.completed).reduce((acc, e) => acc + e.amount, 0),
  );

  const netExtraordinarySurplus = roundCurrency(totalExpectedIncome - totalPendingDebts);
  const availableRightNow = roundCurrency(totalReceivedIncome - totalPaidDebts);

  return {
    totalExpectedIncome,
    totalReceivedIncome,
    totalPendingDebts,
    totalPaidDebts,
    netExtraordinarySurplus,
    availableRightNow,
  };
}

export function calculateDebtRemaining(debt: DebtItem): {
  remainingInstallments: number;
  remainingAmount: number;
  progressPercent: number;
  isFullyPaid: boolean;
} {
  if (debt.id === 'debt-ml') {
    // Mercado Livre is 1/1 (final installment due in Dec/2026)
    const isSettled = debt.remainingNominal <= 0;
    return {
      remainingInstallments: isSettled ? 0 : 1,
      remainingAmount: isSettled ? 0 : roundCurrency(debt.remainingNominal),
      progressPercent: 100,
      isFullyPaid: isSettled,
    };
  }

  const clampedPaid = Math.max(0, Math.min(debt.totalInstallments, debt.paidInstallments));
  const remainingInstallments = Math.max(0, debt.totalInstallments - clampedPaid);

  let remainingAmount = 0;
  if (debt.customRemainingInstallments && debt.customRemainingInstallments.length > 0) {
    // Custom tail schedule (e.g., Cartão Mãe 1 starts at 2/4 paid with remaining [250, 98.10])
    const baseRemainingCount = debt.customRemainingInstallments.length;
    const paidBeyondInitial = Math.max(0, baseRemainingCount - remainingInstallments);
    const activeSlice = debt.customRemainingInstallments.slice(paidBeyondInitial);
    remainingAmount = roundCurrency(activeSlice.reduce((sum, val) => sum + val, 0));
  } else {
    remainingAmount = roundCurrency(remainingInstallments * debt.installmentValue);
  }

  const progressPercent =
    debt.totalInstallments > 0 ? Math.min(100, (clampedPaid / debt.totalInstallments) * 100) : 0;

  return {
    remainingInstallments,
    remainingAmount,
    progressPercent,
    isFullyPaid: remainingInstallments === 0,
  };
}

export function simulatePicPayAmortization(
  config: PicPaySimulationConfig,
  picPay1Paid = 0,
  picPay2Paid = 0,
): PicPaySimulationResult {
  const contribution = Math.max(0, roundCurrency(config.contribution));
  const clampedDiscount = Math.max(0, Math.min(60, config.discountPercent));
  const discountFactor = 1 - clampedDiscount / 100;

  const p1Open = Math.max(0, PICPAY_1_TOTAL_INSTALLMENTS - picPay1Paid);
  const p2Open = Math.max(0, PICPAY_2_TOTAL_INSTALLMENTS - picPay2Paid);

  const p1DiscountedCost = PICPAY_1_INSTALLMENT * discountFactor;
  const p2DiscountedCost = PICPAY_2_INSTALLMENT * discountFactor;

  let picPay1Eliminated = 0;
  let picPay2Eliminated = 0;
  let remainingBudget = contribution;

  if (config.target === 'picpay1' || config.target === 'combinado') {
    const affordableP1 = p1DiscountedCost > 0 ? Math.floor(remainingBudget / p1DiscountedCost) : 0;
    picPay1Eliminated = Math.min(p1Open, affordableP1);
    remainingBudget = roundCurrency(remainingBudget - picPay1Eliminated * p1DiscountedCost);
  }

  if (config.target === 'picpay2' || config.target === 'combinado') {
    const affordableP2 = p2DiscountedCost > 0 ? Math.floor(remainingBudget / p2DiscountedCost) : 0;
    picPay2Eliminated = Math.min(p2Open, affordableP2);
    remainingBudget = roundCurrency(remainingBudget - picPay2Eliminated * p2DiscountedCost);
  }

  const nominalEliminated = roundCurrency(
    picPay1Eliminated * PICPAY_1_INSTALLMENT + picPay2Eliminated * PICPAY_2_INSTALLMENT,
  );
  const effectiveCost = roundCurrency(
    picPay1Eliminated * p1DiscountedCost + picPay2Eliminated * p2DiscountedCost,
  );
  const interestSaved = roundCurrency(Math.max(0, nominalEliminated - effectiveCost));
  const leftoverCash = roundCurrency(Math.max(0, contribution - effectiveCost));

  const picPay1RemainingAfter = Math.max(0, p1Open - picPay1Eliminated);
  const picPay2RemainingAfter = Math.max(0, p2Open - picPay2Eliminated);
  const totalEliminatedInstallments = picPay1Eliminated + picPay2Eliminated;

  let monthsShortenedLabel = '0 meses';
  if (config.target === 'picpay1') {
    monthsShortenedLabel =
      picPay1Eliminated === 1 ? '1 mês no PicPay 1' : `${picPay1Eliminated} meses no PicPay 1`;
  } else if (config.target === 'picpay2') {
    monthsShortenedLabel =
      picPay2Eliminated === 1 ? '1 mês no PicPay 2' : `${picPay2Eliminated} meses no PicPay 2`;
  } else {
    const parts: string[] = [];
    if (picPay1Eliminated > 0) parts.push(`${picPay1Eliminated}m (PicPay 1)`);
    if (picPay2Eliminated > 0) parts.push(`${picPay2Eliminated}m (PicPay 2)`);
    monthsShortenedLabel = parts.length > 0 ? parts.join(' + ') : '0 meses';
  }

  return {
    contribution,
    discountPercent: clampedDiscount,
    picPay1Eliminated,
    picPay2Eliminated,
    totalEliminatedInstallments,
    nominalEliminated,
    effectiveCost,
    interestSaved,
    leftoverCash,
    picPay1RemainingAfter,
    picPay2RemainingAfter,
    monthsShortenedLabel,
  };
}

export function generateProjection2027(
  includePicPaySimulation = false,
  picPaySimResult?: PicPaySimulationResult,
): MonthProjectionPoint[] {
  const months: { key: string; label: string; fullLabel: string }[] = [
    { key: '2026-12', label: 'Dez/26', fullLabel: 'Dezembro 2026' },
    { key: '2027-01', label: 'Jan/27', fullLabel: 'Janeiro 2027' },
    { key: '2027-02', label: 'Fev/27', fullLabel: 'Fevereiro 2027' },
    { key: '2027-03', label: 'Mar/27', fullLabel: 'Março 2027' },
    { key: '2027-04', label: 'Abr/27', fullLabel: 'Abril 2027' },
    { key: '2027-05', label: 'Mai/27', fullLabel: 'Maio 2027' },
    { key: '2027-06', label: 'Jun/27', fullLabel: 'Junho 2027' },
    { key: '2027-07', label: 'Jul/27', fullLabel: 'Julho 2027' },
    { key: '2027-08', label: 'Ago/27', fullLabel: 'Agosto 2027' },
    { key: '2027-09', label: 'Set/27', fullLabel: 'Setembro 2027' },
    { key: '2027-10', label: 'Out/27', fullLabel: 'Outubro 2027' },
    { key: '2027-11', label: 'Nov/27', fullLabel: 'Novembro 2027' },
    { key: '2027-12', label: 'Dez/27', fullLabel: 'Dezembro 2027' },
  ];

  // If PicPay simulation is applied, installments are cut from the END of each contract
  const p1MonthsActive =
    includePicPaySimulation && picPaySimResult
      ? picPaySimResult.picPay1RemainingAfter
      : PICPAY_1_TOTAL_INSTALLMENTS;

  const p2MonthsActive =
    includePicPaySimulation && picPaySimResult
      ? picPaySimResult.picPay2RemainingAfter
      : PICPAY_2_TOTAL_INSTALLMENTS;

  return months.map((m, idx) => {
    const isDec26 = idx === 0;
    const isJan27 = idx === 1;
    const isPosPeriod = idx >= 1 && idx <= 6; // Jan/27 to Jun/27

    const mercadoLivre = isDec26 ? 84.18 : 0;
    const cartaoMae1 = isDec26 ? 250.0 : isJan27 ? 98.1 : 0;
    const cartaoMae2 = isDec26 || isJan27 ? 84.5 : 0;
    const posGraduacao = isPosPeriod ? 143.65 : 0;
    // PicPay 1 (12x): months index 0..11 in baseline; cut from end when amortized
    const picPay1 = idx < p1MonthsActive ? PICPAY_1_INSTALLMENT : 0;
    const picPay2 = idx < p2MonthsActive ? PICPAY_2_INSTALLMENT : 0;

    const debtTotal = roundCurrency(
      mercadoLivre + cartaoMae1 + cartaoMae2 + posGraduacao + picPay1 + picPay2,
    );
    const fixedLivingExpenses = isDec26 ? DEC_2026_LIVING_EXPENSES : STANDARD_LIVING_EXPENSES;
    const totalExpenses = roundCurrency(fixedLivingExpenses + debtTotal);
    const freeSurplus = roundCurrency(BASE_MONTHLY_INCOME - totalExpenses);
    const surplusPercent = roundCurrency((freeSurplus / BASE_MONTHLY_INCOME) * 100);

    let milestone: string | undefined;
    if (isDec26) milestone = 'Elimina Mercado Livre';
    else if (isJan27) milestone = 'Elimina Cartão da Mãe';
    else if (idx === 2) milestone = 'Dívidas estabilizam (Pós + PicPay)';
    else if (idx === 7) milestone = 'Fim da Pós · Sobra > R$ 1.400';
    else if (idx === 12 && p1MonthsActive <= 12) milestone = 'Fim do PicPay 1';

    return {
      key: m.key,
      label: m.label,
      fullLabel: m.fullLabel,
      income: BASE_MONTHLY_INCOME,
      fixedLivingExpenses,
      debtTotal,
      debtBreakdown: {
        mercadoLivre,
        cartaoMae1,
        cartaoMae2,
        posGraduacao,
        picPay1,
        picPay2,
      },
      totalExpenses,
      freeSurplus,
      surplusPercent,
      milestone,
      extraThirteenthNet: isDec26 ? 1026.94 : undefined,
    };
  });
}

export function loadAppState(): AppState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const fallback = createInitialState();

    return {
      activeMonth: parsed.activeMonth ?? fallback.activeMonth,
      incomes: {
        q1: typeof parsed.incomes?.q1 === 'number' ? parsed.incomes.q1 : fallback.incomes.q1,
        q2: typeof parsed.incomes?.q2 === 'number' ? parsed.incomes.q2 : fallback.incomes.q2,
      },
      expensesByMonth: {
        '2026-12': Array.isArray(parsed.expensesByMonth?.['2026-12'])
          ? parsed.expensesByMonth['2026-12']
          : fallback.expensesByMonth['2026-12'],
        '2027-01': Array.isArray(parsed.expensesByMonth?.['2027-01'])
          ? parsed.expensesByMonth['2027-01']
          : fallback.expensesByMonth['2027-01'],
        '2027-02': Array.isArray(parsed.expensesByMonth?.['2027-02'])
          ? parsed.expensesByMonth['2027-02']
          : fallback.expensesByMonth['2027-02'],
      },
      thirteenthItems: Array.isArray(parsed.thirteenthItems)
        ? parsed.thirteenthItems
        : fallback.thirteenthItems,
      debts: Array.isArray(parsed.debts) ? parsed.debts : fallback.debts,
      picPaySim: {
        target: parsed.picPaySim?.target ?? fallback.picPaySim.target,
        contribution:
          typeof parsed.picPaySim?.contribution === 'number'
            ? parsed.picPaySim.contribution
            : fallback.picPaySim.contribution,
        discountPercent:
          typeof parsed.picPaySim?.discountPercent === 'number'
            ? parsed.picPaySim.discountPercent
            : fallback.picPaySim.discountPercent,
        appliedToProjection: Boolean(parsed.picPaySim?.appliedToProjection),
      },
    };
  } catch {
    return createInitialState();
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}
