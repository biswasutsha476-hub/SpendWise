import React from 'react';

export const SpendWiseLogo = ({ darkText = false, size = 'md', showTagline = false }) => {
  const iconSize = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-11 h-11' : 'w-10 h-10';
  const titleSize = size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-2xl' : 'text-[22px]';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`${iconSize} relative rounded-xl bg-gradient-to-br from-[#8b5cf6] via-[#7c3aed] to-[#4c1d95] p-2 shadow-[0_6px_20px_rgba(124,58,237,0.45)] flex items-center justify-center ring-1 ring-white/25`}
      >
        <svg viewBox="0 0 28 28" fill="none" className="w-full h-full">
          <rect x="2" y="6" width="22" height="17" rx="4.5" fill="url(#walletBody)" />
          <path
            d="M4 8.5C4 6.567 5.567 5 7.5 5H20.5C21.88 5 23 6.12 23 7.5V9H4V8.5Z"
            fill="#C4B5FD"
            fillOpacity="0.9"
          />
          <rect x="17.5" y="12.5" width="8.5" height="5.5" rx="2.5" fill="#DDD6FE" />
          <circle cx="20.7" cy="15.25" r="1.25" fill="#5B21B6" />
          <defs>
            <linearGradient id="walletBody" x1="2" y1="6" x2="24" y2="23" gradientUnits="userSpaceOnUse">
              <stop stopColor="#A78BFA" />
              <stop offset="1" stopColor="#6D28D9" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="flex flex-col leading-tight">
        <span className={`${titleSize} font-extrabold tracking-tight font-display`}>
          <span className={darkText ? 'text-[#1b1438]' : 'text-white'}>Spend</span>
          <span className={darkText ? 'text-[#7c3aed]' : 'text-[#a78bfa]'}>Wise</span>
        </span>
        {showTagline && (
          <span
            className={`text-[11px] font-medium tracking-wide ${
              darkText ? 'text-[#6c638c]' : 'text-[#c4b5fd]/85'
            }`}
          >
            Track • Plan • Save
          </span>
        )}
      </div>
    </div>
  );
};
