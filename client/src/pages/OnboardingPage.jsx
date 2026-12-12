import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { SpendWiseLogo } from '../components/SpendWiseLogo';
import { RegisterWizard } from '../components/RegisterWizard';
import { useAuth } from '../context/AuthContext';

export const OnboardingPage = () => {
  const { user, completeOnboarding, logout } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login', { replace: true });
    } else if (user.onboardingCompleted) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  if (!user) return null;

  const handleComplete = async (payload) => {
    setError('');
    setSubmitting(true);
    try {
      await completeOnboarding(payload);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to save registration details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <SpendWiseLogo size="md" showTagline />
          <button
            type="button"
            onClick={logout}
            className="text-xs text-slate-300 hover:text-white px-3 py-1.5 rounded-lg bg-white/10 border border-white/10 cursor-pointer"
          >
            Sign Out
          </button>
        </div>

        <div className="rounded-3xl bg-[#190f3c]/75 backdrop-blur-2xl border border-violet-300/25 p-6 sm:p-8 shadow-[0_24px_80px_rgba(109,40,217,0.42)]">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-white font-display">
              Complete Your SpendWise Profile
            </h1>
            <p className="text-xs sm:text-sm text-slate-300/80 mt-1">
              Welcome, {user.fullName}! Finish this one-time setup to unlock your personalized dashboard.
            </p>
          </div>

          <RegisterWizard
            initialValues={{
              fullName: user.fullName,
              email: user.email,
            }}
            isOAuthOnboarding
            onSubmit={handleComplete}
            submitting={submitting}
            serverError={error}
          />
        </div>
      </div>
    </AuthShell>
  );
};
