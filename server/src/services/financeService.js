import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const getMonthBounds = (year, month) => {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  return { start, end };
};

const getPrevMonth = (year, month) => {
  if (month === 1) return { year: year - 1, month: 12 };
  return { year, month: month - 1 };
};

const calcDeltaPct = (current, previous) => {
  if (previous === 0 && current === 0) return 0;
  if (previous === 0) return current > 0 ? 100 : -100;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
};

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const getDashboardSummary = async (user, { month, year }) => {
  const userId = new mongoose.Types.ObjectId(user._id);
  const now = new Date();
  const targetYear = Number(year) || now.getUTCFullYear();
  const targetMonth = Number(month) || now.getUTCMonth() + 1;

  const { start: monthStart, end: monthEnd } = getMonthBounds(targetYear, targetMonth);
  const prev = getPrevMonth(targetYear, targetMonth);
  const { start: prevStart, end: prevEnd } = getMonthBounds(prev.year, prev.month);

  // 6-month trend window ending at targetMonth/targetYear
  const trendStartMonthOffset = targetMonth - 6;
  const trendStartDate = new Date(Date.UTC(targetYear, trendStartMonthOffset, 1, 0, 0, 0, 0));

  const [allTimeAgg, monthAgg, prevAgg, categoryAgg, trendAgg, budgets, recentTransactions, totalTxCount] =
    await Promise.all([
      Transaction.aggregate([
        { $match: { userId } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { userId, date: { $gte: monthStart, $lt: monthEnd } } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { userId, date: { $gte: prevStart, $lt: prevEnd } } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { userId, type: 'expense', date: { $gte: monthStart, $lt: monthEnd } } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { userId, date: { $gte: trendStartDate, $lt: monthEnd } } },
        {
          $group: {
            _id: {
              year: { $year: { date: '$date', timezone: 'UTC' } },
              month: { $month: { date: '$date', timezone: 'UTC' } },
              type: '$type',
            },
            total: { $sum: '$amount' },
          },
        },
      ]),
      Budget.find({ userId, month: targetMonth, year: targetYear }).sort({ category: 1 }).lean(),
      Transaction.find({ userId }).sort({ date: -1, createdAt: -1 }).limit(6).lean(),
      Transaction.countDocuments({ userId }),
    ]);

  const mapTotals = (rows) => {
    const out = { income: 0, expense: 0 };
    for (const r of rows) {
      if (r._id === 'income') out.income = round2(r.total);
      if (r._id === 'expense') out.expense = round2(r.total);
    }
    return out;
  };

  const allTotals = mapTotals(allTimeAgg);
  const currTotals = mapTotals(monthAgg);
  const prevTotals = mapTotals(prevAgg);

  const initialSavings = Number(user.initialSavings || 0);
  const totalBalance = round2(initialSavings + allTotals.income - allTotals.expense);
  const totalSavings = round2(Math.max(0, totalBalance));

  const monthlyIncome = currTotals.income;
  const monthlyExpenses = currTotals.expense;
  const monthlySavings = round2(monthlyIncome - monthlyExpenses);

  const prevSavings = round2(prevTotals.income - prevTotals.expense);
  const prevBalanceSnapshot = round2(totalBalance - monthlySavings);

  const monthlySavingsTarget = Number(user.monthlySavingsTarget || 0);
  const savingsProgressPercent =
    monthlySavingsTarget > 0
      ? Math.min(100, Math.max(0, Math.round((monthlySavings / monthlySavingsTarget) * 100)))
      : 0;
  const savingsRemaining = Math.max(0, round2(monthlySavingsTarget - monthlySavings));

  const categorySpendMap = {};
  const totalMonthlyCategorySpend = categoryAgg.reduce((acc, c) => acc + c.total, 0);
  const spendingByCategory = categoryAgg.map((c) => {
    categorySpendMap[c._id] = round2(c.total);
    return {
      category: c._id,
      amount: round2(c.total),
      count: c.count,
      percentage: totalMonthlyCategorySpend > 0 ? round2((c.total / totalMonthlyCategorySpend) * 100) : 0,
    };
  });

  // Enrich budgets with real spending
  const enrichedBudgets = budgets.map((b) => {
    const spent =
      b.category === 'Overall' ? monthlyExpenses : round2(categorySpendMap[b.category] || 0);
    const remaining = round2(b.limitAmount - spent);
    const percent = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
    let status = 'healthy';
    if (percent >= 100) status = 'exceeded';
    else if (percent >= (b.warningThreshold || 80)) status = 'warning';

    return {
      ...b,
      spent,
      remaining,
      percent,
      status,
    };
  });

  const overallBudget = enrichedBudgets.find((b) => b.category === 'Overall') || null;
  const categoryBudgets = enrichedBudgets.filter((b) => b.category !== 'Overall');

  // Build continuous 6-month series
  const trendMap = {};
  for (const row of trendAgg) {
    const key = `${row._id.year}-${row._id.month}`;
    if (!trendMap[key]) trendMap[key] = { income: 0, expenses: 0 };
    if (row._id.type === 'income') trendMap[key].income = round2(row.total);
    if (row._id.type === 'expense') trendMap[key].expenses = round2(row.total);
  }

  const monthlyTrends = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(targetYear, targetMonth - 1 - i, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const key = `${y}-${m}`;
    const entry = trendMap[key] || { income: 0, expenses: 0 };
    monthlyTrends.push({
      year: y,
      month: m,
      label: `${MONTH_SHORT[m - 1]} ${String(y).slice(-2)}`,
      shortLabel: MONTH_SHORT[m - 1],
      income: entry.income,
      expenses: entry.expenses,
      savings: round2(entry.income - entry.expenses),
      target: monthlySavingsTarget,
    });
  }

  // Real Alerts
  const alerts = [];
  if (user.notifications?.budgetWarnings !== false) {
    for (const b of enrichedBudgets) {
      if (b.status === 'exceeded') {
        alerts.push({
          id: `budget-exceeded-${b._id}`,
          severity: 'danger',
          title: `${b.category} budget exceeded`,
          message: `Spent ${b.spent} out of ${b.limitAmount} (${b.percent}%).`,
        });
      } else if (b.status === 'warning') {
        alerts.push({
          id: `budget-warning-${b._id}`,
          severity: 'warning',
          title: `${b.category} budget at ${b.percent}%`,
          message: `Only ${Math.max(0, b.remaining)} left in your ${b.category} budget.`,
        });
      }
    }
  }
  if (user.notifications?.savingsMilestones !== false && monthlySavingsTarget > 0) {
    if (monthlySavings >= monthlySavingsTarget) {
      alerts.push({
        id: 'savings-target-achieved',
        severity: 'success',
        title: 'Monthly savings target achieved!',
        message: `You saved ${monthlySavings} against your target of ${monthlySavingsTarget}.`,
      });
    }
  }

  const goalTargetAmount = Number(user.targetAmount || 0);
  const goalProgressPercent =
    goalTargetAmount > 0 ? Math.min(100, Math.round((totalSavings / goalTargetAmount) * 100)) : 0;

  return {
    period: {
      month: targetMonth,
      year: targetYear,
      label: `${MONTH_SHORT[targetMonth - 1]} ${targetYear}`,
    },
    hasAnyTransactions: totalTxCount > 0,
    totalTransactionsCount: totalTxCount,
    kpis: {
      totalBalance,
      totalIncome: monthlyIncome,
      totalExpenses: monthlyExpenses,
      totalSavings,
      allTimeIncome: allTotals.income,
      allTimeExpenses: allTotals.expense,
      monthlyIncome,
      monthlyExpenses,
      monthlySavings,
      monthlySavingsTarget,
      savingsProgressPercent,
      savingsRemaining,
      goalName: user.savingsGoal || 'Financial Goal',
      goalTargetAmount,
      goalProgressPercent,
      deltas: {
        balancePct: calcDeltaPct(totalBalance, prevBalanceSnapshot),
        incomePct: calcDeltaPct(monthlyIncome, prevTotals.income),
        expensesPct: calcDeltaPct(monthlyExpenses, prevTotals.expense),
        savingsPct: calcDeltaPct(monthlySavings, prevSavings),
      },
    },
    overallBudget,
    categoryBudgets,
    spendingByCategory,
    monthlyTrends,
    recentTransactions,
    alerts,
  };
};

