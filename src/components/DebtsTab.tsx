import { Minus, Plus, RotateCcw } from 'lucide-react';
import {
  DebtItem,
  PicPaySimulationConfig,
  PicPaySimulationResult,
  PicPayTarget,
} from '../types/finance';
import {
  PICPAY_1_INSTALLMENT,
  PICPAY_2_INSTALLMENT,
  calculateDebtRemaining,
  formatBRL,
} from '../utils/finance';

interface DebtsTabProps {
  debts: DebtItem[];
  onAdjustDebtPaid: (id: string, delta: number) => void;
  picPaySim: PicPaySimulationConfig;
  picPayResult: PicPaySimulationResult;
  onUpdatePicPaySim: (patch: Partial<PicPaySimulationConfig>) => void;
  onGoToProjection: () => void;
}

const PRIORITY_TEXT: Record<DebtItem['priority'], { label: string; colorClass: string }> = {
  encerrando: { label: 'Encerrando', colorClass: 'text-emerald-400' },
  alta: { label: 'Prioridade para antecipar', colorClass: 'text-rose-400' },
  media: { label: 'Amortizar com sobra', colorClass: 'text-amber-400' },
  programada: { label: 'Inicia em Jan/2027', colorClass: 'text-slate-300' },
};

const QUICK_AMOUNTS = [
  { label: 'Usar Sobra do 13º: R$ 1.000', value: 1000 },
  { label: 'Sobra Exata: R$ 1.026,94', value: 1026.94 },
  { label: 'Aportar R$ 300', value: 300 },
  { label: 'Aportar R$ 500', value: 500 },
];

