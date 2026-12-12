import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { AuthShell } from '../components/AuthShell';
import { SpendWiseLogo } from '../components/SpendWiseLogo';
import { apiRequest } from '../utils/api';

export const ForgotPasswordPage = () => {
  const navigate = useNavigate();

  const [channel, setChannel] = useState('email'); // 'email' | 'sms'
  const [step, setStep] = useState(1); // 1: identifier, 2: verify OTP, 3: new password, 4: done
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setInfo('');

    if (!identifier.trim()) {
      setError(
        channel === 'email'
          ? 'Please enter your registered email address.'
          : 'Please enter your registered phone number with country code (e.g. +91...).'
      );
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/auth/forgot-password/send-otp', {
        method: 'POST',
        body: { channel, identifier: identifier.trim() },
        skipAuth: true,
      });
      setInfo(data.message);
      setCooldown(data.resendCooldownSeconds || 60);
      setStep(2);
    } catch (err) {
      setError(err.message || 'Unable to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/auth/forgot-password/verify-otp', {
        method: 'POST',
        body: { channel, identifier: identifier.trim(), otp: otp.trim() },
        skipAuth: true,
      });
      setResetToken(data.resetToken);
      setInfo('Code verified. Create your new password below.');
      setStep(3);
    } catch (err) {
      setError(err.message || 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await apiRequest('/auth/forgot-password/reset', {
        method: 'POST',
        body: { resetToken, newPassword },
        skipAuth: true,
      });
      setStep(4);
    } catch (err) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full pl-10 pr-4 py-3 rounded-xl bg-[#271b54]/75 border border-violet-300/20 text-white placeholder-slate-400 text-sm focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/30 transition';

  return (
    <AuthShell>
      <div className="w-full max-w-md mx-auto">
        <div className="flex justify-center mb-5">
          <SpendWiseLogo size="lg" showTagline />
        </div>

        <div className="rounded-3xl bg-[#190f3c]/75 backdrop-blur-2xl border border-violet-300/25 p-6 sm:p-8 shadow-[0_24px_80px_rgba(109,40,217,0.42)]">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-300/30 flex items-center justify-center mx-auto mb-3 text-violet-300">
              <KeyRound className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-white font-display">Reset Password</h1>
            <p className="text-xs sm:text-sm text-slate-300/80 mt-1">
              Verify your identity via real Email or SMS OTP
            </p>
          </div>

          {step === 1 && (
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#0e0724]/80 border border-white/10 mb-5">
              <button
                type="button"
                onClick={() => {
                  setChannel('email');
                  setError('');
                }}
                className={`py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                  channel === 'email'
                    ? 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Mail className="w-4 h-4" />
                <span>Email OTP</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setChannel('sms');
                  setError('');
                }}
                className={`py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                  channel === 'sms'
                    ? 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Phone className="w-4 h-4" />
                <span>Phone SMS OTP</span>
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-rose-500/15 border border-rose-400/40 px-3.5 py-2.5 text-xs sm:text-sm text-rose-200 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && step < 4 && (
            <div className="mb-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="relative flex items-center">
                {channel === 'email' ? (
                  <Mail className="w-4 h-4 text-violet-300 absolute left-3.5 pointer-events-none" />
                ) : (
                  <Phone className="w-4 h-4 text-violet-300 absolute left-3.5 pointer-events-none" />
                )}
                <input
                  type={channel === 'email' ? 'email' : 'tel'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    channel === 'email' ? 'Enter registered email address' : 'Registered phone (+919876543210)'
                  }
                  className={inputClass}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9] text-white font-semibold text-sm shadow-lg transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Sending OTP...' : 'Send Verification OTP'}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs text-violet-200 mb-1.5">
                  6-Digit Code sent to <span className="font-semibold text-white">{identifier}</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full px-4 py-3 rounded-xl bg-[#271b54]/75 border border-violet-300/25 text-center tracking-[0.4em] text-lg font-bold text-white focus:outline-none focus:border-violet-400"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9] text-white font-semibold text-sm shadow-lg transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setOtp('');
                    setError('');
                    setInfo('');
                  }}
                  className="text-slate-300 hover:text-white cursor-pointer"
                >
                  Change {channel === 'email' ? 'email' : 'phone'}
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={() => handleSendOtp()}
                  className="text-violet-300 hover:text-white disabled:opacity-50 font-medium cursor-pointer"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-violet-300 absolute left-3.5 pointer-events-none" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New Password (min. 8 characters)"
                  className={inputClass}
                  required
                />
              </div>

              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-violet-300 absolute left-3.5 pointer-events-none" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm New Password"
                  className={inputClass}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9] text-white font-semibold text-sm shadow-lg transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Updating Password...' : 'Reset Password'}
              </button>
            </form>
          )}

          {step === 4 && (
            <div className="text-center space-y-4 py-2">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h2 className="text-lg font-bold text-white">Password Reset Successful</h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Your SpendWise password has been updated securely.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9] text-white font-semibold text-sm shadow-lg cursor-pointer"
              >
                Go to Login
              </button>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Login</span>
            </Link>
          </div>
        </div>
      </div>
    </AuthShell>
  );
};
