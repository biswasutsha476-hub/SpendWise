import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  toDateInputValue,
} from '../utils/format';

export const TransactionModal = ({
  open,
  onClose,
  onSave,
  initialTransaction = null,
  defaultType = 'expense',
  currencySymbol = '₹',
}) => {
  const isEditing = Boolean(initialTransaction?._id);

  const [type, setType] = useState(defaultType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(toDateInputValue(new Date()));
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialTransaction) {
      setType(initialTransaction.type || 'expense');
      setTitle(initialTransaction.title || '');
      setAmount(String(initialTransaction.amount ?? ''));
      setCategory(initialTransaction.category || 'Food');
      setDate(toDateInputValue(initialTransaction.date));
      setPaymentMethod(initialTransaction.paymentMethod || 'UPI');
      setDescription(initialTransaction.description || '');
    } else {
      const nextType = defaultType || 'expense';
      setType(nextType);
      setTitle('');
      setAmount('');
      setCategory(nextType === 'income' ? 'Pocket Money' : 'Food');
      setDate(toDateInputValue(new Date()));
      setPaymentMethod('UPI');
      setDescription('');
    }
  }, [open, initialTransaction, defaultType]);

  if (!open) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeSwitch = (nextType) => {
    setType(nextType);
    const validList = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!validList.includes(category)) {
      setCategory(validList[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Please enter a transaction title.');
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        amount: amt,
        category,
        type,
        date,
        paymentMethod,
        description: description.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0d0620]/60 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-3xl bg-white text-[#171230] border border-violet-200 shadow-2xl p-6 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 p-2 rounded-xl hover:bg-violet-50 text-slate-500 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 className="text-xl font-bold font-display mb-1">
          {isEditing ? 'Edit Transaction' : type === 'income' ? 'Add Income' : 'Add Expense'}
        </h2>
        <p className="text-xs text-[#6a618c] mb-5">
          All updates sync immediately with your SpendWise dashboard and budgets.
        </p>

        {/* Income / Expense Toggle */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#f3efff] mb-4">
          <button
            type="button"
            onClick={() => handleTypeSwitch('expense')}
            className={`py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              type === 'expense'
                ? 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-sm'
                : 'text-[#5b527c]'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeSwitch('income')}
            className={`py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              type === 'income'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-sm'
                : 'text-[#5b527c]'
            }`}
          >
            Income
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#473d6b] mb-1">
              Transaction Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === 'income' ? 'e.g., Freelance UI Project' : "e.g., Domino's Pizza"}
              className="w-full px-3.5 py-2.5 rounded-xl border border-violet-200 focus:outline-none focus:border-violet-500 text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#473d6b] mb-1">
                Amount ({currencySymbol}) *
              </label>
              <input
                type="number"
                min="0.01"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="250"
                className="w-full px-3.5 py-2.5 rounded-xl border border-violet-200 focus:outline-none focus:border-violet-500 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#473d6b] mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-violet-200 focus:outline-none focus:border-violet-500 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#473d6b] mb-1">Date *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-violet-200 focus:outline-none focus:border-violet-500 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#473d6b] mb-1">
                Payment Method *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-violet-200 focus:outline-none focus:border-violet-500 text-sm bg-white"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#473d6b] mb-1">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notes about this transaction..."
              className="w-full px-3.5 py-2 rounded-xl border border-violet-200 focus:outline-none focus:border-violet-500 text-sm resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-violet-200 text-sm font-medium text-[#524876] hover:bg-violet-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-sm font-semibold shadow-md hover:shadow-lg transition disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
