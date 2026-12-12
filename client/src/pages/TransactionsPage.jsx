import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { TransactionModal } from '../components/TransactionModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import {
  CURRENCY_CONFIG,
  TRANSACTION_CATEGORIES,
  formatCurrency,
  formatShortDate,
} from '../utils/format';

export const TransactionsPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [transactions, setTransactions] = useState([]);
  const [totals, setTotals] = useState({ income: 0, expense: 0, net: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('expense');
  const [editingTx, setEditingTx] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const currency = user?.currency || 'INR';
  const currencySymbol = CURRENCY_CONFIG[currency]?.symbol || '₹';
  const isMidnight = user?.theme === 'midnight';

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (type) qs.set('type', type);
      if (category) qs.set('category', category);
      if (startDate) qs.set('startDate', startDate);
      if (endDate) qs.set('endDate', endDate);
      qs.set('limit', '100');

      const data = await apiRequest(`/transactions?${qs.toString()}`);
      setTransactions(data.transactions || []);
      setTotals(data.totals || { income: 0, expense: 0, net: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load transactions.');
    } finally {
      setLoading(false);
    }
  }, [search, type, category, startDate, endDate]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const handleSave = async (payload) => {
    if (editingTx?._id) {
      await apiRequest(`/transactions/${editingTx._id}`, { method: 'PUT', body: payload });
    } else {
      await apiRequest('/transactions', { method: 'POST', body: payload });
    }
    setEditingTx(null);
    await fetchTransactions();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/transactions/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await fetchTransactions();
    } catch (err) {
      setError(err.message || 'Could not delete transaction.');
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setType('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    setSearchParams({});
  };

  const surfaceCard = isMidnight
    ? 'bg-[#1a103b]/85 border-violet-300/15 text-white'
    : 'bg-white/90 border-violet-200/70 text-[#171230] shadow-[0_10px_30px_rgba(109,40,217,0.08)]';

  const inputClass = isMidnight
    ? 'px-3 py-2 rounded-xl bg-[#251852] border border-violet-300/20 text-white text-xs sm:text-sm focus:outline-none focus:border-violet-400'
    : 'px-3 py-2 rounded-xl bg-white border border-violet-200 text-[#171230] text-xs sm:text-sm focus:outline-none focus:border-violet-500';

  return (
    <AppShell
      onGlobalSearch={(q) => {
        setSearch(q);
      }}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display">Transactions</h1>
            <p className={`text-sm mt-1 ${isMidnight ? 'text-violet-200/80' : 'text-[#655b8a]'}`}>
              Track, filter, edit, and manage all your income and expenses.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                setEditingTx(null);
                setModalType('income');
                setModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Income</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingTx(null);
                setModalType('expense');
                setModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-xs sm:text-sm font-semibold shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Expense</span>
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className={`rounded-2xl border p-4 ${surfaceCard}`}>
            <p className="text-xs opacity-70">Filtered Income</p>
            <p className="text-xl font-extrabold text-emerald-600 mt-1">
              {formatCurrency(totals.income, currency)}
            </p>
          </div>
          <div className={`rounded-2xl border p-4 ${surfaceCard}`}>
            <p className="text-xs opacity-70">Filtered Expenses</p>
            <p className="text-xl font-extrabold text-rose-500 mt-1">
              {formatCurrency(totals.expense, currency)}
            </p>
          </div>
          <div className={`rounded-2xl border p-4 ${surfaceCard}`}>
            <p className="text-xs opacity-70">Filtered Net</p>
            <p
              className={`text-xl font-extrabold mt-1 ${
                totals.net >= 0 ? 'text-[#7c3aed]' : 'text-rose-500'
              }`}
            >
              {formatCurrency(totals.net, currency)}
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className={`rounded-3xl border p-4 sm:p-5 ${surfaceCard}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-75">
              <Filter className="w-3.5 h-3.5" />
              <span>Filters & Search</span>
            </div>
            {(search || type || category || startDate || endDate) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#7c3aed] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 opacity-60 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, note..."
                className={`${inputClass} w-full pl-9`}
              />
            </div>

            <select
              aria-label="Filter by Type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={inputClass}
            >
              <option value="">All Types</option>
              <option value="income">Income Only</option>
              <option value="expense">Expenses Only</option>
            </select>

            <select
              aria-label="Filter by Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            >
              <option value="">All Categories</option>
              {TRANSACTION_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="date"
              aria-label="Start Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={inputClass}
            />

            <input
              type="date"
              aria-label="End Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-600">
            {error}
          </div>
        )}

        {/* Transactions Table / Mobile Cards */}
        <div className={`rounded-3xl border p-4 sm:p-6 ${surfaceCard}`}>
          {loading ? (
            <p className="py-12 text-center text-sm opacity-70">Loading transactions...</p>
          ) : transactions.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-base font-semibold">No matching transactions found</p>
              <p className="text-xs opacity-70">
                Adjust your filters or add a new income or expense record.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[11px] uppercase tracking-wider opacity-65 border-b border-violet-200/40">
                      <th className="py-3 pr-3">Date</th>
                      <th className="py-3 pr-3">Title & Description</th>
                      <th className="py-3 pr-3">Category</th>
                      <th className="py-3 pr-3">Method</th>
                      <th className="py-3 pr-3">Amount</th>
                      <th className="py-3 pr-3">Type</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-violet-200/30 text-sm">
                    {transactions.map((tx) => (
                      <tr key={tx._id} className="hover:bg-violet-500/5">
                        <td className="py-3.5 pr-3 whitespace-nowrap opacity-80">
                          {formatShortDate(tx.date)}
                        </td>
                        <td className="py-3.5 pr-3">
                          <p className="font-semibold">{tx.title}</p>
                          {tx.description && (
                            <p className="text-xs opacity-70 truncate max-w-xs">{tx.description}</p>
                          )}
                        </td>
                        <td className="py-3.5 pr-3">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-500/12 text-[#7c3aed]">
                            {tx.category}
                          </span>
                        </td>
                        <td className="py-3.5 pr-3 text-xs opacity-80">{tx.paymentMethod}</td>
                        <td
                          className={`py-3.5 pr-3 font-bold whitespace-nowrap ${
                            tx.type === 'income' ? 'text-emerald-600' : 'text-rose-500'
                          }`}
                        >
                          {tx.type === 'income' ? '+ ' : '- '}
                          {formatCurrency(tx.amount, currency)}
                        </td>
                        <td className="py-3.5 pr-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              tx.type === 'income'
                                ? 'bg-emerald-500/15 text-emerald-600'
                                : 'bg-rose-500/15 text-rose-600'
                            }`}
                          >
                            {tx.type === 'income' ? 'Income' : 'Expense'}
                          </span>
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTx(tx);
                              setModalOpen(true);
                            }}
                            className="p-2 rounded-xl hover:bg-violet-500/15 text-[#7c3aed] mr-1 cursor-pointer"
                            aria-label={`Edit ${tx.title}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tx)}
                            className="p-2 rounded-xl hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                            aria-label={`Delete ${tx.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {transactions.map((tx) => (
                  <div
                    key={tx._id}
                    className={`rounded-2xl border p-4 ${
                      isMidnight ? 'bg-white/5 border-white/10' : 'bg-[#faf8ff] border-violet-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm">{tx.title}</p>
                        <p className="text-xs opacity-70 mt-0.5">
                          {formatShortDate(tx.date)} • {tx.category} • {tx.paymentMethod}
                        </p>
                      </div>
                      <p
                        className={`font-extrabold text-sm ${
                          tx.type === 'income' ? 'text-emerald-600' : 'text-rose-500'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </p>
                    </div>
                    {tx.description && (
                      <p className="text-xs opacity-75 mt-2">{tx.description}</p>
                    )}
                    <div className="flex justify-end gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTx(tx);
                          setModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-violet-500/15 text-[#7c3aed] text-xs font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tx)}
                        className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-600 text-xs font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSave}
        initialTransaction={editingTx}
        defaultType={modalType}
        currencySymbol={currencySymbol}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
      />
    </AppShell>
  );
};
