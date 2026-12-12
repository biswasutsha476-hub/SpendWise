import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GraduationCap,
  Landmark,
  Target,
  UserCheck,
  AlertCircle,
} from 'lucide-react';

const STEPS = [
  { id: 1, label: 'Personal', icon: UserCheck },
  { id: 2, label: 'Education', icon: GraduationCap },
  { id: 3, label: 'Financial', icon: Landmark },
  { id: 4, label: 'Goals', icon: Target },
];

export const RegisterWizard = ({
  initialValues = {},
  isOAuthOnboarding = false,
  onSubmit,
  submitting = false,
  serverError = '',
}) => {
  const [step, setStep] = useState(1);
  const [stepError, setStepError] = useState('');

  const [form, setForm] = useState({
    fullName: initialValues.fullName || '',
    email: initialValues.email || '',
    phone: initialValues.phone || '',
    age: initialValues.age || '',
    gender: initialValues.gender || '',
    password: '',
    confirmPassword: '',

    schoolName: initialValues.schoolName || '',
    courseDepartment: initialValues.courseDepartment || '',
    educationLevel: initialValues.educationLevel || 'Undergraduate',
    academicYear: initialValues.academicYear || '1st Year',
    semester: initialValues.semester || '1st Semester',

    monthlyIncome: initialValues.monthlyIncome ?? '',
    incomeSource: initialValues.incomeSource || 'Pocket Money / Allowance',
    familySupport: initialValues.familySupport ?? '0',
    expectedMonthlyExpenses: initialValues.expectedMonthlyExpenses ?? '',
    initialSavings: initialValues.initialSavings ?? '0',
    monthlySavingsTarget: initialValues.monthlySavingsTarget ?? '',

    savingsGoal: initialValues.savingsGoal || '',
    targetAmount: initialValues.targetAmount ?? '',
    targetDate: initialValues.targetDate || '',
  });

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (stepError) setStepError('');
  };

  const validateStep = (targetStep) => {
    if (targetStep === 1) {
      if (!form.fullName.trim() || form.fullName.trim().length < 2) {
        return 'Please enter your full name (at least 2 characters).';
      }
      if (!isOAuthOnboarding && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        return 'Please enter a valid email address.';
      }
      if (!form.phone.trim() || form.phone.trim().length < 7) {
        return 'Please enter a valid phone number (include country code for SMS OTP, e.g., +91...).';
      }
      const ageNum = Number(form.age);
      if (!Number.isFinite(ageNum) || ageNum < 13 || ageNum > 120) {
        return 'Please enter a valid age between 13 and 120.';
      }
      if (!isOAuthOnboarding) {
        if (form.password.length < 8) {
          return 'Password must be at least 8 characters long.';
        }
        if (form.password !== form.confirmPassword) {
          return 'Password and Confirm Password do not match.';
        }
      }
    }

    if (targetStep === 2) {
      if (!form.schoolName.trim()) return 'Please enter your school or college name.';
      if (!form.courseDepartment.trim()) return 'Please enter your course or department.';
      if (!form.educationLevel.trim()) return 'Please select your education level.';
      if (!form.academicYear.trim()) return 'Please enter your current academic year.';
      if (!form.semester.trim()) return 'Please enter your current semester.';
    }

    if (targetStep === 3) {
      if (form.monthlyIncome === '' || Number(form.monthlyIncome) < 0) {
        return 'Please enter a valid non-negative Monthly Income.';
      }
      if (!form.incomeSource.trim()) return 'Please select your income source.';
      if (form.familySupport === '' || Number(form.familySupport) < 0) {
        return 'Please enter a valid non-negative Family Support amount (0 if none).';
      }
      if (form.expectedMonthlyExpenses !== '' && Number(form.expectedMonthlyExpenses) < 0) {
        return 'Monthly Expenses cannot be negative.';
      }
      if (form.initialSavings === '' || Number(form.initialSavings) < 0) {
        return 'Please enter a valid non-negative Initial Savings amount.';
      }
      if (form.monthlySavingsTarget === '' || Number(form.monthlySavingsTarget) < 0) {
        return 'Please enter a valid non-negative Monthly Savings Target.';
      }
    }

    if (targetStep === 4) {
      if (!form.savingsGoal.trim()) return 'Please enter your primary savings goal.';
      if (!form.targetAmount || Number(form.targetAmount) <= 0) {
        return 'Target Amount must be greater than 0.';
      }
      if (!form.targetDate || Number.isNaN(Date.parse(form.targetDate))) {
        return 'Please pick a valid target date.';
      }
    }

    return '';
  };

  const handleNext = (e) => {
    if (e) e.preventDefault();
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError('');
    setStep((s) => Math.min(4, s + 1));
  };

  const handlePrev = () => {
    setStepError('');
    setStep((s) => Math.max(1, s - 1));
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const err = validateStep(4);
    if (err) {
      setStepError(err);
      return;
    }

    const payload = {
      fullName: form.fullName.trim(),
      ...(!isOAuthOnboarding ? { email: form.email.trim(), password: form.password } : {}),
      phone: form.phone.trim(),
      age: Number(form.age),
      gender: form.gender,
      schoolName: form.schoolName.trim(),
      courseDepartment: form.courseDepartment.trim(),
      educationLevel: form.educationLevel,
      academicYear: form.academicYear.trim(),
      semester: form.semester.trim(),
      monthlyIncome: Number(form.monthlyIncome),
      incomeSource: form.incomeSource,
      familySupport: Number(form.familySupport),
      expectedMonthlyExpenses: form.expectedMonthlyExpenses === '' ? 0 : Number(form.expectedMonthlyExpenses),
      initialSavings: Number(form.initialSavings),
      monthlySavingsTarget: Number(form.monthlySavingsTarget),
      savingsGoal: form.savingsGoal.trim(),
      targetAmount: Number(form.targetAmount),
      targetDate: form.targetDate,
    };

    onSubmit(payload);
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[#271b54]/75 border border-violet-300/20 text-white placeholder-slate-400 text-sm focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/30 transition';
  const labelClass = 'block text-xs font-medium text-violet-200 mb-1.5';

  const displayError = stepError || serverError;

  return (
    <div>
      {/* Stepper Indicator */}
      <div className="grid grid-cols-4 gap-2 mb-6">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = s.id === step;
          const completed = s.id < step;
          return (
            <div key={s.id} className="flex flex-col items-center text-center gap-1.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all ${
                  active
                    ? 'bg-gradient-to-br from-[#8b5cf6] to-[#6d28d9] border-violet-300/60 text-white shadow-[0_0_18px_rgba(124,58,237,0.55)]'
                    : completed
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-white/5 border-white/10 text-slate-400'
                }`}
              >
                {completed ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
              </div>
              <span
                className={`text-[11px] font-medium ${
                  active ? 'text-white' : completed ? 'text-emerald-300' : 'text-slate-400'
                }`}
              >
                {s.label}
              </span>
            </div>
          );
        })}
      </div>

      {displayError && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-rose-500/15 border border-rose-400/40 px-3.5 py-2.5 text-xs sm:text-sm text-rose-200 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
          <span>{displayError}</span>
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="space-y-4">
        {/* STEP 1: PERSONAL INFORMATION */}
        {step === 1 && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className={labelClass}>Full Name *</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  placeholder="e.g., Utsho Das"
                  className={inputClass}
                />
              </div>

              {!isOAuthOnboarding && (
                <div className="sm:col-span-2">
                  <label className={labelClass}>Email Address *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label className={labelClass}>Phone Number *</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="+919876543210"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelClass}>Age *</label>
                  <input
                    type="number"
                    min="13"
                    max="120"
                    value={form.age}
                    onChange={(e) => updateField('age', e.target.value)}
                    placeholder="21"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Gender (Optional)</label>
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

              {!isOAuthOnboarding && (
                <>
                  <div>
                    <label className={labelClass}>Password *</label>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      placeholder="Min. 8 characters"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Confirm Password *</label>
                    <input
                      type="password"
                      value={form.confirmPassword}
                      onChange={(e) => updateField('confirmPassword', e.target.value)}
                      placeholder="Re-enter password"
                      className={inputClass}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: EDUCATION INFORMATION */}
        {step === 2 && (
          <div className="space-y-3.5">
            <div>
              <label className={labelClass}>School or College Name *</label>
              <input
                type="text"
                value={form.schoolName}
                onChange={(e) => updateField('schoolName', e.target.value)}
                placeholder="e.g., National Institute of Technology"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Course / Department *</label>
                <input
                  type="text"
                  value={form.courseDepartment}
                  onChange={(e) => updateField('courseDepartment', e.target.value)}
                  placeholder="e.g., Computer Science"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Education Level *</label>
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
                <label className={labelClass}>Current Academic Year *</label>
                <input
                  type="text"
                  value={form.academicYear}
                  onChange={(e) => updateField('academicYear', e.target.value)}
                  placeholder="e.g., 3rd Year"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Current Semester *</label>
                <input
                  type="text"
                  value={form.semester}
                  onChange={(e) => updateField('semester', e.target.value)}
                  placeholder="e.g., 6th Semester"
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: FINANCIAL INFORMATION */}
        {step === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass}>Monthly Income *</label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.monthlyIncome}
                onChange={(e) => updateField('monthlyIncome', e.target.value)}
                placeholder="15000"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Income Source *</label>
              <select
                value={form.incomeSource}
                onChange={(e) => updateField('incomeSource', e.target.value)}
                className={inputClass}
              >
                <option value="Pocket Money / Allowance">Pocket Money / Allowance</option>
                <option value="Part-Time Job">Part-Time Job</option>
                <option value="Freelancing">Freelancing</option>
                <option value="Internship / Stipend">Internship / Stipend</option>
                <option value="Salary">Full-Time Salary</option>
                <option value="Scholarship">Scholarship</option>
                <option value="Family Support">Family Support</option>
                <option value="Business / Other">Business / Other</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Family Support (Monthly) *</label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.familySupport}
                onChange={(e) => updateField('familySupport', e.target.value)}
                placeholder="5000"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Monthly Expenses (if known)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.expectedMonthlyExpenses}
                onChange={(e) => updateField('expectedMonthlyExpenses', e.target.value)}
                placeholder="6000"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Initial Savings *</label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.initialSavings}
                onChange={(e) => updateField('initialSavings', e.target.value)}
                placeholder="10000"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Monthly Savings Target *</label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.monthlySavingsTarget}
                onChange={(e) => updateField('monthlySavingsTarget', e.target.value)}
                placeholder="5000"
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* STEP 4: FINANCIAL GOALS */}
        {step === 4 && (
          <div className="space-y-3.5">
            <div>
              <label className={labelClass}>Primary Savings Goal *</label>
              <input
                type="text"
                value={form.savingsGoal}
                onChange={(e) => updateField('savingsGoal', e.target.value)}
                placeholder="e.g., Emergency Fund, New Laptop, Tuition"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Target Amount *</label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={form.targetAmount}
                  onChange={(e) => updateField('targetAmount', e.target.value)}
                  placeholder="50000"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Target Date *</label>
                <input
                  type="date"
                  value={form.targetDate}
                  onChange={(e) => updateField('targetDate', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between gap-3 pt-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={handlePrev}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-medium text-white flex items-center gap-2 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              key="wizard-next-btn"
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9] hover:from-[#9d71fb] hover:to-[#7c3aed] text-sm font-semibold text-white shadow-[0_8px_22px_rgba(124,58,237,0.45)] flex items-center gap-2 transition cursor-pointer"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              key="wizard-submit-btn"
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9] hover:from-[#9d71fb] hover:to-[#7c3aed] text-sm font-semibold text-white shadow-[0_8px_22px_rgba(124,58,237,0.5)] flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{submitting ? 'Saving Account...' : 'Complete Registration'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
