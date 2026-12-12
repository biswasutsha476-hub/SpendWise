import React from 'react';
import {
  BarChart3,
  Cloud,
  Cpu,
  Handshake,
  ShieldCheck,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';

const TOP_TICKER_ITEMS = [
  { icon: BarChart3, text: 'Track your expenses easily', color: 'text-violet-300' },
  { icon: Target, text: 'Plan your budget smartly', color: 'text-pink-300' },
  { icon: Trophy, text: 'Achieve your financial goals', color: 'text-indigo-200' },
  { icon: Star, text: 'Build a better tomorrow', color: 'text-amber-300' },
  { pill: true, text: 'Smart Financial Management System' },
];

const BOTTOM_TICKER_ITEMS = [
  { icon: ShieldCheck, text: 'Secure & Private', color: 'text-violet-300' },
  { icon: Zap, text: 'Real-Time Analytics', color: 'text-amber-300' },
  { icon: Cpu, text: 'Smart Suggestions', color: 'text-fuchsia-300' },
  { icon: Cloud, text: 'Access Anywhere', color: 'text-sky-300' },
  { icon: Handshake, text: 'Your Financial Partner', color: 'text-indigo-200' },
];

const TickerItem = ({ item }) => {
  if (item.pill) {
    return (
      <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/10 border border-violet-300/30 text-violet-100 text-xs sm:text-sm font-medium shadow-[0_0_16px_rgba(139,92,246,0.3)] mx-5 shrink-0">
        <span className="w-2.5 h-2.5 rounded-full bg-violet-400 shadow-[0_0_8px_#a78bfa]" />
        <span>{item.text}</span>
      </div>
    );
  }
  const Icon = item.icon;
  return (
    <div className="inline-flex items-center gap-2.5 text-slate-200/90 text-xs sm:text-sm font-medium mx-6 shrink-0">
      <span className="w-7 h-7 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center">
        <Icon className={`w-4 h-4 ${item.color}`} />
      </span>
      <span>{item.text}</span>
      <span className="text-white/20 ml-5">|</span>
    </div>
  );
};

export const AuthShell = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col justify-between relative overflow-hidden bg-[#080417] text-white">
      {/* Ambient radial purple/navy glows & silk waves */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-[#4c1d95]/40 blur-[130px] animate-pulse-glow" />
        <div className="absolute top-1/3 right-[-10%] w-[560px] h-[560px] rounded-full bg-[#7c3aed]/30 blur-[140px] animate-pulse-glow" />
        <div className="absolute bottom-[-12%] left-1/4 w-[680px] h-[340px] rounded-full bg-[#6d28d9]/30 blur-[120px]" />

        <div className="absolute top-24 left-[18%] w-1 h-1 rounded-full bg-violet-200/70" />
        <div className="absolute top-44 left-[36%] w-1.5 h-1.5 rounded-full bg-purple-300/60" />
        <div className="absolute top-32 right-[22%] w-1 h-1 rounded-full bg-indigo-200/70" />
        <div className="absolute bottom-36 right-[14%] w-1.5 h-1.5 rounded-full bg-violet-300/75" />

        <svg
          viewBox="0 0 1440 280"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full h-44 sm:h-60 opacity-45"
        >
          <defs>
            <linearGradient id="swAuthWave" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#4c1d95" stopOpacity="0.1" />
              <stop offset="45%" stopColor="#8b5cf6" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <path
            d="M0,190 C280,110 490,260 760,180 C1020,105 1230,220 1440,145 L1440,280 L0,280 Z"
            fill="url(#swAuthWave)"
          />
          <path
            d="M0,220 C330,150 570,275 880,200 C1150,135 1300,235 1440,190 L1440,280 L0,280 Z"
            fill="#2e1065"
            fillOpacity="0.45"
          />
        </svg>
      </div>

      {/* TOP TICKER: LEFT TO RIGHT */}
      <header className="relative z-20 w-full border-b border-white/10 bg-[#120a2c]/70 backdrop-blur-md py-2.5 overflow-hidden ticker-container">
        <div className="animate-ticker-ltr items-center">
          {[...TOP_TICKER_ITEMS, ...TOP_TICKER_ITEMS, ...TOP_TICKER_ITEMS].map((item, idx) => (
            <TickerItem key={`top-${idx}`} item={item} />
          ))}
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-8 lg:px-12 py-8 lg:py-10">
        {children}
      </main>

      {/* BOTTOM TICKER: RIGHT TO LEFT */}
      <footer className="relative z-20 w-full border-t border-white/10 bg-[#120a2c]/75 backdrop-blur-md py-2.5 overflow-hidden ticker-container">
        <div className="animate-ticker-rtl items-center">
          {[...BOTTOM_TICKER_ITEMS, ...BOTTOM_TICKER_ITEMS, ...BOTTOM_TICKER_ITEMS].map((item, idx) => (
            <TickerItem key={`bot-${idx}`} item={item} />
          ))}
        </div>
      </footer>
    </div>
  );
};
