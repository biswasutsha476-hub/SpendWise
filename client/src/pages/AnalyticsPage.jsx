import React, { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Flame, PiggyBank, TrendingDown, TrendingUp } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import { CATEGORY_COLORS, formatCurrency } from '../utils/format';

const RANGE_OPTIONS = [
  { id: '1m', label: 'This Month' },
  { id: '3m', label: '3 Months' },
  { id: '6m', label: '6 Months' },
  { id: '1y', label: '1 Year' },
  { id: 'custom', label: 'Custom' },
];

export const AnalyticsPage = () => {
  const { user } = useAuth();
  const [range, setRange] = useState('6m');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currency = user?.currency || 'INR';
  const isMidnight = user?.theme === 'midnight';

  const fetchAnalytics = useCallback(async () => {
    if (range === 'custom' && (!startDate || !endDate)) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ range });
      if (range === 'custom') {
        qs.set('startDate', startDate);
        qs.set('endDate', endDate);
      }
      const res = await apiRequest(`/dashboard/analytics?${qs.toString()}`);
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const surfaceCard = isMidnight
    ? 'bg-[#1a103b]/85 border-violet-300/15 text-white'
    : 'bg-white/90 border-violet-200/70 text-[#171230] shadow-[0_10px_30px_rgba(109,40,217,0.08)]';

  const summary = data?.summary || {
    totalIncome: 0,
    totalExpenses: 0,
    netSavings: 0,
    savingsRate: 0,
    highestSpendingCategory: null,
  };
  const monthlySeries = data?.monthlySeries || [];
  const spendingByCategory = data?.spendingByCategory || [];
  const comparison = data?.monthlyComparison;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header + Range Filter */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display">Analytics</h1>
            <p className={`text-sm mt-1 ${isMidnight ? 'text-violet-200/80' : 'text-[#655b8a]'}`}>
              Interactive financial trends, category breakdowns, and month-over-month comparisons.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap p-1 rounded-2xl bg-violet-500/12 gap-1">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    range === opt.id
                      ? 'bg-[#7c3aed] text-white shadow-sm'
                      : isMidnight
                      ? 'text-violet-200 hover:bg-white/10'
                      : 'text-[#453a6b] hover:bg-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {range === 'custom' && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-violet-300 text-xs text-[#171230] bg-white"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-violet-300 text-xs text-[#171230] bg-white"
                />
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-600">
            {error}
          </div>
        )}

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className={`rounded-3xl border p-5 ${surfaceCard}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold opacity-70">Period Income</span>
              <TrendingUp className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-extrabold font-display mt-2 text-emerald-600">
              {formatCurrency(summary.totalIncome, currency)}
            </p>
          </div>

          <div className={`rounded-3xl border p-5 ${surfaceCard}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold opacity-70">Period Expenses</span>
              <TrendingDown className="w-4 h-4 text-rose-500" />
            </div>
            <p className="text-2xl font-extrabold font-display mt-2 text-rose-500">
              {formatCurrency(summary.totalExpenses, currency)}
            </p>
          </div>

          <div className={`rounded-3xl border p-5 ${surfaceCard}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold opacity-70">Net Savings & Rate</span>
              <PiggyBank className="w-4 h-4 text-[#7c3aed]" />
            </div>
            <p className="text-2xl font-extrabold font-display mt-2 text-[#7c3aed]">
              {formatCurrency(summary.netSavings, currency)}
            </p>
            <p className="text-xs opacity-75 mt-1">Savings Rate: {summary.savingsRate}%</p>
          </div>

          <div className={`rounded-3xl border p-5 ${surfaceCard}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold opacity-70">Highest Spending Category</span>
              <Flame className="w-4 h-4 text-amber-500" />
            </div>
            {summary.highestSpendingCategory ? (
              <>
                <p className="text-xl font-extrabold font-display mt-2">
                  {summary.highestSpendingCategory.category}
                </p>
                <p className="text-xs opacity-75 mt-1">
                  {formatCurrency(summary.highestSpendingCategory.amount, currency)} (
                  {summary.highestSpendingCategory.percentage}%)
                </p>
              </>
            ) : (
              <p className="text-sm opacity-70 mt-3">No expense records yet</p>
            )}
          </div>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm opacity-70">Computing real-time analytics...</p>
        ) : (
          <>
            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className={`rounded-3xl border p-6 ${surfaceCard}`}>
                <h2 className="text-lg font-bold font-display mb-4">Income vs Expenses</h2>
                {monthlySeries.length === 0 ? (
                  <p className="py-16 text-center text-xs opacity-70">
                    No transactions recorded in this date window.
                  </p>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlySeries}>
                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                        <XAxis dataKey="shortLabel" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                        <Legend />
                        <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="expenses" name="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className={`rounded-3xl border p-6 ${surfaceCard}`}>
                <h2 className="text-lg font-bold font-display mb-4">Savings Trends vs Target</h2>
                {monthlySeries.length === 0 ? (
                  <p className="py-16 text-center text-xs opacity-70">
                    Add transactions to view monthly savings trends.
                  </p>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlySeries}>
                        <defs>
                          <linearGradient id="analyticsSav" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.45} />
                            <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                        <XAxis dataKey="shortLabel" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="savings"
                          name="Net Savings"
                          stroke="#7c3aed"
                          strokeWidth={2.5}
                          fill="url(#analyticsSav)"
                        />
                        <Area
                          type="monotone"
                          dataKey="target"
                          name="Target"
                          stroke="#10b981"
                          strokeDasharray="5 5"
                          fill="none"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Spending by Category + Monthly Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className={`lg:col-span-5 rounded-3xl border p-6 ${surfaceCard}`}>
                <h2 className="text-lg font-bold font-display mb-4">Spending by Category</h2>
                {spendingByCategory.length === 0 ? (
                  <p className="py-16 text-center text-xs opacity-70">No expenses in this range.</p>
                ) : (
                  <div className="space-y-4">
                    <div className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={spendingByCategory}
                            dataKey="amount"
                            nameKey="category"
                            innerRadius={48}
                            outerRadius={78}
                            paddingAngle={spendingByCategory.length > 1 ? 3 : 0}
                          >
                            {spendingByCategory.map((c) => (
                              <Cell
                                key={c.category}
                                fill={CATEGORY_COLORS[c.category] || '#7c3aed'}
                              />
                            ))}
                          </Pie>
                          <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-2">
                      {spendingByCategory.map((c) => (
                        <div key={c.category} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: CATEGORY_COLORS[c.category] || '#7c3aed' }}
                            />
                            <span className="font-semibold">{c.category}</span>
                          </div>
                          <span>
                            {formatCurrency(c.amount, currency)} ({c.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className={`lg:col-span-7 rounded-3xl border p-6 ${surfaceCard}`}>
                <h2 className="text-lg font-bold font-display mb-4">Monthly Comparison</h2>
                {comparison && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-2xl bg-emerald-500/10 p-3.5">
                        <p className="text-xs opacity-75">Income vs Last Month</p>
                        <p className="text-lg font-extrabold text-emerald-600 mt-0.5">
                          {comparison.incomeChangePct >= 0 ? '+' : ''}
                          {comparison.incomeChangePct}%
                        </p>
                        <p className="text-[11px] opacity-70">
                          {formatCurrency(comparison.currentMonth.income, currency)} vs{' '}
                          {formatCurrency(comparison.previousMonth.income, currency)}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-rose-500/10 p-3.5">
                        <p className="text-xs opacity-75">Expenses vs Last Month</p>
                        <p className="text-lg font-extrabold text-rose-500 mt-0.5">
                          {comparison.expenseChangePct >= 0 ? '+' : ''}
                          {comparison.expenseChangePct}%
                        </p>
                        <p className="text-[11px] opacity-70">
                          {formatCurrency(comparison.currentMonth.expenses, currency)} vs{' '}
                          {formatCurrency(comparison.previousMonth.expenses, currency)}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-violet-500/10 p-3.5">
                        <p className="text-xs opacity-75">Savings vs Last Month</p>
                        <p className="text-lg font-extrabold text-[#7c3aed] mt-0.5">
                          {comparison.savingsChangePct >= 0 ? '+' : ''}
                          {comparison.savingsChangePct}%
                        </p>
                        <p className="text-[11px] opacity-70">
                          {formatCurrency(comparison.currentMonth.savings, currency)} vs{' '}
                          {formatCurrency(comparison.previousMonth.savings, currency)}
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="text-[11px] uppercase tracking-wider opacity-65 border-b border-violet-200/40">
                            <th className="py-2 pr-3">Category</th>
                            <th className="py-2 pr-3">{comparison.currentMonth.label}</th>
                            <th className="py-2 pr-3">{comparison.previousMonth.label}</th>
                            <th className="py-2 text-right">Change</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-violet-200/30">
                          {comparison.categoryComparison.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="py-6 text-center opacity-70">
                                No category expense comparison available yet.
                              </td>
                            </tr>
                          ) : (
                            comparison.categoryComparison.map((row) => (
                              <tr key={row.category}>
                                <td className="py-2.5 pr-3 font-semibold">{row.category}</td>
                                <td className="py-2.5 pr-3">
                                  {formatCurrency(row.current, currency)}
                                </td>
                                <td className="py-2.5 pr-3 opacity-75">
                                  {formatCurrency(row.previous, currency)}
                                </td>
                                <td
                                  className={`py-2.5 text-right font-bold ${
                                    row.changePct <= 0 ? 'text-emerald-600' : 'text-rose-500'
                                  }`}
                                >
                                  {row.changePct >= 0 ? '+' : ''}
                                  {row.changePct}%
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
};