export const getAnalyticsData = async (user, { range = '6m', startDate, endDate }) => {
  const userId = new mongoose.Types.ObjectId(user._id);
  const now = new Date();
  let start;
  let end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  if (range === 'custom' && startDate && endDate) {
    start = new Date(startDate);
    end = new Date(endDate);
    end.setUTCHours(23, 59, 59, 999);
  } else {
    const monthsBack =
      range === '1m' ? 0 : range === '3m' ? 2 : range === '1y' ? 11 : 5;
    start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsBack, 1));
  }

  const currentMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const currentMonthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const prevMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));

  const [rangeTx, currentMonthTx, prevMonthTx] = await Promise.all([
    Transaction.find({ userId, date: { $gte: start, $lte: end } }).sort({ date: 1 }).lean(),
    Transaction.find({ userId, date: { $gte: currentMonthStart, $lt: currentMonthEnd } }).lean(),
    Transaction.find({ userId, date: { $gte: prevMonthStart, $lt: currentMonthStart } }).lean(),
  ]);

  let totalIncome = 0;
  let totalExpenses = 0;
  const categoryTotals = {};
  const monthlyBucket = {};
  const paymentMethodTotals = {};

  for (const tx of rangeTx) {
    const d = new Date(tx.date);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    if (!monthlyBucket[key]) {
      monthlyBucket[key] = {
        key,
        year: d.getUTCFullYear(),
        month: d.getUTCMonth() + 1,
        label: `${MONTH_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
        shortLabel: MONTH_SHORT[d.getUTCMonth()],
        income: 0,
        expenses: 0,
      };
    }

    if (tx.type === 'income') {
      totalIncome += tx.amount;
      monthlyBucket[key].income = round2(monthlyBucket[key].income + tx.amount);
    } else {
      totalExpenses += tx.amount;
      monthlyBucket[key].expenses = round2(monthlyBucket[key].expenses + tx.amount);
      categoryTotals[tx.category] = round2((categoryTotals[tx.category] || 0) + tx.amount);
      const pm = tx.paymentMethod || 'Other';
      paymentMethodTotals[pm] = round2((paymentMethodTotals[pm] || 0) + tx.amount);
    }
  }

  totalIncome = round2(totalIncome);
  totalExpenses = round2(totalExpenses);
  const netSavings = round2(totalIncome - totalExpenses);
  const savingsRate = totalIncome > 0 ? round2((netSavings / totalIncome) * 100) : 0;

  const spendingByCategory = Object.entries(categoryTotals)
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: totalExpenses > 0 ? round2((amount / totalExpenses) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const highestSpendingCategory = spendingByCategory[0] || null;

  const monthlySeries = Object.values(monthlyBucket)
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((m) => ({
      ...m,
      savings: round2(m.income - m.expenses),
      target: Number(user.monthlySavingsTarget || 0),
    }));

  const summarizeMonth = (list) => {
    const out = { income: 0, expenses: 0, categories: {} };
    for (const tx of list) {
      if (tx.type === 'income') out.income += tx.amount;
      else {
        out.expenses += tx.amount;
        out.categories[tx.category] = round2((out.categories[tx.category] || 0) + tx.amount);
      }
    }
    out.income = round2(out.income);
    out.expenses = round2(out.expenses);
    out.savings = round2(out.income - out.expenses);
    return out;
  };

  const currSummary = summarizeMonth(currentMonthTx);
  const prevSummary = summarizeMonth(prevMonthTx);

  const allCats = Array.from(
    new Set([...Object.keys(currSummary.categories), ...Object.keys(prevSummary.categories)])
  );
  const categoryComparison = allCats
    .map((category) => {
      const current = currSummary.categories[category] || 0;
      const previous = prevSummary.categories[category] || 0;
      return {
        category,
        current,
        previous,
        changePct: calcDeltaPct(current, previous),
      };
    })
    .sort((a, b) => b.current - a.current);

  return {
    range,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    transactionCount: rangeTx.length,
    summary: {
      totalIncome,
      totalExpenses,
      netSavings,
      savingsRate,
      highestSpendingCategory,
      monthlySavingsTarget: Number(user.monthlySavingsTarget || 0),
    },
    monthlySeries,
    spendingByCategory,
    paymentMethods: Object.entries(paymentMethodTotals).map(([method, amount]) => ({
      method,
      amount,
    })),
    monthlyComparison: {
      currentMonth: {
        label: `${MONTH_SHORT[now.getUTCMonth()]} ${now.getUTCFullYear()}`,
        ...currSummary,
      },
      previousMonth: {
        label: `${MONTH_SHORT[(now.getUTCMonth() + 11) % 12]} ${
          now.getUTCMonth() === 0 ? now.getUTCFullYear() - 1 : now.getUTCFullYear()
        }`,
        ...prevSummary,
      },
      incomeChangePct: calcDeltaPct(currSummary.income, prevSummary.income),
      expenseChangePct: calcDeltaPct(currSummary.expenses, prevSummary.expenses),
      savingsChangePct: calcDeltaPct(currSummary.savings, prevSummary.savings),
      categoryComparison,
    },
  };
};
