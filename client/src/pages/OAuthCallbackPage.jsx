import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { AuthShell } from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';

// Deduplicate one-time OAuth code exchange across React StrictMode double mounts
const inFlightOAuthExchanges = new Map();

export const OAuthCallbackPage = () => {
  const [searchParams] = useSearchParams();
  const { exchangeOAuthCode } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    const code = searchParams.get('code');
    if (!code) {
      setError('Missing OAuth authorization code.');
      return;
    }

    let cancelled = false;
    if (!inFlightOAuthExchanges.has(code)) {
      inFlightOAuthExchanges.set(code, exchangeOAuthCode(code));
    }

    inFlightOAuthExchanges
      .get(code)
      .then((user) => {
        if (!cancelled) {
          navigate(user.onboardingCompleted ? '/dashboard' : '/onboarding', { replace: true });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'OAuth authentication failed.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams, exchangeOAuthCode, navigate]);

  return (
    <AuthShell>
      <div className="w-full max-w-md rounded-3xl bg-[#190f3c]/80 backdrop-blur-2xl border border-violet-300/25 p-8 text-center shadow-2xl">
        {error ? (
          <div className="space-y-4">
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
            <h1 className="text-xl font-bold text-white">Authentication Error</h1>
            <p className="text-sm text-rose-200">{error}</p>
            <Link
              to="/login"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9] text-sm font-semibold text-white"
            >
              Return to Login
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <Loader2 className="w-10 h-10 text-violet-400 animate-spin mx-auto" />
            <h1 className="text-xl font-bold text-white">Completing Secure Sign-In</h1>
            <p className="text-sm text-slate-300">Verifying your account with SpendWise...</p>
          </div>
        )}
      </div>
    </AuthShell>
  );
};
