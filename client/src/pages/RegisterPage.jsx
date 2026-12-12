import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PlusCircle, User } from 'lucide-react';
import { AuthShell } from '../components/AuthShell';
import { SpendWiseLogo } from '../components/SpendWiseLogo';
import { RegisterWizard } from '../components/RegisterWizard';
import { useAuth } from '../context/AuthContext';

export const RegisterPage = () => {
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      navigate(user.onboardingCompleted ? '/dashboard' : '/onboarding', { replace: true });
    }
  }, [user, navigate]);

  const handleRegister = async (payload) => {
    setError('');
    setSubmitting(true);
    try {
      await register(payload);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create your account. Please verify your entries.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-2xl mx-auto">
        <div className="flex justify-center mb-5">
          <SpendWiseLogo size="lg" showTagline />
        </div>

        <div className="rounded-3xl bg-[#190f3c]/75 backdrop-blur-2xl border border-violet-300/25 p-6 sm:p-8 shadow-[0_24px_80px_rgba(109,40,217,0.42)]">
          {/* Segmented Switch */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#0e0724]/80 border border-white/10 mb-6 max-w-sm mx-auto">
            <Link
              to="/login"
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-slate-300 hover:text-white text-sm font-medium transition-colors"
            >
              <User className="w-4 h-4" />
              <span>Login</span>
            </Link>
            <div className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-sm font-semibold shadow-[0_4px_18px_rgba(124,58,237,0.5)]">
              <PlusCircle className="w-4 h-4" />
              <span>Create Account</span>
            </div>
          </div>

          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-white font-display">Create Your SpendWise Account</h1>
            <p className="text-xs sm:text-sm text-slate-300/80 mt-1">
              Complete these 4 quick steps so your dashboard & Advisor are tailored to you.
            </p>
          </div>

          <RegisterWizard onSubmit={handleRegister} submitting={submitting} serverError={error} />

          <p className="text-center text-xs text-slate-300 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-violet-300 hover:text-white font-semibold underline-offset-4 hover:underline">
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </AuthShell>
  );
};
