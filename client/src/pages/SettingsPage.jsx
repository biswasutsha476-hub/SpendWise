import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Download,
  Globe,
  KeyRound,
  Palette,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { apiDownloadBlob, apiRequest } from '../utils/api';
import { CURRENCY_CONFIG } from '../utils/format';

export const SettingsPage = () => {
  const { user, updateUserState, logout } = useAuth();
  const navigate = useNavigate();
  const isMidnight = user?.theme === 'midnight';

  // Preferences
  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [theme, setTheme] = useState(user?.theme || 'lavender');
  const [notifications, setNotifications] = useState({
    budgetWarnings: user?.notifications?.budgetWarnings !== false,
    savingsMilestones: user?.notifications?.savingsMilestones !== false,
    monthlySummary: user?.notifications?.monthlySummary !== false,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsMsg, setPrefsMsg] = useState('');

  // Change Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  // Export & Account Deletion
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportErr, setExportErr] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteAuthInput, setDeleteAuthInput] = useState('');
  const [deletingAcc, setDeletingAcc] = useState(false);
  const [deleteErr, setDeleteErr] = useState('');

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    setPrefsMsg('');
    try {
      const data = await apiRequest('/user/settings', {
        method: 'PATCH',
        body: { currency, theme, notifications },
      });
      updateUserState(data.user);
      setPrefsMsg('Preferences saved!');
      setTimeout(() => setPrefsMsg(''), 2500);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    if (newPassword.length < 8) {
      setPwdErr('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdErr('New passwords do not match.');
      return;
    }

    setSavingPwd(true);
    try {
      const data = await apiRequest('/user/password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      });
      updateUserState(data.user);
      setPwdMsg('Password updated securely.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwdErr(err.message || 'Could not update password.');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleExportData = async () => {
    setExportErr('');
    setExportingPdf(true);
    try {
      const blob = await apiDownloadBlob('/user/export/pdf');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spendwise-financial-report-${new Date().toISOString().slice(0, 10)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportErr(err.message || 'Unable to export PDF report.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleteErr('');
    setDeletingAcc(true);
    try {
      await apiRequest('/user/account', {
        method: 'DELETE',
        body: user?.hasPassword
          ? { password: deleteAuthInput }
          : { confirmText: deleteAuthInput },
      });
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteErr(err.message || 'Account deletion failed.');
    } finally {
      setDeletingAcc(false);
    }
  };

  const surfaceCard = isMidnight
    ? 'bg-[#1a103b]/85 border-violet-300/15 text-white'
    : 'bg-white/90 border-violet-200/70 text-[#171230] shadow-[0_10px_30px_rgba(109,40,217,0.08)]';

  const inputClass = isMidnight
    ? 'w-full px-3.5 py-2.5 rounded-xl bg-[#251852] border border-violet-300/20 text-white text-sm focus:outline-none focus:border-violet-400'
    : 'w-full px-3.5 py-2.5 rounded-xl bg-white border border-violet-200 text-[#171230] text-sm focus:outline-none focus:border-violet-500';

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display">Settings</h1>
          <p className={`text-sm mt-1 ${isMidnight ? 'text-violet-200/80' : 'text-[#655b8a]'}`}>
            Customize currency, appearance, notifications, password, and account security.
          </p>
        </div>

        {/* Currency, Theme & Notifications */}
        <form onSubmit={handleSavePreferences} className={`rounded-3xl border p-6 space-y-6 ${surfaceCard}`}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Globe className="w-4 h-4 text-[#7c3aed]" />
                <h2 className="text-base font-bold font-display">Currency Preference</h2>
              </div>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className={inputClass}
              >
                {Object.entries(CURRENCY_CONFIG).map(([code, cfg]) => (
                  <option key={code} value={code} className="text-[#171230]">
                    {cfg.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <Palette className="w-4 h-4 text-[#7c3aed]" />
                <h2 className="text-base font-bold font-display">Theme Preference</h2>
              </div>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className={inputClass}
              >
                <option value="lavender" className="text-[#171230]">
                  Lavender & White (Default)
                </option>
                <option value="midnight" className="text-[#171230]">
                  Midnight Purple (Dark)
                </option>
                <option value="system" className="text-[#171230]">
                  Match System
                </option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-violet-200/30">
            <div className="flex items-center gap-2 mb-3">
              <Bell className="w-4 h-4 text-[#7c3aed]" />
              <h2 className="text-base font-bold font-display">Notification Preferences</h2>
            </div>

            <div className="space-y-2.5 text-sm">
              {[
                { key: 'budgetWarnings', label: 'Budget warning alerts when approaching or exceeding limits' },
                { key: 'savingsMilestones', label: 'Monthly savings target & milestone notifications' },
                { key: 'monthlySummary', label: 'Monthly financial summary insights' },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifications[item.key]}
                    onChange={(e) =>
                      setNotifications((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#7c3aed]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            {prefsMsg ? (
              <span className="text-xs font-semibold text-emerald-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {prefsMsg}
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={savingPrefs}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-sm font-semibold shadow-md cursor-pointer"
            >
              {savingPrefs ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className={`rounded-3xl border p-6 space-y-4 ${surfaceCard}`}>
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#7c3aed]" />
            <h2 className="text-base font-bold font-display">
              {user?.hasPassword ? 'Change Password' : 'Set Account Password'}
            </h2>
          </div>

          {pwdErr && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-3.5 py-2 text-xs text-rose-500">
              {pwdErr}
            </div>
          )}
          {pwdMsg && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-3.5 py-2 text-xs text-emerald-600">
              {pwdMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {user?.hasPassword && (
              <div>
                <label className="block text-xs font-semibold opacity-80 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold opacity-80 mb-1">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 8 chars"
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold opacity-80 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
                required
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPwd}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-sm font-semibold shadow-md cursor-pointer"
            >
              {savingPwd ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>

        {/* Account Management */}
        <section className={`rounded-3xl border p-6 space-y-4 ${surfaceCard}`}>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#7c3aed]" />
            <h2 className="text-base font-bold font-display">Account Management</h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">Export Financial Data</p>
              <p className="text-xs opacity-75">
                Download a complete PDF report of your profile, transactions, and budgets.
              </p>
              {exportErr && <p className="text-xs text-rose-500 mt-1">{exportErr}</p>}
            </div>
            <button
              type="button"
              disabled={exportingPdf}
              onClick={handleExportData}
              className="px-4 py-2 rounded-xl border border-violet-300/60 hover:bg-violet-500/10 text-xs sm:text-sm font-semibold flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#7c3aed]" />
              <span>{exportingPdf ? 'Generating PDF...' : 'Export PDF'}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-violet-200/30 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-rose-500">Delete Account</p>
              <p className="text-xs opacity-75">
                Permanently remove your SpendWise account and all stored transactions and budgets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDeleteOpen((p) => !p)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Account</span>
            </button>
          </div>

          {deleteOpen && (
            <form
              onSubmit={handleDeleteAccount}
              className="mt-3 p-4 rounded-2xl bg-rose-500/10 border border-rose-400/30 space-y-3"
            >
              {deleteErr && <p className="text-xs text-rose-500 font-semibold">{deleteErr}</p>}
              <p className="text-xs font-medium">
                {user?.hasPassword
                  ? 'Enter your current password to permanently delete your account:'
                  : 'Type DELETE in all caps to permanently delete your account:'}
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type={user?.hasPassword ? 'password' : 'text'}
                  value={deleteAuthInput}
                  onChange={(e) => setDeleteAuthInput(e.target.value)}
                  placeholder={user?.hasPassword ? 'Your password' : 'DELETE'}
                  className={inputClass}
                  required
                />
                <button
                  type="submit"
                  disabled={deletingAcc}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
                >
                  {deletingAcc ? 'Deleting...' : 'Confirm Permanent Deletion'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </AppShell>
  );
};
