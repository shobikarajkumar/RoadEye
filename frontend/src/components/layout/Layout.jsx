import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Map as MapIcon,
  Activity,
  FileText,
  ClipboardCheck,
  Cpu,
  ShieldCheck,
  User,
  LogOut,
  LogIn,
  Menu,
  X,
  Radio,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/map', label: 'Road Map', icon: MapIcon },
  { to: '/live', label: 'Live Monitoring', icon: Activity, badge: 'DEMO' },
  { to: '/reports', label: 'Reports & Review', icon: FileText },
  { to: '/validation', label: 'Validation Lab', icon: ClipboardCheck },
  { to: '/hardware', label: 'ESP32 Hardware', icon: Cpu },
];

const pageTitles = {
  '/': { title: 'Command Dashboard', subtitle: 'Intelligent road-condition monitoring overview' },
  '/map': { title: 'Interactive Road Map', subtitle: 'Geospatial visualization of candidate & verified events' },
  '/live': { title: 'Live Sensor Monitoring', subtitle: 'ESP32 + MPU6050 + NEO-6M telemetry & simulated demo mode' },
  '/reports': { title: 'Reports Management', subtitle: 'Search, inspect, attach photographs, verify & export events' },
  '/validation': { title: 'Validation & Calibration', subtitle: 'Appendix I controlled test record format & honest metrics' },
  '/hardware': { title: 'Hardware Architecture', subtitle: 'ESP32 wiring, MPU6050 I²C, NEO-6M UART & ingestion API' },
  '/admin': { title: 'Admin Console', subtitle: 'Manage users, roles, ESP32 device thresholds & system health' },
  '/profile': { title: 'User Profile', subtitle: 'Manage your account information and credentials' },
};

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const meta = pageTitles[location.pathname] || {
    title: 'RoadEye Platform',
    subtitle: 'Intelligent Pothole Detection & Road Condition Mapping',
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-navy-900 text-slate-200">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <NavLink to="/" className="flex items-center gap-3 group" onClick={() => setSidebarOpen(false)}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 shadow-lg shadow-brand-600/30 group-hover:scale-105 transition">
            <Radio className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight text-white leading-none">RoadEye</p>
            <p className="text-[10px] font-medium uppercase tracking-widest text-brand-400 mt-1">
              Smart Road Intel
            </p>
          </div>
        </NavLink>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400/80">
          Monitoring
        </p>
        {navItems.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-600/25'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {label}
            </span>
            {badge && (
              <span className="rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-300 border border-amber-400/30">
                {badge}
              </span>
            )}
          </NavLink>
        ))}

        <div className="pt-5">
          <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400/80">
            Administration
          </p>
          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-md shadow-brand-600/25'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <ShieldCheck className="h-4.5 w-4.5 shrink-0" />
              Admin Console
            </NavLink>
          )}
          <NavLink
            to="/profile"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-600/25'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <User className="h-4.5 w-4.5 shrink-0" />
            Profile & Account
          </NavLink>
        </div>
      </nav>

      {/* Hardware status indicator + user card */}
      <div className="border-t border-white/10 p-4 space-y-3">
        <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <span className="relative flex h-2.5 w-2.5">
              <span className="pulse-ring absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400" />
            </span>
            ESP32 Standby Mode
          </div>
          <p className="mt-1 text-[11px] text-slate-400 leading-snug">
            Demo simulator ready. Connect hardware to switch live.
          </p>
        </div>

        {isAuthenticated ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-navy-800/80 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
              <p className="truncate text-[10px] uppercase tracking-wider text-brand-400">
                {user?.role}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-red-300 transition"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <NavLink
            to="/login"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center justify-center gap-2 rounded-xl bg-brand-600/90 hover:bg-brand-600 px-3 py-2.5 text-xs font-semibold text-white transition"
          >
            <LogIn className="h-4 w-4" />
            Sign In to Review Events
          </NavLink>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f7fb]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col z-30 shadow-xl">
        {renderSidebarContent()}
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-navy-800 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base sm:text-lg font-bold text-navy-900 leading-tight">
                {meta.title}
              </h1>
              <p className="hidden sm:block truncate text-xs text-slate-500">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-navy-50 border border-navy-100 px-3 py-1 text-xs font-medium text-navy-700">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
              KPRIET · Coimbatore
            </span>
            {isAuthenticated ? (
              <NavLink
                to="/profile"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-800 hover:border-brand-300 transition"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-[11px] font-bold text-white">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline">{user?.name?.split(' ')[0]}</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              </NavLink>
            ) : (
              <NavLink to="/login" className="re-btn-primary py-1.5 px-3.5 text-xs">
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </NavLink>
            )}
          </div>
        </header>

        {/* Page outlet */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>

        <footer className="border-t border-slate-200/70 bg-white px-4 sm:px-8 py-4 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            <span className="font-semibold text-navy-800">RoadEye</span> — Intelligent Pothole Detection &amp; Road Condition Mapping
          </p>
          <p>KPR Institute of Engineering and Technology · Anna University · Dec 2026</p>
        </footer>
      </div>
    </div>
  );
}
