import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_Q1_INCOME,
  BASE_Q2_INCOME,
  INITIAL_DEC_2026_EXPENSES,
  INITIAL_FEB_2027_EXPENSES,
  INITIAL_JAN_2027_EXPENSES,
  INITIAL_THIRTEENTH_ITEMS,
} from '../data/initialData';
import {
  calculateFortnightSummary,
  calculateMonthlySummary,
  calculateThirteenthSummary,
  generateProjection2027,
  simulatePicPayAmortization,
} from './finance';

test('December 2026 baseline cash flow reconciles to exact cent', () => {
  const summary = calculateMonthlySummary(
    INITIAL_DEC_2026_EXPENSES,
    BASE_Q1_INCOME,
    BASE_Q2_INCOME,
  );

  assert.equal(summary.totalIncome, 3600);
  // 1ª Quinzena: 645 + 150 + 30 + 300 + 250 + 84.50 + 200 + 17.50 = 1677.00
  assert.equal(summary.q1.plannedTotal, 1677);
  assert.equal(summary.q1.projectedFreeBalance, 223);
  assert.equal(summary.q1.remainingAfterPaid, 1900);

  // 2ª Quinzena: 300 + 65 + 30 + 15 + 27 + 128.19 + 95.60 + 84.18 + 200 + 17.50 = 962.47
  assert.equal(summary.q2.plannedTotal, 962.47);
  assert.equal(summary.q2.projectedFreeBalance, 737.53);
  assert.equal(summary.q2.remainingAfterPaid, 1700);

  // Monthly totals
  assert.equal(summary.plannedExpenses, 2639.47);
  assert.equal(summary.projectedNetSurplus, 960.53);
  assert.equal(summary.totalPaid, 0);
});

test('Marking an expense as paid deducts immediately from fortnight available balance', () => {
  const updated = INITIAL_DEC_2026_EXPENSES.map((item) =>
    item.id === 'dec-moradia' ? { ...item, paid: true } : item,
  );

  const q1 = calculateFortnightSummary(updated, 'q1', BASE_Q1_INCOME);
  assert.equal(q1.paidTotal, 645);
  assert.equal(q1.remainingAfterPaid, 1255);
  assert.equal(q1.paidCount, 1);
});

test('13th salary extra entries and pending internet bill yield exact R$ 1.026,94 net surplus', () => {
  const summary = calculateThirteenthSummary(INITIAL_THIRTEENTH_ITEMS);
  assert.equal(summary.totalExpectedIncome, 1091.94);
  assert.equal(summary.totalPendingDebts, 65);
  assert.equal(summary.netExtraordinarySurplus, 1026.94);
});

test('January and February 2027 monthly templates reflect scheduled debt changes', () => {
  const jan = calculateMonthlySummary(INITIAL_JAN_2027_EXPENSES, BASE_Q1_INCOME, BASE_Q2_INCOME);
  // Living 1967 + Jan debts 550.04 = 2517.04
  assert.equal(jan.plannedExpenses, 2517.04);
  assert.equal(jan.projectedNetSurplus, 1082.96);

  const feb = calculateMonthlySummary(INITIAL_FEB_2027_EXPENSES, BASE_Q1_INCOME, BASE_Q2_INCOME);
  // Living 1967 + Feb debts 367.44 = 2334.44
  assert.equal(feb.plannedExpenses, 2334.44);
  assert.equal(feb.projectedNetSurplus, 1265.56);
});

test('PicPay amortization simulator calculates discounted installments and interest saved', () => {
  const sim = simulatePicPayAmortization({
    target: 'picpay1',
    contribution: 1000,
    discountPercent: 30,
    appliedToProjection: false,
  });

  // 128.19 * 0.7 = 89.733 -> floor(1000 / 89.733) = 11 installments
  assert.equal(sim.picPay1Eliminated, 11);
  assert.equal(sim.picPay1RemainingAfter, 1);
  assert.equal(sim.nominalEliminated, 1410.09);
  assert.equal(sim.effectiveCost, 987.06);
  assert.equal(sim.interestSaved, 423.03);
  assert.equal(sim.leftoverCash, 12.94);
});

test('PicPay combined mode spills over remaining cash from PicPay 1 to PicPay 2', () => {
  const sim = simulatePicPayAmortization({
    target: 'combinado',
    contribution: 1500,
    discountPercent: 30,
    appliedToProjection: true,
  });

  // All 12 installments of PicPay 1 cost 12 * 89.733 = 1076.80 -> remaining ~423.20
  // PicPay 2 discounted = 95.60 * 0.7 = 66.92 -> floor(423.20 / 66.92) = 6 installments
  assert.equal(sim.picPay1Eliminated, 12);
  assert.equal(sim.picPay1RemainingAfter, 0);
  assert.equal(sim.picPay2Eliminated, 6);
  assert.equal(sim.picPay2RemainingAfter, 42);
});

test('2027 snowball projection matches exact monthly milestones', () => {
  const projection = generateProjection2027(false);
  assert.equal(projection.length, 13);

  // Dez/26: R$ 642,47 debts
  assert.equal(projection[0].label, 'Dez/26');
  assert.equal(projection[0].debtTotal, 642.47);
  assert.equal(projection[0].freeSurplus, 960.53);

  // Jan/27: R$ 550,04 debts
  assert.equal(projection[1].label, 'Jan/27');
  assert.equal(projection[1].debtTotal, 550.04);
  assert.equal(projection[1].freeSurplus, 1082.96);

  // Fev/27 to Jun/27: R$ 367,44 debts
  for (let i = 2; i <= 6; i++) {
    assert.equal(projection[i].debtTotal, 367.44);
    assert.equal(projection[i].freeSurplus, 1265.56);
  }

  // Jul/27 to Nov/27: R$ 223,79 debts, surplus > R$ 1.400 (39.1%)
  for (let i = 7; i <= 11; i++) {
    assert.equal(projection[i].debtTotal, 223.79);
    assert.equal(projection[i].freeSurplus, 1409.21);
    assert.ok(projection[i].surplusPercent >= 39);
  }

  // Applying PicPay simulation eliminates PicPay 1 from later months
  const sim = simulatePicPayAmortization({
    target: 'picpay1',
    contribution: 1000,
    discountPercent: 30,
    appliedToProjection: true,
  });
  const withSim = generateProjection2027(true, sim);
  // Only 1 installment left on PicPay 1 (Dec/26), so from Jan/27 PicPay 1 is 0!
  assert.equal(withSim[1].debtBreakdown.picPay1, 0);
  assert.equal(withSim[7].debtTotal, 95.6);
  assert.equal(withSim[7].freeSurplus, 1537.4);
});
