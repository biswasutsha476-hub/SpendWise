import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  PieChart,
  PlusCircle,
  Shield,
  TrendingUp,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthShell } from '../components/AuthShell';
import { SpendWiseLogo } from '../components/SpendWiseLogo';
import { API_BASE_URL } from '../utils/api';

export const LoginPage = () => {
  const { login, providers, fetchProviders, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const oauthErr = searchParams.get('oauthError');
    if (oauthErr) setError(oauthErr);
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      navigate(user.onboardingCompleted ? '/dashboard' : '/onboarding', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password, rememberMe });
      navigate(loggedInUser.onboardingCompleted ? '/dashboard' : '/onboarding', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuthClick = async (provider) => {
    setError('');
    let activeProviders = providers;
    if (!activeProviders?.[provider]) {
      const refreshed = await fetchProviders();
      if (refreshed) activeProviders = refreshed;
    }

    if (provider === 'google' && !activeProviders.google) {
      setError(
        'Google OAuth is not configured on the server yet. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.'
      );
      return;
    }
    if (provider === 'github' && !activeProviders.github) {
      setError(
        'GitHub OAuth is not configured on the server yet. Please add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.'
      );
      return;
    }
    window.location.href = `${API_BASE_URL}/auth/${provider}`;
  };

  return (
    <AuthShell>
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
        {/* LEFT HERO SECTION */}
        <section className="lg:col-span-5 flex flex-col items-start text-left space-y-5">
          <SpendWiseLogo size="lg" />

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl xl:text-[46px] font-extrabold leading-[1.12] tracking-tight font-display">
              Take control of your{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#c4b5fd] via-[#a78bfa] to-[#7c3aed]">
                finances,
              </span>{' '}
              today.
            </h1>
            <p className="text-base sm:text-lg font-medium text-violet-200/90 tracking-wide">
              Track &nbsp;•&nbsp; Plan &nbsp;•&nbsp; Save
            </p>
            <p className="text-sm text-slate-300/80 max-w-sm leading-relaxed">
              Smart tools. Better decisions. A more secure financial future built for real goals.
            </p>
          </div>

          <div className="relative w-full max-w-md pt-3 pb-2 hidden sm:block">
            <div className="relative h-56 flex items-end">
              <div className="w-40 h-52 rounded-2xl bg-gradient-to-b from-[#2b1763]/90 to-[#150a36]/95 border border-violet-300/25 p-3.5 shadow-[0_18px_45px_rgba(124,58,237,0.4)] -rotate-6 animate-float-slow">
                <div className="flex items-center justify-between mb-2">
                  <span className="w-6 h-1.5 rounded-full bg-violet-300/40" />
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <div className="flex items-end gap-1.5 h-20 pt-2 px-1">
                  <div className="w-3 bg-violet-500/50 rounded-t h-8" />
                  <div className="w-3 bg-violet-400/70 rounded-t h-11" />
                  <div className="w-3 bg-purple-400/85 rounded-t h-14" />
                  <div className="w-3 bg-violet-300 rounded-t h-16 shadow-[0_0_12px_rgba(167,139,250,0.65)]" />
                  <div className="w-3 bg-fuchsia-400 rounded-t h-12" />
                </div>
                <svg viewBox="0 0 120 40" className="w-full h-12 mt-2">
                  <path
                    d="M4 32 Q 28 24, 48 26 T 88 14 T 116 6"
                    fill="none"
                    stroke="#c4b5fd"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div className="absolute left-36 top-14 w-28 h-16 rounded-xl bg-gradient-to-br from-[#9333ea] to-[#4c1d95] border border-white/25 p-2.5 shadow-xl rotate-6 animate-float-reverse">
                <div className="w-5 h-3.5 rounded bg-amber-300/80 mb-2" />
                <div className="flex gap-1.5">
                  <span className="w-6 h-1 rounded bg-white/45" />
                  <span className="w-8 h-1 rounded bg-white/30" />
                </div>
              </div>

              <div className="absolute left-32 top-0 rounded-xl bg-[#27165c]/90 backdrop-blur-md border border-violet-300/30 px-3.5 py-2 shadow-xl flex items-center gap-2.5 animate-float-reverse">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span className="text-xs font-semibold text-white whitespace-nowrap">
                  Your savings are on track! 🎉
                </span>
              </div>

              <div className="absolute left-44 bottom-1 flex items-end gap-2">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-violet-300 via-purple-500 to-indigo-800 border-2 border-violet-200/60 flex items-center justify-center font-bold text-white shadow-[0_0_24px_rgba(167,139,250,0.6)]">
                  ₹
                </div>
                <div className="w-9 h-9 rounded-2xl bg-violet-500/30 border border-violet-300/40 flex items-center justify-center text-violet-200 shadow-lg">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CENTER GLASSMORPHIC LOGIN CARD */}
        <section className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-[468px] rounded-3xl bg-[#190f3c]/70 backdrop-blur-2xl border border-violet-300/25 p-6 sm:p-8 shadow-[0_24px_80px_rgba(109,40,217,0.42)]">
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#0e0724]/80 border border-white/10 mb-6">
              <div className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white text-sm font-semibold shadow-[0_4px_18px_rgba(124,58,237,0.5)]">
                <User className="w-4 h-4" />
                <span>Login</span>
              </div>
              <Link
                to="/register"
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-slate-300 hover:text-white text-sm font-medium transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create Account</span>
              </Link>
            </div>

            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-white font-display">Welcome Back!</h2>
              <p className="text-xs sm:text-sm text-slate-300/80 mt-1">
                Sign in to continue to your SpendWise account
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-rose-500/15 border border-rose-400/40 px-3.5 py-2.5 text-xs sm:text-sm text-rose-200 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="sr-only">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-violet-300/80 absolute left-3.5 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#271b54]/70 border border-violet-300/20 text-white placeholder-slate-400 text-sm focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/30 transition"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="sr-only">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-violet-300/80 absolute left-3.5 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#271b54]/70 border border-violet-300/20 text-white placeholder-slate-400 text-sm focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/30 transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 p-1 text-slate-300 hover:text-white transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs sm:text-sm pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer text-slate-200 select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-violet-300/40 accent-violet-500"
                  />
                  <span>Remember Me</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-violet-300 hover:text-violet-200 font-medium transition-colors"
                >
                  Forgot Password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8b5cf6] via-[#7c3aed] to-[#6d28d9] hover:from-[#9d71fb] hover:to-[#7c3aed] text-white font-semibold text-sm shadow-[0_10px_28px_rgba(124,58,237,0.5)] hover:shadow-[0_12px_34px_rgba(124,58,237,0.68)] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>{submitting ? 'Signing In...' : 'Login'}</span>
              </button>
            </form>

            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-white/15" />
              <span className="text-[11px] font-semibold tracking-wider text-slate-400">OR</span>
              <div className="flex-1 h-px bg-white/15" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleOAuthClick('github')}
                className="flex items-center justify-center gap-2 px-2.5 py-2.5 rounded-xl bg-[#271b54]/75 hover:bg-[#32226b] border border-white/15 text-xs font-medium text-white transition cursor-pointer whitespace-nowrap"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.93c-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.18c0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                <span>Continue with GitHub</span>
              </button>

              <button
                type="button"
                onClick={() => handleOAuthClick('google')}
                className="flex items-center justify-center gap-2 px-2.5 py-2.5 rounded-xl bg-[#271b54]/75 hover:bg-[#32226b] border border-white/15 text-xs font-medium text-white transition cursor-pointer whitespace-nowrap"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.4c-.2 1.2-.9 2.3-2 3l3.2 2.5c1.9-1.7 3-4.3 3-7.4 0-.7-.1-1.4-.2-2H12z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.7-5.6-4.1l-3.3 2.5C4.8 19.7 8.1 22 12 22z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M6.4 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9L3.1 7.6C2.4 9 2 10.4 2 12s.4 3 1.1 4.4l3.3-2.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9C17 3 14.7 2 12 2 8.1 2 4.8 4.3 3.1 7.6l3.3 2.5C7.2 7.7 9.4 6 12 6z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>

            <p className="text-center text-xs text-slate-300 mt-5">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="text-violet-300 hover:text-white font-semibold underline-offset-4 hover:underline">
                Create Account
              </Link>
            </p>
          </div>
        </section>

        {/* RIGHT FLOATING FINANCIAL WIDGETS */}
        <aside className="hidden lg:flex lg:col-span-2 flex-col items-center justify-center gap-5 relative">
          <div className="self-start w-16 h-16 rounded-2xl bg-[#271856]/75 backdrop-blur-md border border-violet-300/25 flex items-center justify-center shadow-lg -rotate-12 animate-float-slow">
            <PieChart className="w-7 h-7 text-violet-300" />
          </div>

          <div className="self-end w-14 h-14 rounded-2xl bg-[#271856]/75 backdrop-blur-md border border-violet-300/25 flex items-center justify-center shadow-lg rotate-6 animate-float-reverse">
            <Calendar className="w-6 h-6 text-indigo-300" />
          </div>

          <div className="w-44 rounded-2xl bg-[#241654]/80 backdrop-blur-md border border-violet-300/25 p-3.5 shadow-[0_14px_34px_rgba(109,40,217,0.35)] -rotate-3 animate-float-slow">
            <p className="text-xs font-semibold text-white leading-snug">
              Budget Smarter
              <br />
              <span className="text-violet-300">Live Better</span>
            </p>
            <div className="flex items-end justify-end gap-1 mt-2 h-8">
              <span className="w-2 h-3 rounded-t bg-violet-400/50" />
              <span className="w-2 h-5 rounded-t bg-violet-400/75" />
              <span className="w-2 h-7 rounded-t bg-purple-400" />
              <TrendingUp className="w-4 h-4 text-violet-200 ml-1 mb-1" />
            </div>
          </div>

          <div className="self-center w-16 h-16 rounded-2xl bg-[#271856]/75 backdrop-blur-md border border-violet-300/25 flex items-center justify-center shadow-lg rotate-6 animate-float-reverse">
            <Shield className="w-7 h-7 text-violet-300" />
          </div>
        </aside>
      </div>
    </AuthShell>
  );
};
