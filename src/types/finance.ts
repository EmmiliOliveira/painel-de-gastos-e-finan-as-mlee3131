export type ActiveTab = 'fluxo' | 'dividas' | 'projecao';

export type Fortnight = 'q1' | 'q2';

export type MonthKey = '2026-12' | '2027-01' | '2027-02';

export type ExpenseCategory =
  | 'Moradia'
  | 'Esportes'
  | 'Dívidas'
  | 'Educação'
  | 'Alimentação'
  | 'Contas Fixas'
  | 'Assinaturas'
  | 'Lazer'
  | 'Outros';

export interface ExpenseItem {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  fortnight: Fortnight;
  dueLabel: string;
  note?: string;
  paid: boolean;
  isCustom?: boolean;
  date?: string;
}

export interface ThirteenthItem {
  id: string;
  title: string;
  amount: number;
  type: 'income' | 'pending_expense';
  dateLabel: string;
  note: string;
  completed: boolean;
}

export interface DebtItem {
  id: string;
  name: string;
  installmentValue: number;
  paidInstallments: number;
  totalInstallments: number;
  remainingNominal: number;
  statusNote: string;
  scheduleLabel: string;
  priority: 'alta' | 'media' | 'encerrando' | 'programada';
  /** Optional custom schedule when final installment differs (e.g. Cartão Mãe 1: 250 + 98.10) */
  customRemainingInstallments?: number[];
}

export type PicPayTarget = 'picpay1' | 'picpay2' | 'combinado';

export interface PicPaySimulationConfig {
  target: PicPayTarget;
  contribution: number;
  discountPercent: number;
  appliedToProjection: boolean;
}

export interface PicPaySimulationResult {
  contribution: number;
  discountPercent: number;
  picPay1Eliminated: number;
  picPay2Eliminated: number;
  totalEliminatedInstallments: number;
  nominalEliminated: number;
  effectiveCost: number;
  interestSaved: number;
  leftoverCash: number;
  picPay1RemainingAfter: number;
  picPay2RemainingAfter: number;
  monthsShortenedLabel: string;
}

export interface MonthProjectionPoint {
  key: string;
  label: string;
  fullLabel: string;
  income: number;
  fixedLivingExpenses: number;
  debtTotal: number;
  debtBreakdown: {
    mercadoLivre: number;
    cartaoMae1: number;
    cartaoMae2: number;
    posGraduacao: number;
    picPay1: number;
    picPay2: number;
  };
  totalExpenses: number;
  freeSurplus: number;
  surplusPercent: number;
  milestone?: string;
  extraThirteenthNet?: number;
}

export interface AppState {
  activeMonth: MonthKey;
  incomes: {
    q1: number;
    q2: number;
  };
  expensesByMonth: Record<MonthKey, ExpenseItem[]>;
  thirteenthItems: ThirteenthItem[];
  debts: DebtItem[];
  picPaySim: PicPaySimulationConfig;
}
