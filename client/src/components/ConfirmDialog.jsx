import React from 'react';
import { AlertTriangle } from 'lucide-react';

export const ConfirmDialog = ({
  open,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Delete',
  onCancel,
  onConfirm,
  loading = false,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0d0620]/60 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-3xl bg-white text-[#171230] border border-violet-200 shadow-2xl p-6">
        <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mb-4">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <h3 className="text-lg font-bold font-display">{title}</h3>
        <p className="text-sm text-[#5c5478] mt-1.5 leading-relaxed">{message}</p>
        <div className="flex justify-end gap-2.5 mt-6">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-violet-200 text-sm font-medium text-[#524876] hover:bg-violet-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