export function DebtsTab({
  debts,
  onAdjustDebtPaid,
  picPaySim,
  picPayResult,
  onUpdatePicPaySim,
  onGoToProjection,
}: DebtsTabProps) {
  const totalRemainingNominal = debts.reduce(
    (sum, debt) => sum + calculateDebtRemaining(debt).remainingAmount,
    0,
  );
  const activeContractsCount = debts.filter(
    (debt) => !calculateDebtRemaining(debt).isFullyPaid,
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Painel de Dívidas &amp; Amortização
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Acompanhe a quitação de cada parcela e simule a antecipação com desconto do PicPay.
          </p>
        </div>
        <div className="text-left sm:text-right">
          <span className="block text-xs text-slate-400">
            Saldo nominal restante ({activeContractsCount} compromissos)
          </span>
          <span className="font-numeric text-xl font-bold text-rose-400">
            {formatBRL(totalRemainingNominal)}
          </span>
        </div>
      </div>

      {/* Interactive PicPay Amortization Simulator */}
      <section
        aria-label="Simulador Interativo do PicPay"
        className="rounded-2xl border border-slate-800 bg-slate-900"
      >
        <div className="flex flex-col gap-3 border-b border-slate-800 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-50">
              Simulador de Antecipação PicPay
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Antecipe parcelas do final do contrato com desconto estimado de 25% a 35% nos juros.
            </p>
          </div>

          {/* Target Contract Selector */}
          <div
            role="group"
            aria-label="Contrato alvo da simulação"
            className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-950 p-1"
          >
            {(
              [
                { id: 'picpay1', label: 'PicPay 1 (12x)' },
                { id: 'picpay2', label: 'PicPay 2 (48x)' },
                { id: 'combinado', label: 'Combinado' },
              ] as { id: PicPayTarget; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdatePicPaySim({ target: opt.id })}
                className={`min-h-[36px] whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
                  picPaySim.target === opt.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
          {/* Controls Column */}
          <div className="space-y-5 lg:col-span-7">
            {/* Shortcut Buttons — Balanced 2x2 Grid */}
            <div>
              <span className="block text-xs font-medium text-slate-400">
                Atalhos rápidos de aporte
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {QUICK_AMOUNTS.map((btn) => {
                  const isActive = Math.abs(picPaySim.contribution - btn.value) < 0.01;
                  return (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => onUpdatePicPaySim({ contribution: btn.value })}
                      className={`min-h-[42px] whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600 hover:text-slate-100'
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Contribution Slider + Direct Input */}
            <div>
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="picpay-contribution-slider"
                  className="text-xs font-medium text-slate-300"
                >
                  Valor disponível para aportar
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-400">R$</span>
                  <input
                    id="picpay-contribution-input"
                    type="number"
                    min={0}
                    max={5000}
                    step={10}
                    value={picPaySim.contribution}
                    onChange={(e) => {
                      const val = Number.parseFloat(e.target.value);
                      onUpdatePicPaySim({
                        contribution: Number.isNaN(val) ? 0 : Math.max(0, Math.min(5000, val)),
                      });
                    }}
                    aria-label="Valor do aporte em reais"
                    className="font-numeric w-28 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-right text-sm font-semibold text-emerald-400 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
              <input
                id="picpay-contribution-slider"
                type="range"
                min={50}
                max={2500}
                step={10}
                value={Math.min(2500, picPaySim.contribution)}
                onChange={(e) =>
                  onUpdatePicPaySim({ contribution: Number.parseFloat(e.target.value) })
                }
                className="fin-slider mt-3 w-full"
              />
              <div className="mt-1.5 flex justify-between font-numeric text-[11px] text-slate-500">
                <span>R$ 50</span>
                <span>R$ 1.000</span>
                <span>R$ 2.500</span>
              </div>
            </div>

            {/* Discount Rate Slider (25% - 35%) */}
            <div>
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="picpay-discount-slider"
                  className="text-xs font-medium text-slate-300"
                >
                  Desconto estimado na parcela final
                </label>
                <span className="font-numeric text-sm font-semibold text-slate-100">
                  {picPaySim.discountPercent}%
                </span>
              </div>
              <input
                id="picpay-discount-slider"
                type="range"
                min={25}
                max={35}
                step={1}
                value={picPaySim.discountPercent}
                onChange={(e) =>
                  onUpdatePicPaySim({ discountPercent: Number.parseInt(e.target.value, 10) })
                }
                className="fin-slider mt-3 w-full"
              />
              <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
                <span>25% (conservador)</span>
                <span>
                  PicPay 1 sai por{' '}
                  <strong className="font-numeric text-slate-300">
                    {formatBRL(PICPAY_1_INSTALLMENT * (1 - picPaySim.discountPercent / 100))}
                  </strong>
                  {' · '}PicPay 2 por{' '}
                  <strong className="font-numeric text-slate-300">
                    {formatBRL(PICPAY_2_INSTALLMENT * (1 - picPaySim.discountPercent / 100))}
                  </strong>
                </span>
                <span>35% (otimista)</span>
              </div>
            </div>
          </div>

          {/* Results Column */}
          <div className="flex flex-col justify-between border-t border-slate-800 pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div className="grid grid-cols-2 gap-x-4 gap-y-5">
              <div>
                <span className="block text-xs text-slate-400">Parcelas eliminadas</span>
                <span
                  data-testid="sim-eliminated"
                  className="font-numeric mt-1 block text-2xl font-bold text-emerald-400"
                >
                  {picPayResult.totalEliminatedInstallments}
                </span>
                <span className="text-xs text-slate-500">do final do contrato</span>
              </div>

              <div>
                <span className="block text-xs text-slate-400">Prazo encurtado</span>
                <span
                  data-testid="sim-months-shortened"
                  className="mt-1 block text-lg font-bold text-slate-100 leading-snug"
                >
                  {picPayResult.monthsShortenedLabel}
                </span>
                <span className="text-xs text-slate-500">
                  Restam {picPayResult.picPay1RemainingAfter}x P1 · {picPayResult.picPay2RemainingAfter}x P2
                </span>
              </div>

              <div>
                <span className="block text-xs text-slate-400">Economia real em juros</span>
                <span
                  data-testid="sim-interest-saved"
                  className="font-numeric mt-1 block text-xl font-bold text-emerald-400"
                >
                  {formatBRL(picPayResult.interestSaved)}
                </span>
                <span className="text-xs text-slate-500">
                  Abate {formatBRL(picPayResult.nominalEliminated)} nominais
                </span>
              </div>

              <div>
                <span className="block text-xs text-slate-400">Custo efetivo / troco</span>
                <span className="font-numeric mt-1 block text-xl font-bold text-slate-100">
                  {formatBRL(picPayResult.effectiveCost)}
                </span>
                <span className="text-xs text-slate-500">
                  Sobra livre: {formatBRL(picPayResult.leftoverCash)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => {
                  onUpdatePicPaySim({ appliedToProjection: !picPaySim.appliedToProjection });
                }}
                className={`min-h-[42px] flex-1 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  picPaySim.appliedToProjection
                    ? 'border border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                }`}
              >
                {picPaySim.appliedToProjection
                  ? 'Aplicada na Projeção 2027 (Clique p/ remover)'
                  : 'Aplicar na Projeção 2027'}
              </button>

              {picPaySim.appliedToProjection && (
                <button
                  type="button"
                  onClick={onGoToProjection}
                  className="min-h-[42px] whitespace-nowrap rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-slate-600"
                >
                  Ver em 2027
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Debt Tracking Cards Grid */}
      <section aria-label="Compromissos parcelados">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-50">
            Compromissos Ativos &amp; Progresso de Quitação
          </h2>
          <span className="text-xs text-slate-400">
            Use + / − para registrar parcelas pagas
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {debts.map((debt) => {
            const metrics = calculateDebtRemaining(debt);
            const priorityMeta = PRIORITY_TEXT[debt.priority];
            const isML = debt.id === 'debt-ml';

            return (
              <article
                key={debt.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-50">{debt.name}</h3>
                    <span className="font-numeric shrink-0 text-sm font-bold text-rose-300">
                      {formatBRL(debt.installmentValue)}
                    </span>
                  </div>

                  {/* Clean Unboxed Metadata */}
                  <p className="mt-1 text-xs text-slate-400">
                    <span className={metrics.isFullyPaid ? 'text-emerald-400 font-medium' : priorityMeta.colorClass}>
                      {metrics.isFullyPaid ? 'Quitada' : priorityMeta.label}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{debt.scheduleLabel}</span>
                  </p>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-numeric font-medium text-slate-200">
                        {isML
                          ? metrics.isFullyPaid
                            ? '1/1 quitada'
                            : '1/1 · última parcela'
                          : `${debt.paidInstallments}/${debt.totalInstallments} pagas`}
                      </span>
                      <span className="font-numeric text-slate-400">
                        {Math.round(metrics.progressPercent)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          metrics.isFullyPaid || isML
                            ? 'bg-emerald-500'
                            : debt.priority === 'alta'
                              ? 'bg-rose-500'
                              : 'bg-emerald-500/80'
                        }`}
                        style={{ width: `${metrics.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-400">
                    {debt.statusNote}
                  </p>
                </div>

                {/* Footer Row: Remaining Balance + Stepper */}
                <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3.5">
                  <div>
                    <span className="block text-[11px] text-slate-500">Restante nominal</span>
                    <span
                      className={`font-numeric text-sm font-semibold ${
                        metrics.isFullyPaid ? 'text-emerald-400' : 'text-slate-100'
                      }`}
                    >
                      {formatBRL(metrics.remainingAmount)}
                    </span>
                  </div>

                  {isML ? (
                    <button
                      type="button"
                      onClick={() => onAdjustDebtPaid(debt.id, metrics.isFullyPaid ? -1 : 1)}
                      aria-label={
                        metrics.isFullyPaid
                          ? 'Reabrir parcela do Mercado Livre'
                          : 'Marcar Mercado Livre como quitado'
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-emerald-500/50 hover:text-emerald-300"
                    >
                      {metrics.isFullyPaid ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reabrir</span>
                        </>
                      ) : (
                        <span>Marcar quitada</span>
                      )}
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={debt.paidInstallments <= 0}
                        onClick={() => onAdjustDebtPaid(debt.id, -1)}
                        aria-label={`Diminuir parcela paga de ${debt.name}`}
                        className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={debt.paidInstallments >= debt.totalInstallments}
                        onClick={() => onAdjustDebtPaid(debt.id, 1)}
                        aria-label={`Registrar parcela paga de ${debt.name}`}
                        className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-emerald-400 transition-colors hover:border-emerald-500/50 hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
