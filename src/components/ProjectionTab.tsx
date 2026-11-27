import { useState } from 'react';
import {
  MonthProjectionPoint,
  PicPaySimulationConfig,
  PicPaySimulationResult,
} from '../types/finance';
import { formatBRL, formatPercent } from '../utils/finance';

interface ProjectionTabProps {
  projection: MonthProjectionPoint[];
  picPaySim: PicPaySimulationConfig;
  picPayResult: PicPaySimulationResult;
  onToggleApplySimulation: () => void;
}

export function ProjectionTab({
  projection,
  picPaySim,
  picPayResult,
  onToggleApplySimulation,
}: ProjectionTabProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(7); // Default focus: Jul/27 freedom milestone
  const selected = projection[selectedIndex] ?? projection[0];

  const maxChartValue = Math.max(
    ...projection.map((p) => Math.max(p.freeSurplus, p.debtTotal)),
    1600,
  );

  // Cumulative free surplus across all 12 months of 2027 (indices 1..12)
  const cumulative2027Surplus = projection
    .slice(1)
    .reduce((sum, p) => sum + p.freeSurplus, 0);

  const decPoint = projection[0];
  const janPoint = projection[1];
  const febToJunPoint = projection[2];
  const julPoint = projection[7];

  return (
    <div className="space-y-6">
      {/* Header & Simulation Toggle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Projeção 2027 &amp; Liberdade de Caixa
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Efeito bola de neve de Dez/26 a Dez/27 — dívidas caem mês a mês enquanto a sobra livre ultrapassa 39% da renda.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleApplySimulation}
          className={`inline-flex min-h-[42px] items-center justify-center whitespace-nowrap rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
            picPaySim.appliedToProjection
              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
              : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-slate-100'
          }`}
        >
          {picPaySim.appliedToProjection
            ? `Simulação PicPay ativa (−${picPayResult.totalEliminatedInstallments} parcelas)`
            : 'Simular com amortização PicPay'}
        </button>
      </div>

      {/* 4 Snowball Phase Milestones */}
      <section
        aria-label="Marcos do efeito bola de neve"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4"
      >
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Dezembro 2026</p>
          <p className="font-numeric mt-2 text-xl font-bold text-rose-400">
            {formatBRL(decPoint.debtTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-300">Elimina Mercado Livre</p>
          <p className="mt-1 text-xs text-slate-500">
            Sobra base {formatBRL(decPoint.freeSurplus)} + 13º
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Janeiro 2027</p>
          <p className="font-numeric mt-2 text-xl font-bold text-rose-400">
            {formatBRL(janPoint.debtTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-300">Elimina compras da mãe</p>
          <p className="mt-1 text-xs text-slate-500">
            Sobra livre {formatBRL(janPoint.freeSurplus)} ({formatPercent(janPoint.surplusPercent)})
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Fevereiro a Junho 2027</p>
          <p className="font-numeric mt-2 text-xl font-bold text-amber-400">
            {formatBRL(febToJunPoint.debtTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-300">Apenas Pós + PicPay 1 e 2</p>
          <p className="mt-1 text-xs text-slate-500">
            Sobra livre {formatBRL(febToJunPoint.freeSurplus)} ({formatPercent(febToJunPoint.surplusPercent)})
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-emerald-400">Julho 2027 em diante</p>
          <p className="font-numeric mt-2 text-xl font-bold text-emerald-400">
            {formatBRL(julPoint.freeSurplus)}
          </p>
          <p className="mt-1 text-xs text-slate-200">
            Fim da Pós · Dívidas caem p/ {formatBRL(julPoint.debtTotal)}
          </p>
          <p className="mt-1 text-xs text-emerald-400/90">
            {formatPercent(julPoint.surplusPercent)} da renda líquida livre
          </p>
        </div>
      </section>

      {/* Interactive Snowball Bar Chart + Selected Month Inspector */}
      <section
        aria-label="Gráfico mensal de dívidas versus sobra livre"
        className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-50">
              Evolução Mensal: Dívidas vs. Sobra Livre
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Toque em qualquer mês para inspecionar a composição exata das parcelas.
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs text-slate-300">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" aria-hidden="true" />
              Dívidas
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
              Sobra livre
            </span>
          </div>
        </div>

        {/* Interactive Dual-Bar Chart */}
        <div className="mt-6 overflow-x-auto pb-2">
          <div className="relative min-w-[640px]">
            {/* Subtle horizontal reference lines */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-6 flex h-[180px] flex-col justify-between"
            >
              <div className="flex items-center gap-2 border-t border-dashed border-slate-800/80 pt-0.5">
                <span className="font-numeric text-[10px] text-slate-600">
                  {formatBRL(maxChartValue)}
                </span>
              </div>
              <div className="flex items-center gap-2 border-t border-dashed border-slate-800/60 pt-0.5">
                <span className="font-numeric text-[10px] text-slate-600">
                  {formatBRL(maxChartValue / 2)}
                </span>
              </div>
              <div className="border-t border-slate-800" />
            </div>

            <div className="relative z-10 grid grid-cols-13 gap-2">
              {projection.map((point, idx) => {
                const debtHeight = Math.max(4, (point.debtTotal / maxChartValue) * 180);
                const surplusHeight = Math.max(8, (point.freeSurplus / maxChartValue) * 180);
                const isSelected = idx === selectedIndex;

                return (
                  <button
                    key={point.key}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    aria-label={`Inspecionar ${point.fullLabel}: dívidas ${formatBRL(point.debtTotal)}, sobra livre ${formatBRL(point.freeSurplus)}`}
                    aria-pressed={isSelected}
                    className={`group flex flex-col items-center rounded-xl px-1 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      isSelected
                        ? 'bg-slate-800/85 ring-1 ring-slate-700'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <span
                      className={`font-numeric mb-1 h-4 text-[10px] font-semibold whitespace-nowrap ${
                        isSelected ? 'text-emerald-400' : 'text-transparent group-hover:text-slate-400'
                      }`}
                    >
                      R${Math.round(point.freeSurplus)}
                    </span>
                    <div className="flex h-[180px] items-end gap-1">
                      <div
                        className={`w-3 rounded-t-sm transition-all duration-200 ${
                          isSelected ? 'bg-rose-400' : 'bg-rose-500/75 group-hover:bg-rose-400'
                        }`}
                        style={{ height: `${debtHeight}px` }}
                      />
                      <div
                        className={`w-3 rounded-t-sm transition-all duration-200 ${
                          isSelected
                            ? 'bg-emerald-400'
                            : 'bg-emerald-500/80 group-hover:bg-emerald-400'
                        }`}
                        style={{ height: `${surplusHeight}px` }}
                      />
                    </div>
                    <span
                      className={`mt-2.5 text-[11px] font-medium whitespace-nowrap ${
                        isSelected ? 'text-slate-50' : 'text-slate-400'
                      }`}
                    >
                      {point.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Month Detail Inspector */}
        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 md:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-slate-400">Mês selecionado</p>
            <p className="mt-1 text-lg font-bold text-slate-50">{selected.fullLabel}</p>
            {selected.milestone && (
              <p className="mt-1 text-xs font-medium text-emerald-400">
                Marco: {selected.milestone}
              </p>
            )}
          </div>

          <div className="space-y-1 text-xs">
            <p className="font-medium text-slate-400">Composição das dívidas no mês</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-slate-300">
              {selected.debtBreakdown.mercadoLivre > 0 && (
                <span>ML: {formatBRL(selected.debtBreakdown.mercadoLivre)}</span>
              )}
              {selected.debtBreakdown.cartaoMae1 > 0 && (
                <span>Mãe 1: {formatBRL(selected.debtBreakdown.cartaoMae1)}</span>
              )}
              {selected.debtBreakdown.cartaoMae2 > 0 && (
                <span>Mãe 2: {formatBRL(selected.debtBreakdown.cartaoMae2)}</span>
              )}
              {selected.debtBreakdown.posGraduacao > 0 && (
                <span>Pós: {formatBRL(selected.debtBreakdown.posGraduacao)}</span>
              )}
              {selected.debtBreakdown.picPay1 > 0 && (
                <span>PicPay 1: {formatBRL(selected.debtBreakdown.picPay1)}</span>
              )}
              {selected.debtBreakdown.picPay2 > 0 && (
                <span>PicPay 2: {formatBRL(selected.debtBreakdown.picPay2)}</span>
              )}
            </div>
          </div>

          <div className="flex items-end justify-between md:flex-col md:items-end md:justify-center">
            <div className="md:text-right">
              <span className="block text-xs text-slate-400">Sobra mensal livre</span>
              <span className="font-numeric text-xl font-bold text-emerald-400">
                {formatBRL(selected.freeSurplus)}
              </span>
            </div>
            <span className="font-numeric text-xs text-slate-400">
              {formatPercent(selected.surplusPercent)} da renda · Acumulado 2027:{' '}
              <strong className="text-slate-200">{formatBRL(cumulative2027Surplus)}</strong>
            </span>
          </div>
        </div>
      </section>

      {/* Compact Timeline Table */}
      <section
        aria-label="Tabela mensal completa 2026-2027"
        className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
      >
        <div className="border-b border-slate-800 px-5 py-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-50">
            Linha do Tempo Mensal (Dez/26 — Dez/27)
          </h2>
          <span className="font-numeric text-xs text-emerald-400 font-medium">
            Potencial acumulado em 2027: {formatBRL(cumulative2027Surplus)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/50 text-xs font-medium text-slate-400">
                <th className="px-5 py-3">Mês</th>
                <th className="px-4 py-3 text-right">Dívidas</th>
                <th className="px-4 py-3 text-right">Custo Fixo</th>
                <th className="px-4 py-3 text-right">Sobra Livre</th>
                <th className="px-4 py-3 text-right">% Renda</th>
                <th className="px-5 py-3">Marco</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {projection.map((point, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <tr
                    key={point.key}
                    onClick={() => setSelectedIndex(idx)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-slate-800/60' : 'hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="px-5 py-3 font-medium text-slate-100 whitespace-nowrap">
                      {point.label}
                    </td>
                    <td className="font-numeric px-4 py-3 text-right text-rose-300">
                      {formatBRL(point.debtTotal)}
                    </td>
                    <td className="font-numeric px-4 py-3 text-right text-slate-400">
                      {formatBRL(point.fixedLivingExpenses)}
                    </td>
                    <td className="font-numeric px-4 py-3 text-right font-semibold text-emerald-400">
                      {formatBRL(point.freeSurplus)}
                    </td>
                    <td className="font-numeric px-4 py-3 text-right text-slate-300">
                      {formatPercent(point.surplusPercent)}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-400">
                      {point.milestone ?? 'Fluxo contínuo'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
