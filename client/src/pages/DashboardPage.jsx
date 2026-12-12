import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Calendar,
  Check,
  Minus,
  Pencil,
  PiggyBank,
  Plus,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '../components/AppShell';
import { TransactionModal } from '../components/TransactionModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import {
  CATEGORY_COLORS,
  CURRENCY_CONFIG,
  MONTH_NAMES,
  formatCurrency,
  formatShortDate,
} from '../utils/format';

export const DashboardPage = () => {
  const { user, updateUserState } = useAuth();
  const navigate = useNavigate();

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getUTCMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getUTCFullYear());

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Editable Monthly Savings Target state
  const [targetInput, setTargetInput] = useState('0');
  const [savingTarget, setSavingTarget] = useState(false);
  const [targetFeedback, setTargetFeedback] = useState('');

  // Transaction Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState('expense');
  const [editingTx, setEditingTx] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const currency = user?.currency || 'INR';
  const currencySymbol = CURRENCY_CONFIG[currency]?.symbol || '₹';
  const isMidnight = user?.theme === 'midnight';

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(
        `/dashboard/summary?month=${selectedMonth}&year=${selectedYear}`
      );
      setSummary(data);
      setTargetInput(String(data.kpis.monthlySavingsTarget ?? 0));
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const persistSavingsTarget = async (newValue) => {
    const numeric = Number(newValue);
    if (!Number.isFinite(numeric) || numeric < 0) {
      setTargetFeedback('Target must be a non-negative amount.');
      return;
    }
    setSavingTarget(true);
    setTargetFeedback('');
    try {
      const data = await apiRequest('/user/savings-target', {
        method: 'PATCH',
        body: { monthlySavingsTarget: numeric },
      });
      updateUserState(data.user);
      setTargetInput(String(data.monthlySavingsTarget));
      setTargetFeedback('Saved!');
      await fetchSummary();
      setTimeout(() => setTargetFeedback(''), 2000);
    } catch (err) {
      setTargetFeedback(err.message || 'Failed to update target.');
    } finally {
      setSavingTarget(false);
    }
  };

  const stepAmount = currency === 'INR' ? 500 : 50;
  const adjustTargetBy = (delta) => {
    const current = Number(targetInput) || 0;
    const next = Math.max(0, current + delta);
    setTargetInput(String(next));
    persistSavingsTarget(next);
  };

  const handleSaveTransaction = async (payload) => {
    if (editingTx?._id) {
      await apiRequest(`/transactions/${editingTx._id}`, {
        method: 'PUT',
        body: payload,
      });
    } else {
      await apiRequest('/transactions', {
        method: 'POST',
        body: payload,
      });
    }
    setEditingTx(null);
    await fetchSummary();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/transactions/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await fetchSummary();
    } catch (err) {
      setError(err.message || 'Could not delete transaction.');
    } finally {
      setDeleting(false);
    }
  };

  const surfaceCard = isMidnight
    ? 'bg-[#1a103b]/80 border-violet-300/15 text-white shadow-[0_12px_36px_rgba(0,0,0,0.35)]'
    : 'bg-white/90 border-violet-200/70 text-[#171230] shadow-[0_10px_30px_rgba(109,40,217,0.08)]';

  const kpis = summary?.kpis || {
    totalBalance: 0,
    totalIncome: 0,
    totalExpenses: 0,
    totalSavings: 0,
    monthlySavings: 0,
    monthlySavingsTarget: Number(user?.monthlySavingsTarget || 0),
    savingsProgressPercent: 0,
    savingsRemaining: Number(user?.monthlySavingsTarget || 0),
    deltas: { balancePct: 0, incomePct: 0, expensesPct: 0, savingsPct: 0 },
  };

  const overallBudget = summary?.overallBudget;
  const categoryBudgets = summary?.categoryBudgets || [];
  const spendingByCategory = summary?.spendingByCategory || [];
  const monthlyTrends = summary?.monthlyTrends || [];
  const recentTransactions = summary?.recentTransactions || [];
  const hasAnyTransactions = summary?.hasAnyTransactions ?? false;

  const yearChoices = [now.getUTCFullYear() - 1, now.getUTCFullYear(), now.getUTCFullYear() + 1];

  return (
    <AppShell alerts={summary?.alerts || []}>
      <div className="space-y-6">
        {/* TOP TITLE + PERIOD SELECTOR */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight">
              Smart Financial Management System
            </h1>
            <p className={`text-sm mt-1 ${isMidnight ? 'text-violet-200/80' : 'text-[#655b8a]'}`}>
              Take control of your finances, one step at a time ✨
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-[#5b21b6] to-[#7c3aed] text-white text-xs sm:text-sm font-semibold shadow-md">
              <Calendar className="w-4 h-4 shrink-0" />
              <select
                aria-label="Select Month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-transparent focus:outline-none cursor-pointer"
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1} className="text-[#171230]">
                    {name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Select Year"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-transparent focus:outline-none cursor-pointer"
              >
                {yearChoices.map((yr) => (
                  <option key={yr} value={yr} className="text-[#171230]">
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-600">
            {error}
          </div>
        )}

        {/* EMPTY STATE CTA WHEN USER HAS ZERO TRANSACTIONS */}
        {!loading && !hasAnyTransactions && (
          <div className="rounded-3xl bg-gradient-to-r from-[#7c3aed] via-[#6d28d9] to-[#4c1d95] text-white p-6 sm:p-8 shadow-[0_18px_45px_rgba(109,40,217,0.28)] flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ready to track real finances</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold font-display">
                Add your first transaction to unlock live insights
              </h2>
              <p className="text-sm text-violet-100/90">
                Your profile starts with {formatCurrency(user?.initialSavings || 0, currency)} in
                initial savings. Record your first income or expense to populate charts, budgets, and
                personalized Advisor analysis.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditingTx(null);
                  setTxModalType('expense');
                  setTxModalOpen(true);
                }}
                className="px-5 py-3 rounded-2xl bg-white text-[#5b21b6] font-bold text-sm shadow-lg hover:bg-violet-50 transition flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Your First Transaction</span>
              </button>
            </div>
          </div>
        )}

        {/* KPI SUMMARY CARDS ROW */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Total Balance */}
          <div
            className={`rounded-3xl border p-5 transition-transform hover:-translate-y-0.5 ${
              isMidnight
                ? 'bg-gradient-to-br from-[#2d1b69] to-[#1e1248] border-violet-300/20'
                : 'bg-gradient-to-br from-[#efeaff] to-[#e4dcff] border-violet-200/80 shadow-[0_10px_28px_rgba(124,58,237,0.1)]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#7c3aed] text-white flex items-center justify-center shadow-md">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <p className={`text-xs font-medium ${isMidnight ? 'text-violet-200' : 'text-[#5b5182]'}`}>
                    Total Balance
                  </p>
                  <p className="text-2xl font-extrabold font-display mt-0.5">
                    {formatCurrency(kpis.totalBalance, currency)}
                  </p>
                </div>
              </div>
              <TrendingUp className="w-4 h-4 text-[#7c3aed]" />
            </div>
            <p className={`text-xs font-semibold mt-3 ${kpis.deltas.balancePct >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
              {kpis.deltas.balancePct >= 0 ? '↑ +' : '↓ '}
              {kpis.deltas.balancePct}% vs last month
            </p>
          </div>

          {/* Total Income */}
          <div
            className={`rounded-3xl border p-5 transition-transform hover:-translate-y-0.5 ${
              isMidnight
                ? 'bg-gradient-to-br from-[#133834] to-[#0f2429] border-emerald-400/20'
                : 'bg-gradient-to-br from-[#e6fbf1] to-[#d5f6e6] border-emerald-200/80 shadow-[0_10px_28px_rgba(16,185,129,0.08)]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-md">
                  <ArrowUp className="w-5 h-5" />
                </div>
                <div>
                  <p className={`text-xs font-medium ${isMidnight ? 'text-emerald-200' : 'text-[#396857]'}`}>
                    Total Income
                  </p>
                  <p className="text-2xl font-extrabold font-display mt-0.5">
                    {formatCurrency(kpis.totalIncome, currency)}
                  </p>
                </div>
              </div>
              <BarChart3 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className={`text-xs font-semibold mt-3 ${kpis.deltas.incomePct >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
              {kpis.deltas.incomePct >= 0 ? '↑ +' : '↓ '}
              {kpis.deltas.incomePct}% vs last month
            </p>
          </div>

          {/* Total Expenses */}
          <div
            className={`rounded-3xl border p-5 transition-transform hover:-translate-y-0.5 ${
              isMidnight
                ? 'bg-gradient-to-br from-[#3f1731] to-[#281028] border-rose-400/20'
                : 'bg-gradient-to-br from-[#ffe8f1] to-[#ffd9e8] border-rose-200/80 shadow-[0_10px_28px_rgba(244,63,94,0.08)]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow-md">
                  <ArrowDown className="w-5 h-5" />
                </div>
                <div>
                  <p className={`text-xs font-medium ${isMidnight ? 'text-rose-200' : 'text-[#7c415a]'}`}>
                    Total Expenses
                  </p>
                  <p className="text-2xl font-extrabold font-display mt-0.5">
                    {formatCurrency(kpis.totalExpenses, currency)}
                  </p>
                </div>
              </div>
              <TrendingUp className="w-4 h-4 text-rose-500" />
            </div>
            <p className="text-xs font-semibold mt-3 text-rose-600">
              {kpis.deltas.expensesPct >= 0 ? '↑ +' : '↓ '}
              {kpis.deltas.expensesPct}% vs last month
            </p>
          </div>

          {/* Total Savings */}
          <div
            className={`rounded-3xl border p-5 transition-transform hover:-translate-y-0.5 ${
              isMidnight
                ? 'bg-gradient-to-br from-[#1f2354] to-[#17143b] border-indigo-400/25'
                : 'bg-gradient-to-br from-[#e9efff] to-[#dce4ff] border-indigo-200/80 shadow-[0_10px_28px_rgba(79,70,229,0.08)]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
                  <PiggyBank className="w-5 h-5" />
                </div>
                <div>
                  <p className={`text-xs font-medium ${isMidnight ? 'text-indigo-200' : 'text-[#434e7c]'}`}>
                    Total Savings
                  </p>
                  <p className="text-2xl font-extrabold font-display mt-0.5">
                    {formatCurrency(kpis.totalSavings, currency)}
                  </p>
                </div>
              </div>
              <Sparkles className="w-4 h-4 text-indigo-500" />
            </div>
            <p className={`text-xs font-semibold mt-3 ${isMidnight ? 'text-indigo-200' : 'text-indigo-700'}`}>
              This month net: {formatCurrency(kpis.monthlySavings, currency)}
            </p>
          </div>
        </section>

        {/* EDITABLE MONTHLY SAVINGS TARGET BAR */}
        <section className={`rounded-3xl border p-5 sm:p-6 ${surfaceCard}`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-violet-500/15 text-[#7c3aed] flex items-center justify-center">
                  <Target className="w-4 h-4" />
                </span>
                <h2 className="text-lg font-bold font-display">Monthly Savings Target</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-violet-500/15 text-[#7c3aed]">
                  {kpis.savingsProgressPercent}% Achieved
                </span>
              </div>
              <p className={`text-xs sm:text-sm ${isMidnight ? 'text-violet-200/80' : 'text-[#5f5584]'}`}>
                Saved this month:{' '}
                <strong className={isMidnight ? 'text-white' : 'text-[#171230]'}>
                  {formatCurrency(kpis.monthlySavings, currency)}
                </strong>{' '}
                • Remaining to target:{' '}
                <strong className="text-emerald-600">
                  {formatCurrency(kpis.savingsRemaining, currency)}
                </strong>
              </p>

              {/* Progress Bar */}
              <div className="w-full h-3 rounded-full bg-violet-200/50 overflow-hidden mt-2">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#8b5cf6] via-[#7c3aed] to-emerald-500 transition-all duration-500"
                  style={{ width: `${Math.max(0, Math.min(100, kpis.savingsProgressPercent))}%` }}
                />
              </div>
            </div>

            {/* + / - & Editable Target Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                aria-label="Decrease monthly savings target"
                disabled={savingTarget}
                onClick={() => adjustTargetBy(-stepAmount)}
                className="w-10 h-10 rounded-xl border border-violet-300/60 bg-violet-500/10 hover:bg-violet-500/20 text-[#7c3aed] flex items-center justify-center transition cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>

              <div className="relative flex items-center">
                <span className="absolute left-3 text-sm font-bold text-[#7c3aed]">
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  aria-label="Monthly savings target input"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') persistSavingsTarget(targetInput);
                  }}
                  className={`w-36 pl-7 pr-3 py-2 rounded-xl border text-sm font-bold focus:outline-none focus:ring-2 focus:ring-violet-500/30 ${
                    isMidnight
                      ? 'bg-[#251852] border-violet-300/30 text-white'
                      : 'bg-white border-violet-200 text-[#171230]'
                  }`}
                />
              </div>

              <button
                type="button"
                aria-label="Increase monthly savings target"
                disabled={savingTarget}
                onClick={() => adjustTargetBy(stepAmount)}
                className="w-10 h-10 rounded-xl border border-violet-300/60 bg-violet-500/10 hover:bg-violet-500/20 text-[#7c3aed] flex items-center justify-center transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={savingTarget}
                onClick={() => persistSavingsTarget(targetInput)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-xs sm:text-sm font-semibold shadow-sm hover:shadow-md transition flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{savingTarget ? 'Saving...' : 'Update Target'}</span>
              </button>

              {targetFeedback && (
                <span className="text-xs font-semibold text-emerald-500">{targetFeedback}</span>
              )}
            </div>
          </div>
        </section>

        {/* MIDDLE ROW: BUDGET PLANNER + SPENDING OVERVIEW DONUT */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Budget Planner Card (7 cols) */}
          <div className={`lg:col-span-7 rounded-3xl border p-6 ${surfaceCard}`}>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-violet-500/15 text-[#7c3aed] flex items-center justify-center">
                  <Target className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold font-display">Budget Planner</h2>
              </div>
              <Link
                to="/budget"
                className="px-3.5 py-1.5 rounded-full bg-violet-500/15 hover:bg-violet-500/25 text-[#7c3aed] text-xs font-semibold transition"
              >
                Set Budget
              </Link>
            </div>

            {overallBudget ? (
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-2xl font-extrabold font-display">
                    {formatCurrency(overallBudget.limitAmount, currency)}{' '}
                    <span className="text-sm font-medium opacity-70">/ month</span>
                  </p>
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 text-[#7c3aed] text-xs font-bold">
                    {overallBudget.percent}%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-violet-200/50 overflow-hidden my-3">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      overallBudget.status === 'exceeded'
                        ? 'bg-rose-500'
                        : overallBudget.status === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9]'
                    }`}
                    style={{ width: `${Math.min(100, overallBudget.percent)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="opacity-80">
                    {formatCurrency(overallBudget.spent, currency)} Spent
                  </span>
                  <span className={overallBudget.remaining >= 0 ? 'text-emerald-600' : 'text-rose-500'}>
                    {formatCurrency(Math.abs(overallBudget.remaining), currency)}{' '}
                    {overallBudget.remaining >= 0 ? 'Remaining' : 'Over Budget'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-violet-300/60 p-4 text-center">
                <p className="text-xs sm:text-sm opacity-80">
                  No Overall monthly budget set for {MONTH_NAMES[selectedMonth - 1]} {selectedYear}.
                </p>
                <Link
                  to="/budget"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#7c3aed] mt-1.5 hover:underline"
                >
                  <span>Create Monthly Budget</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            {/* Category-wise Budgets */}
            <div className="mt-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold uppercase tracking-wider opacity-70">
                  Category-wise Budget
                </p>
                <Link
                  to="/budget"
                  className="text-xs font-semibold text-[#7c3aed] hover:underline inline-flex items-center gap-1"
                >
                  <span>View Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {categoryBudgets.length === 0 ? (
                <p className="text-xs opacity-70">
                  Create category budgets (Food, Travel, Shopping, Education) in Budget Planner to track
                  category limits.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {categoryBudgets.slice(0, 4).map((b) => {
                    const color = CATEGORY_COLORS[b.category] || '#7c3aed';
                    return (
                      <div
                        key={b._id}
                        className={`rounded-2xl p-3 border ${
                          isMidnight ? 'bg-white/5 border-white/10' : 'bg-[#faf8ff] border-violet-100'
                        }`}
                      >
                        <p className="text-xs font-bold truncate">{b.category}</p>
                        <p className="text-[11px] opacity-75 mt-0.5 truncate">
                          {formatCurrency(b.spent, currency)} / {formatCurrency(b.limitAmount, currency)}
                        </p>
                        <div className="w-full h-1.5 rounded-full bg-violet-200/50 mt-2 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, b.percent)}%`,
                              backgroundColor: b.status === 'exceeded' ? '#f43f5e' : color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Spending Overview Donut Chart (5 cols) */}
          <div className={`lg:col-span-5 rounded-3xl border p-6 ${surfaceCard}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#7c3aed]" />
                <h2 className="text-lg font-bold font-display">Spending Overview</h2>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-violet-500/10 text-[#7c3aed]">
                {MONTH_NAMES[selectedMonth - 1]}
              </span>
            </div>

            {spendingByCategory.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center">
                <p className="text-sm font-semibold opacity-75">No expense data this month</p>
                <p className="text-xs opacity-60 mt-1">
                  Add an expense to visualize category distribution.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-3">
                <div className="h-52 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={spendingByCategory}
                        dataKey="amount"
                        nameKey="category"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={spendingByCategory.length > 1 ? 3 : 0}
                      >
                        {spendingByCategory.map((entry) => (
                          <Cell
                            key={entry.category}
                            fill={CATEGORY_COLORS[entry.category] || '#7c3aed'}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => formatCurrency(value, currency)}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #ddd6fe',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-sm font-extrabold font-display">
                      {formatCurrency(kpis.totalExpenses, currency, { compact: true })}
                    </span>
                    <span className="text-[10px] opacity-65">Total Expense</span>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                  {spendingByCategory.slice(0, 6).map((c) => (
                    <div key={c.category} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: CATEGORY_COLORS[c.category] || '#7c3aed' }}
                        />
                        <span className="truncate font-medium">{c.category}</span>
                      </div>
                      <span className="font-bold ml-2">{c.percentage}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* CHARTS ROW: INCOME VS EXPENSES + MONTHLY TRENDS & SAVINGS PROGRESS */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className={`rounded-3xl border p-6 ${surfaceCard}`}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold font-display">Income vs Expenses (6 Months)</h2>
              <Link to="/analytics" className="text-xs font-semibold text-[#7c3aed] hover:underline">
                Full Analytics →
              </Link>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                  <XAxis dataKey="shortLabel" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`rounded-3xl border p-6 ${surfaceCard}`}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold font-display">Monthly Financial & Savings Trends</h2>
              <span className="text-xs opacity-70">Net Savings vs Target</span>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrends}>
                  <defs>
                    <linearGradient id="savingsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                  <XAxis dataKey="shortLabel" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                  <Area
                    type="monotone"
                    dataKey="savings"
                    name="Monthly Savings"
                    stroke="#7c3aed"
                    strokeWidth={2.5}
                    fill="url(#savingsFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="target"
                    name="Savings Target"
                    stroke="#10b981"
                    strokeDasharray="5 5"
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* BOTTOM ROW: RECENT TRANSACTIONS + QUICK ACTIONS & MILESTONE BANNER */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Recent Transactions (8 cols) */}
          <div className={`lg:col-span-8 rounded-3xl border p-6 ${surfaceCard}`}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold font-display">Recent Transactions</h2>
              <Link
                to="/transactions"
                className="text-xs font-semibold text-[#7c3aed] hover:underline inline-flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm opacity-75">No transactions logged yet.</p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTx(null);
                    setTxModalType('expense');
                    setTxModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-xs font-semibold cursor-pointer"
                >
                  + Add Transaction
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[11px] uppercase tracking-wider opacity-65 border-b border-violet-200/40">
                      <th className="py-2.5 pr-3">Date</th>
                      <th className="py-2.5 pr-3">Title</th>
                      <th className="py-2.5 pr-3">Category</th>
                      <th className="py-2.5 pr-3">Amount</th>
                      <th className="py-2.5 pr-3">Type</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-violet-200/30 text-xs sm:text-sm">
                    {recentTransactions.map((tx) => (
                      <tr key={tx._id} className="hover:bg-violet-500/5 transition-colors">
                        <td className="py-3 pr-3 whitespace-nowrap opacity-80">
                          {formatShortDate(tx.date)}
                        </td>
                        <td className="py-3 pr-3 font-semibold">{tx.title}</td>
                        <td className="py-3 pr-3">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-violet-500/10 text-[#7c3aed]">
                            {tx.category}
                          </span>
                        </td>
                        <td
                          className={`py-3 pr-3 font-bold whitespace-nowrap ${
                            tx.type === 'income' ? 'text-emerald-600' : 'text-rose-500'
                          }`}
                        >
                          {tx.type === 'income' ? '+ ' : '- '}
                          {formatCurrency(tx.amount, currency)}
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              tx.type === 'income'
                                ? 'bg-emerald-500/15 text-emerald-600'
                                : 'bg-rose-500/15 text-rose-600'
                            }`}
                          >
                            {tx.type === 'income' ? 'Income' : 'Expense'}
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Edit ${tx.title}`}
                            onClick={() => {
                              setEditingTx(tx);
                              setTxModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg hover:bg-violet-500/15 text-[#7c3aed] mr-1 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${tx.title}`}
                            onClick={() => setDeleteTarget(tx)}
                            className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Quick Actions + Encouragement Banner (4 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <div className={`rounded-3xl border p-6 ${surfaceCard}`}>
              <div className="flex items-center gap-2 mb-4">
                <Zap className="w-4 h-4 text-[#7c3aed]" />
                <h2 className="text-lg font-bold font-display">Quick Actions</h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTx(null);
                    setTxModalType('expense');
                    setTxModalOpen(true);
                  }}
                  className="p-3 rounded-2xl bg-violet-500/12 hover:bg-violet-500/20 text-[#6d28d9] font-semibold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Add Expense</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingTx(null);
                    setTxModalType('income');
                    setTxModalOpen(true);
                  }}
                  className="p-3 rounded-2xl bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-700 font-semibold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Add Income</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/budget')}
                  className="p-3 rounded-2xl bg-indigo-500/12 hover:bg-indigo-500/20 text-indigo-700 font-semibold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer"
                >
                  <Target className="w-4 h-4 shrink-0" />
                  <span>Set Budget</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/advisor')}
                  className="p-3 rounded-2xl bg-fuchsia-500/12 hover:bg-fuchsia-500/20 text-fuchsia-700 font-semibold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Advisor</span>
                </button>
              </div>
            </div>

            {/* Real Savings Progress Trophy Card */}
            <div className="flex-1 rounded-3xl bg-gradient-to-br from-[#7c3aed] via-[#6d28d9] to-[#4c1d95] text-white p-6 shadow-[0_14px_34px_rgba(109,40,217,0.32)] flex items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Trophy className="w-6 h-6 text-amber-300 shrink-0" />
                  <h3 className="text-base font-bold font-display">
                    {kpis.savingsProgressPercent >= 100
                      ? 'Target Achieved!'
                      : kpis.savingsProgressPercent >= 50
                      ? "You're on track!"
                      : 'Keep Building Momentum'}
                  </h3>
                </div>
                <p className="text-xs text-violet-100/90 leading-relaxed">
                  {kpis.monthlySavingsTarget > 0
                    ? `You've reached ${kpis.savingsProgressPercent}% of your ${formatCurrency(
                        kpis.monthlySavingsTarget,
                        currency
                      )} monthly savings target.`
                    : 'Set a Monthly Savings Target above to measure your monthly progress.'}
                </p>
              </div>
              <TrendingUp className="w-10 h-10 text-violet-200/75 shrink-0" />
            </div>
          </div>
        </section>
      </div>

      <TransactionModal
        open={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
        initialTransaction={editingTx}
        defaultType={txModalType}
        currencySymbol={currencySymbol}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? Your balance and budgets will recalculate immediately.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
      />
    </AppShell>
  );
};
