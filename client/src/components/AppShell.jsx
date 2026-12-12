import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  ChevronDown,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  Target,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SpendWiseLogo } from './SpendWiseLogo';
import { apiRequest } from '../utils/api';

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/dashboard', icon: Home },
  { label: 'Transactions', path: '/transactions', icon: ArrowLeftRight },
  { label: 'Budget Planner', path: '/budget', icon: Target },
  { label: 'Analytics', path: '/analytics', icon: BarChart3 },
  { label: 'Advisor', path: '/advisor', icon: Sparkles },
  { label: 'Profile', path: '/profile', icon: User },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export const AppShell = ({ children, alerts = [], onGlobalSearch }) => {
  const { user, logout, updateUserState } = useAuth();
  const navigate = useNavigate();

  // IMPORTANT REQUIREMENT: Sidebar starts HIDDEN initially!
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const searchInputRef = useRef(null);

  const isMidnight =
    user?.theme === 'midnight' ||
    (user?.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchValue.trim();
    if (onGlobalSearch) {
      onGlobalSearch(q);
    } else {
      navigate(q ? `/transactions?search=${encodeURIComponent(q)}` : '/transactions');
    }
  };

  const toggleTheme = async () => {
    const nextTheme = isMidnight ? 'lavender' : 'midnight';
    try {
      const data = await apiRequest('/user/settings', {
        method: 'PATCH',
        body: { theme: nextTheme },
      });
      updateUserState(data.user);
    } catch {
      // ignore transient error
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isMidnight
          ? 'theme-midnight bg-gradient-to-br from-[#0b061a] via-[#130a2b] to-[#1a0f3b] text-white'
          : 'bg-gradient-to-br from-[#f5f2ff] via-[#ede8ff] to-[#faf8ff] text-[#171230]'
      }`}
    >
      {/* Mobile Backdrop when sidebar open */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-[#0d0720]/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* COLLAPSIBLE SIDEBAR (Initially hidden; slides open on demand) */}
      <aside
        aria-label="Primary Navigation"
        className={`fixed top-0 left-0 z-40 h-full w-68 flex flex-col justify-between bg-gradient-to-b from-[#1e1044] via-[#170c36] to-[#110829] text-white border-r border-violet-300/15 shadow-[12px_0_40px_rgba(17,8,41,0.35)] transition-transform duration-300 ease-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Sidebar Header */}
          <div className="flex items-center justify-between px-5 pt-6 pb-5 border-b border-white/10">
            <SpendWiseLogo size="md" showTagline />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-violet-200 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 7 Main Nav Links + Logout = 8 Items (NO Report item!) */}
          <nav className="px-3.5 py-5 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => {
                    if (window.innerWidth < 1024) setSidebarOpen(false);
                  }}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white shadow-[0_6px_20px_rgba(124,58,237,0.45)]'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-all cursor-pointer mt-2"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Logout</span>
            </button>
          </nav>
        </div>

        {/* Bottom Inspiring Illustration Card matching Reference Image 2 */}
        <div className="p-4 m-3.5 rounded-2xl bg-gradient-to-br from-[#3b1c7a]/70 to-[#1e1042]/90 border border-violet-300/20 relative overflow-hidden">
          <p className="text-xs italic font-semibold text-violet-100 leading-relaxed relative z-10">
            &ldquo;Dream Bigger,
            <br />
            Save Smarter!&rdquo;
          </p>
          <div className="mt-3 flex items-end justify-between opacity-70">
            <div className="flex items-end gap-1">
              <span className="w-2.5 h-4 bg-violet-400/50 rounded-t-xs" />
              <span className="w-2.5 h-7 bg-violet-300/60 rounded-t-xs" />
              <span className="w-2.5 h-5 bg-purple-400/50 rounded-t-xs" />
              <span className="w-2.5 h-9 bg-violet-300/75 rounded-t-xs" />
            </div>
            <Sparkles className="w-5 h-5 text-violet-300" />
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA (smoothly adjusts width when sidebar opens/closes on desktop!) */}
      <div
        className={`min-h-screen flex flex-col transition-all duration-300 ease-out ${
          sidebarOpen ? 'lg:pl-68' : 'lg:pl-0'
        }`}
      >
        {/* TOP HEADER BAR */}
        <header
          className={`sticky top-0 z-20 px-4 sm:px-6 lg:px-8 py-3.5 backdrop-blur-xl border-b transition-colors ${
            isMidnight
              ? 'bg-[#12092a]/80 border-violet-300/15'
              : 'bg-white/70 border-violet-200/70'
          }`}
        >
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
            {/* Left: Dashboard / Menu Toggle Button + Brand */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={sidebarOpen}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm transition-all shadow-sm cursor-pointer ${
                  isMidnight
                    ? 'bg-violet-500/20 hover:bg-violet-500/35 text-violet-100 border border-violet-400/30'
                    : 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] hover:from-[#8b5cf6] hover:to-[#7c3aed] text-white shadow-[0_6px_18px_rgba(124,58,237,0.28)]'
                }`}
              >
                {sidebarOpen ? <Menu className="w-4 h-4" /> : <LayoutDashboard className="w-4 h-4" />}
                <span>{sidebarOpen ? 'Hide Menu' : 'Menu'}</span>
              </button>

              {!sidebarOpen && (
                <div className="hidden sm:block">
                  <SpendWiseLogo darkText={!isMidnight} size="sm" />
                </div>
              )}
            </div>

            {/* Center: Search transactions... (Ctrl + K) */}
            <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md hidden md:block">
              <div className="relative flex items-center">
                <Search
                  className={`w-4 h-4 absolute left-3.5 pointer-events-none ${
                    isMidnight ? 'text-violet-300' : 'text-[#7c739e]'
                  }`}
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  placeholder="Search transactions..."
                  className={`w-full pl-10 pr-20 py-2 rounded-full text-sm transition focus:outline-none focus:ring-2 focus:ring-violet-500/30 ${
                    isMidnight
                      ? 'bg-[#211548] border border-violet-300/20 text-white placeholder-slate-400'
                      : 'bg-white border border-violet-200/80 text-[#171230] placeholder-[#8b82ad] shadow-xs'
                  }`}
                />
                <span
                  className={`absolute right-3 text-[11px] font-medium px-2 py-0.5 rounded-md ${
                    isMidnight ? 'bg-white/10 text-violet-200' : 'bg-[#f3efff] text-[#6d28d9]'
                  }`}
                >
                  Ctrl + K
                </span>
              </div>
            </form>

            {/* Right: Theme Toggle, Notifications, User Dropdown */}
            <div className="flex items-center gap-2 sm:gap-3 relative">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className={`p-2 rounded-full border transition cursor-pointer ${
                  isMidnight
                    ? 'bg-[#221647] border-violet-300/20 text-amber-300 hover:bg-[#2d1e5b]'
                    : 'bg-white border-violet-200 text-[#6d28d9] hover:bg-violet-50 shadow-xs'
                }`}
              >
                {isMidnight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Notification Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((p) => !p);
                    setUserMenuOpen(false);
                  }}
                  aria-label="Notifications"
                  className={`relative p-2 rounded-full border transition cursor-pointer ${
                    isMidnight
                      ? 'bg-[#221647] border-violet-300/20 text-violet-200 hover:bg-[#2d1e5b]'
                      : 'bg-white border-violet-200 text-[#4c3e7a] hover:bg-violet-50 shadow-xs'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                  {alerts.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {alerts.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    className={`absolute right-0 mt-2 w-72 rounded-2xl border p-3.5 shadow-xl z-50 ${
                      isMidnight
                        ? 'bg-[#1a103b] border-violet-300/25 text-white'
                        : 'bg-white border-violet-200 text-[#171230]'
                    }`}
                  >
                    <p className="text-xs font-bold uppercase tracking-wider opacity-70 mb-2">
                      Financial Alerts
                    </p>
                    {alerts.length === 0 ? (
                      <p className="text-xs opacity-75 py-2">
                        All budgets and targets look healthy right now.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {alerts.map((a) => (
                          <div
                            key={a.id}
                            className={`p-2.5 rounded-xl text-xs border ${
                              a.severity === 'danger'
                                ? 'bg-rose-500/10 border-rose-400/30 text-rose-500'
                                : a.severity === 'warning'
                                ? 'bg-amber-500/10 border-amber-400/30 text-amber-600'
                                : 'bg-emerald-500/10 border-emerald-400/30 text-emerald-600'
                            }`}
                          >
                            <p className="font-semibold">{a.title}</p>
                            <p className="opacity-85 mt-0.5">{a.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* User Avatar & Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen((p) => !p);
                    setNotifOpen(false);
                  }}
                  className={`flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border transition cursor-pointer ${
                    isMidnight
                      ? 'bg-[#221647] border-violet-300/20 text-white hover:bg-[#2d1e5b]'
                      : 'bg-white border-violet-200 text-[#171230] hover:bg-violet-50 shadow-xs'
                  }`}
                >
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="w-7 h-7 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#6d28d9] text-white text-xs font-bold flex items-center justify-center">
                      {initials}
                    </span>
                  )}
                  <span className="text-xs sm:text-sm font-semibold hidden sm:inline max-w-28 truncate">
                    {user?.fullName?.split(' ')[0] || 'User'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>

                {userMenuOpen && (
                  <div
                    className={`absolute right-0 mt-2 w-48 rounded-2xl border p-2 shadow-xl z-50 ${
                      isMidnight
                        ? 'bg-[#1a103b] border-violet-300/25 text-white'
                        : 'bg-white border-violet-200 text-[#171230]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate('/profile');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs sm:text-sm hover:bg-violet-500/10 flex items-center gap-2 cursor-pointer"
                    >
                      <User className="w-4 h-4 text-violet-500" />
                      <span>Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate('/settings');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs sm:text-sm hover:bg-violet-500/10 flex items-center gap-2 cursor-pointer"
                    >
                      <Settings className="w-4 h-4 text-violet-500" />
                      <span>Settings</span>
                    </button>
                    <div className="my-1 h-px bg-violet-200/30" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs sm:text-sm text-rose-500 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
};
