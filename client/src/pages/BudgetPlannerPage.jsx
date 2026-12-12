import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Pencil,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import {
  CURRENCY_CONFIG,
  EXPENSE_CATEGORIES,
  MONTH_NAMES,
  formatCurrency,
} from '../utils/format';

const BUDGET_CATEGORY_OPTIONS = ['Overall', ...EXPENSE_CATEGORIES];

export const BudgetPlannerPage = () => {
  const { user, updateUserState } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());

  const [budgets, setBudgets] = useState([]);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create/Edit Budget Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [category, setCategory] = useState('Overall');
  const [limitAmount, setLimitAmount] = useState('');
  const [warningThreshold, setWarningThreshold] = useState('80');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Quick Savings Target Edit
  const [savingsTarget, setSavingsTarget] = useState(String(user?.monthlySavingsTarget || 0));
  const [savingTarget, setSavingTarget] = useState(false);
  const [targetNotice, setTargetNotice] = useState('');

  const currency = user?.currency || 'INR';
  const currencySymbol = CURRENCY_CONFIG[currency]?.symbol || '₹';
  const isMidnight = user?.theme === 'midnight';

  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/budgets?month=${month}&year=${year}`);
      setBudgets(data.budgets || []);
      setTotalExpenses(data.totalMonthlyExpenses || 0);
    } catch (err) {
      setError(err.message || 'Unable to fetch budgets.');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  const openCreateModal = () => {
    setEditingBudget(null);
    setCategory('Overall');
    setLimitAmount('');
    setWarningThreshold('80');
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (b) => {
    setEditingBudget(b);
    setCategory(b.category);
    setLimitAmount(String(b.limitAmount));
    setWarningThreshold(String(b.warningThreshold || 80));
    setNotes(b.notes || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    setFormError('');
    const limit = Number(limitAmount);
    if (!Number.isFinite(limit) || limit <= 0) {
      setFormError('Budget limit must be greater than 0.');
      return;
    }

    setSaving(true);
    try {
      if (editingBudget?._id) {
        await apiRequest(`/budgets/${editingBudget._id}`, {
          method: 'PUT',
          body: {
            limitAmount: limit,
            warningThreshold: Number(warningThreshold) || 80,
            notes: notes.trim(),
          },
        });
      } else {
        await apiRequest('/budgets', {
          method: 'POST',
          body: {
            month,
            year,
            category,
            limitAmount: limit,
            warningThreshold: Number(warningThreshold) || 80,
            notes: notes.trim(),
          },
        });
      }
      setModalOpen(false);
      await fetchBudgets();
    } catch (err) {
      setFormError(err.message || 'Could not save budget.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBudget = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/budgets/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await fetchBudgets();
    } catch (err) {
      setError(err.message || 'Could not delete budget.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveTarget = async (e) => {
    e.preventDefault();
    const val = Number(savingsTarget);
    if (!Number.isFinite(val) || val < 0) {
      setTargetNotice('Enter a valid non-negative target.');
      return;
    }
    setSavingTarget(true);
    setTargetNotice('');
    try {
      const data = await apiRequest('/user/savings-target', {
        method: 'PATCH',
        body: { monthlySavingsTarget: val },
      });
      updateUserState(data.user);
      setTargetNotice('Monthly Savings Target saved!');
      setTimeout(() => setTargetNotice(''), 2500);
    } catch (err) {
      setTargetNotice(err.message || 'Could not save target.');
    } finally {
      setSavingTarget(false);
    }
  };

  const warnings = budgets.filter((b) => b.status === 'warning' || b.status === 'exceeded');

  const surfaceCard = isMidnight
    ? 'bg-[#1a103b]/85 border-violet-300/15 text-white'
    : 'bg-white/90 border-violet-200/70 text-[#171230] shadow-[0_10px_30px_rgba(109,40,217,0.08)]';

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display">Budget Planner</h1>
            <p className={`text-sm mt-1 ${isMidnight ? 'text-violet-200/80' : 'text-[#655b8a]'}`}>
              Plan monthly & category spending limits backed by real transaction totals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-violet-500/15 text-[#7c3aed] text-xs sm:text-sm font-semibold">
              <Calendar className="w-4 h-4" />
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="bg-transparent focus:outline-none cursor-pointer"
              >
                {MONTH_NAMES.map((name, i) => (
                  <option key={name} value={i + 1} className="text-[#171230]">
                    {name}
                  </option>
                ))}
              </select>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="bg-transparent focus:outline-none cursor-pointer"
              >
                {[now.getUTCFullYear() - 1, now.getUTCFullYear(), now.getUTCFullYear() + 1].map(
                  (y) => (
                    <option key={y} value={y} className="text-[#171230]">
                      {y}
                    </option>
                  )
                )}
              </select>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-xs sm:text-sm font-semibold shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Budget</span>
            </button>
          </div>
        </div>

        {/* Budget Warnings Banner */}
        {warnings.length > 0 && (
          <div className="rounded-2xl bg-amber-500/12 border border-amber-400/40 p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-bold text-amber-700">Budget Alerts for {MONTH_NAMES[month - 1]}</p>
              <ul className="space-y-0.5 opacity-90">
                {warnings.map((w) => (
                  <li key={w._id}>
                    <strong>{w.category}:</strong> {formatCurrency(w.spent, currency)} spent of{' '}
                    {formatCurrency(w.limitAmount, currency)} ({w.percent}% —{' '}
                    {w.status === 'exceeded' ? 'Limit Exceeded!' : 'Approaching Limit'})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Monthly Total Expenses + Quick Savings Target */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`rounded-3xl border p-5 ${surfaceCard}`}>
            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">
              Actual Expenses in {MONTH_NAMES[month - 1]} {year}
            </p>
            <p className="text-3xl font-extrabold font-display mt-2 text-[#7c3aed]">
              {formatCurrency(totalExpenses, currency)}
            </p>
            <p className="text-xs opacity-75 mt-1">
              Calculated directly from your recorded expense transactions.
            </p>
          </div>

          <form onSubmit={handleSaveTarget} className={`rounded-3xl border p-5 ${surfaceCard}`}>
            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">
              Monthly Savings Target ({currencySymbol})
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-2">
              <input
                type="number"
                min="0"
                step="any"
                value={savingsTarget}
                onChange={(e) => setSavingsTarget(e.target.value)}
                className="flex-1 min-w-32 px-3.5 py-2 rounded-xl border border-violet-300/60 text-sm font-bold text-[#171230] bg-white focus:outline-none focus:border-violet-500"
              />
              <button
                type="submit"
                disabled={savingTarget}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {savingTarget ? 'Saving...' : 'Update Target'}
              </button>
            </div>
            {targetNotice && (
              <p className="text-xs font-semibold text-emerald-500 mt-1.5">{targetNotice}</p>
            )}
          </form>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-600">
            {error}
          </div>
        )}

        {/* Budget Cards Grid */}
        {loading ? (
          <p className="py-12 text-center text-sm opacity-70">Loading budgets...</p>
        ) : budgets.length === 0 ? (
          <div className={`rounded-3xl border p-10 text-center space-y-3 ${surfaceCard}`}>
            <Target className="w-10 h-10 text-[#7c3aed] mx-auto opacity-80" />
            <h2 className="text-lg font-bold font-display">
              No budgets set for {MONTH_NAMES[month - 1]} {year}
            </h2>
            <p className="text-sm opacity-75 max-w-md mx-auto">
              Create an Overall monthly budget or category-specific limits (Food, Travel, Shopping,
              Education) to monitor spending progress automatically.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-sm font-semibold cursor-pointer"
            >
              + Create First Budget
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {budgets.map((b) => {
              const barColor =
                b.status === 'exceeded'
                  ? 'bg-rose-500'
                  : b.status === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9]';

              return (
                <div key={b._id} className={`rounded-3xl border p-5 flex flex-col justify-between ${surfaceCard}`}>
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-violet-500/12 text-[#7c3aed]">
                          {b.category === 'Overall' ? 'Overall Monthly Budget' : b.category}
                        </span>
                        <p className="text-2xl font-extrabold font-display mt-2">
                          {formatCurrency(b.limitAmount, currency)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(b)}
                          aria-label={`Edit ${b.category} budget`}
                          className="p-2 rounded-xl hover:bg-violet-500/15 text-[#7c3aed] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(b)}
                          aria-label={`Delete ${b.category} budget`}
                          className="p-2 rounded-xl hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                        <span>{b.percent}% used</span>
                        <span
                          className={
                            b.status === 'exceeded'
                              ? 'text-rose-500'
                              : b.status === 'warning'
                              ? 'text-amber-500'
                              : 'text-emerald-600'
                          }
                        >
                          {b.status === 'exceeded'
                            ? 'Exceeded'
                            : b.status === 'warning'
                            ? 'Warning'
                            : 'On Track'}
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-violet-200/45 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${Math.min(100, b.percent)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-violet-200/30 flex items-center justify-between text-xs font-semibold">
                    <span className="opacity-80">Spent: {formatCurrency(b.spent, currency)}</span>
                    <span className={b.remaining >= 0 ? 'text-emerald-600' : 'text-rose-500'}>
                      {b.remaining >= 0
                        ? `${formatCurrency(b.remaining, currency)} left`
                        : `${formatCurrency(Math.abs(b.remaining), currency)} over`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Budget Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0d0620]/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white text-[#171230] border border-violet-200 shadow-2xl p-6 relative">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 p-2 rounded-xl hover:bg-violet-50 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="text-xl font-bold font-display mb-1">
              {editingBudget ? `Edit ${editingBudget.category} Budget` : 'Create Monthly Budget'}
            </h2>
            <p className="text-xs text-[#6a618c] mb-5">
              {MONTH_NAMES[month - 1]} {year}
            </p>

            {formError && (
              <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveBudget} className="space-y-4">
              {!editingBudget && (
                <div>
                  <label className="block text-xs font-semibold text-[#473d6b] mb-1">
                    Budget Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-violet-200 text-sm bg-white focus:outline-none focus:border-violet-500"
                  >
                    {BUDGET_CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c === 'Overall' ? 'Overall (Total Monthly Budget)' : c}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#473d6b] mb-1">
                  Budget Limit ({currencySymbol}) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={limitAmount}
                  onChange={(e) => setLimitAmount(e.target.value)}
                  placeholder="10000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-violet-200 text-sm focus:outline-none focus:border-violet-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#473d6b] mb-1">
                  Warning Alert Threshold (%)
                </label>
                <input
                  type="number"
                  min="10"
                  max="100"
                  value={warningThreshold}
                  onChange={(e) => setWarningThreshold(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-violet-200 text-sm focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#473d6b] mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Dining + groceries cap"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-violet-200 text-sm focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-violet-200 text-sm font-medium text-[#524876] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Budget'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Budget"
        message={`Are you sure you want to delete your ${deleteTarget?.category} budget for ${MONTH_NAMES[month - 1]} ${year}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteBudget}
        loading={deleting}
      />
    </AppShell>
  );
};
