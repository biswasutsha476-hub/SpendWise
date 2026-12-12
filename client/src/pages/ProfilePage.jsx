import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Landmark,
  Mail,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import { toDateInputValue } from '../utils/format';

export const ProfilePage = () => {
  const { user, updateUserState } = useAuth();
  const isMidnight = user?.theme === 'midnight';

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    age: user?.age || '',
    gender: user?.gender || '',
    schoolName: user?.schoolName || '',
    courseDepartment: user?.courseDepartment || '',
    educationLevel: user?.educationLevel || 'Undergraduate',
    academicYear: user?.academicYear || '',
    semester: user?.semester || '',
    monthlyIncome: user?.monthlyIncome ?? 0,
    incomeSource: user?.incomeSource || 'Pocket Money / Allowance',
    familySupport: user?.familySupport ?? 0,
    expectedMonthlyExpenses: user?.expectedMonthlyExpenses ?? 0,
    initialSavings: user?.initialSavings ?? 0,
    monthlySavingsTarget: user?.monthlySavingsTarget ?? 0,
    savingsGoal: user?.savingsGoal || '',
    targetAmount: user?.targetAmount ?? 0,
    targetDate: user?.targetDate ? toDateInputValue(user.targetDate) : '',
  });

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  // Email change with OTP verification
  const [newEmail, setNewEmail] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [emailStep, setEmailStep] = useState('idle'); // 'idle' | 'otp_sent'
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailMessage, setEmailMessage] = useState('');
  const [emailError, setEmailError] = useState('');

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage('');
    setSaveError('');
    try {
      const data = await apiRequest('/user/profile', {
        method: 'PUT',
        body: {
          ...form,
          age: Number(form.age),
          monthlyIncome: Number(form.monthlyIncome),
          familySupport: Number(form.familySupport),
          expectedMonthlyExpenses: Number(form.expectedMonthlyExpenses || 0),
          initialSavings: Number(form.initialSavings),
          monthlySavingsTarget: Number(form.monthlySavingsTarget),
          targetAmount: Number(form.targetAmount),
          targetDate: form.targetDate || null,
        },
      });
      updateUserState(data.user);
      setSaveMessage('Your profile and financial information have been updated.');
    } catch (err) {
      setSaveError(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestEmailOtp = async (e) => {
    e.preventDefault();
    setEmailError('');
    setEmailMessage('');
    if (!newEmail.trim()) {
      setEmailError('Please enter the new email address.');
      return;
    }

    setEmailLoading(true);
    try {
      const data = await apiRequest('/user/email/request-change', {
        method: 'POST',
        body: { newEmail: newEmail.trim() },
      });
      setEmailMessage(data.message);
      setEmailStep('otp_sent');
    } catch (err) {
      setEmailError(err.message || 'Unable to send email verification OTP.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyEmailChange = async (e) => {
    e.preventDefault();
    setEmailError('');
    setEmailMessage('');
    setEmailLoading(true);
    try {
      const data = await apiRequest('/user/email/verify-change', {
        method: 'POST',
        body: { newEmail: newEmail.trim(), otp: emailOtp.trim() },
      });
      updateUserState(data.user);
      setEmailMessage('Email address verified and updated!');
      setEmailStep('idle');
      setNewEmail('');
      setEmailOtp('');
    } catch (err) {
      setEmailError(err.message || 'Invalid verification OTP.');
    } finally {
      setEmailLoading(false);
    }
  };

  const surfaceCard = isMidnight
    ? 'bg-[#1a103b]/85 border-violet-300/15 text-white'
    : 'bg-white/90 border-violet-200/70 text-[#171230] shadow-[0_10px_30px_rgba(109,40,217,0.08)]';

  const inputClass = isMidnight
    ? 'w-full px-3.5 py-2.5 rounded-xl bg-[#251852] border border-violet-300/20 text-white text-sm focus:outline-none focus:border-violet-400'
    : 'w-full px-3.5 py-2.5 rounded-xl bg-white border border-violet-200 text-[#171230] text-sm focus:outline-none focus:border-violet-500';

  const labelClass = 'block text-xs font-semibold opacity-80 mb-1.5';

  return (
    <AppShell>
      <div className="space-y-6 max-w-5xl mx-auto">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display">Profile</h1>
          <p className={`text-sm mt-1 ${isMidnight ? 'text-violet-200/80' : 'text-[#655b8a]'}`}>
            Manage your personal, academic, and financial profile details.
          </p>
        </div>

        {/* Verified Email Change Section */}
        <section className={`rounded-3xl border p-6 ${surfaceCard}`}>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-xl bg-violet-500/15 text-[#7c3aed] flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold font-display">Primary Email Address</h2>
              <p className="text-xs opacity-75">
                Current Email: <strong className="opacity-100">{user?.email}</strong>
              </p>
            </div>
          </div>

          {emailError && (
            <div className="mb-3 rounded-xl bg-rose-500/15 border border-rose-400/40 px-3.5 py-2 text-xs text-rose-500 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{emailError}</span>
            </div>
          )}
          {emailMessage && (
            <div className="mb-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-3.5 py-2 text-xs text-emerald-600 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{emailMessage}</span>
            </div>
          )}

          {emailStep === 'idle' ? (
            <form onSubmit={handleRequestEmailOtp} className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Enter new email address to verify"
                className={`${inputClass} flex-1`}
              />
              <button
                type="submit"
                disabled={emailLoading}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                {emailLoading ? 'Sending OTP...' : 'Send Verification OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyEmailChange} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                maxLength={6}
                value={emailOtp}
                onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit OTP sent to new email"
                className={`${inputClass} flex-1`}
              />
              <button
                type="submit"
                disabled={emailLoading}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                {emailLoading ? 'Verifying...' : 'Verify & Update Email'}
              </button>
              <button
                type="button"
                onClick={() => setEmailStep('idle')}
                className="px-4 py-2.5 rounded-xl border border-violet-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}
        </section>

        {/* Main Profile Form */}
        <form onSubmit={handleSaveProfile} className="space-y-6">
          {saveError && (
            <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-600">
              {saveError}
            </div>
          )}
          {saveMessage && (
            <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-3 text-sm text-emerald-600 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveMessage}</span>
            </div>
          )}

          {/* Personal Info */}
          <section className={`rounded-3xl border p-6 ${surfaceCard}`}>
            <div className="flex items-center gap-2.5 mb-4">
              <User className="w-4 h-4 text-[#7c3aed]" />
              <h2 className="text-base font-bold font-display">Personal Information</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className={labelClass}>Full Name</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelClass}>Age</label>
                  <input
                    type="number"
                    min="13"
                    max="120"
                    value={form.age}
                    onChange={(e) => updateField('age', e.target.value)}
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass}>Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => updateField('gender', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Non-binary">Non-binary</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* Education Info */}
          <section className={`rounded-3xl border p-6 ${surfaceCard}`}>
            <div className="flex items-center gap-2.5 mb-4">
              <GraduationCap className="w-4 h-4 text-[#7c3aed]" />
              <h2 className="text-base font-bold font-display">College & Academic Information</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2 lg:col-span-1">
                <label className={labelClass}>School or College Name</label>
                <input
                  type="text"
                  value={form.schoolName}
                  onChange={(e) => updateField('schoolName', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Course / Department</label>
                <input
                  type="text"
                  value={form.courseDepartment}
                  onChange={(e) => updateField('courseDepartment', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Education Level</label>
                <select
                  value={form.educationLevel}
                  onChange={(e) => updateField('educationLevel', e.target.value)}
                  className={inputClass}
                >
                  <option value="High School">High School</option>
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Postgraduate">Postgraduate</option>
                  <option value="Doctorate">Doctorate</option>
                  <option value="Diploma / Bootcamp">Diploma / Bootcamp</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Current Academic Year</label>
                <input
                  type="text"
                  value={form.academicYear}
                  onChange={(e) => updateField('academicYear', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Current Semester</label>
                <input
                  type="text"
                  value={form.semester}
                  onChange={(e) => updateField('semester', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
            </div>
          </section>

          {/* Financial Info & Goals */}
          <section className={`rounded-3xl border p-6 ${surfaceCard}`}>
            <div className="flex items-center gap-2.5 mb-4">
              <Landmark className="w-4 h-4 text-[#7c3aed]" />
              <h2 className="text-base font-bold font-display">Financial Information & Goals</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Monthly Income</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.monthlyIncome}
                  onChange={(e) => updateField('monthlyIncome', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Income Source</label>
                <input
                  type="text"
                  value={form.incomeSource}
                  onChange={(e) => updateField('incomeSource', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Family Support</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.familySupport}
                  onChange={(e) => updateField('familySupport', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Monthly Expenses Baseline</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.expectedMonthlyExpenses}
                  onChange={(e) => updateField('expectedMonthlyExpenses', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Initial Savings</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.initialSavings}
                  onChange={(e) => updateField('initialSavings', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Monthly Savings Target</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.monthlySavingsTarget}
                  onChange={(e) => updateField('monthlySavingsTarget', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Primary Savings Goal</label>
                <input
                  type="text"
                  value={form.savingsGoal}
                  onChange={(e) => updateField('savingsGoal', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Goal Target Amount</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.targetAmount}
                  onChange={(e) => updateField('targetAmount', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Goal Target Date</label>
                <input
                  type="date"
                  value={form.targetDate}
                  onChange={(e) => updateField('targetDate', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white font-semibold text-sm shadow-lg hover:shadow-xl transition flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Profile...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
};
