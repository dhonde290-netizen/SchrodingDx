import { NavLink } from 'react-router-dom';
import {
  Cpu,
  User,
  LayoutDashboard,
  Binary,
  Trophy,
  History,
  Terminal,
} from 'lucide-react';

import { useAppConfig } from '../../context/AppConfigContext';

const NAV = [
  { path: '/', label: 'Diagnostic Dashboard', icon: LayoutDashboard },
  { path: '/circuit', label: 'Circuit Inspector', icon: Binary },
  { path: '/benchmark', label: 'Benchmark Battleground', icon: Trophy },
  { path: '/audit', label: 'Audit History', icon: History },
];

export default function TopBar() {
  const { specialty, config, showTechView, setShowTechView } = useAppConfig();

  if (!config) return null;

  const logoGradient =
    specialty === 'cardio'
      ? 'from-rose-700 via-rose-600 to-red-600 shadow-rose-500/25'
      : specialty === 'neuro'
      ? 'from-purple-700 via-violet-600 to-indigo-600 shadow-purple-500/25'
      : 'from-blue-700 via-blue-600 to-indigo-600 shadow-blue-500/25'; //hello

  const dxColor =
    specialty === 'cardio'
      ? 'text-rose-600'
      : specialty === 'neuro'
      ? 'text-purple-600'
      : 'text-blue-600';

  const specialtyBadgeStyle =
    specialty === 'cardio'
      ? 'bg-rose-50 text-rose-700 border-rose-200/80'
      : specialty === 'neuro'
      ? 'bg-purple-50 text-purple-700 border-purple-200/80'
      : 'bg-blue-50 text-blue-700 border-blue-200/80';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-lg border-b border-slate-200/90 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-colors duration-500">
      <div className="max-w-[1640px] mx-auto h-24 px-6 sm:px-8 lg:px-12 flex items-center justify-between gap-6">
        {/* Left: Brand & Logo */}
        <div className="flex items-center gap-10 xl:gap-12">
          <NavLink to="/" className="flex items-center gap-4 group">
            <div
              className={`w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr ${logoGradient} flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-all duration-500`}
            >
              <Cpu className="w-7 h-7 text-white" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-950">
                  Schroding<span className={`${dxColor} transition-colors duration-500`}>Dx</span>
                </span>
              </div>
              <span className="text-xs text-slate-500 font-medium tracking-wide">
                Quantum Clinical Intelligence &amp; Epistatic Biomarker Diagnostics
              </span>
            </div>
          </NavLink>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-2">
            {NAV.filter(nav => nav.path !== '/circuit' && nav.path !== '/benchmark').map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                end={path === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-5 py-3 rounded-2xl text-sm font-semibold transition-all ${
                    isActive
                      ? `${specialtyBadgeStyle} shadow-xs font-bold`
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {label}
              </NavLink>
            ))}
            <button
              onClick={() => setShowTechView(!showTechView)}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all shadow-sm border ml-2 ${
                showTechView
                  ? 'bg-slate-900 text-emerald-400 border-slate-800 ring-2 ring-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Terminal className={`w-4 h-4 ${showTechView ? 'text-emerald-400' : ''}`} />
              {showTechView ? "Tech View Active" : "Tech View"}
            </button>
          </nav>
        </div>

        {/* Right Status & Badges */}
        <div className="flex items-center gap-3 sm:gap-4">

          {/* Clinician Profile */}
          <NavLink
            to="/profile"
            className="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-blue-50 border border-slate-200/90 hover:border-blue-300 flex items-center justify-center text-slate-700 hover:text-blue-700 transition-all shadow-xs"
            aria-label="Clinician Profile"
          >
            <User className="w-6 h-6" />
          </NavLink>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      <div className="xl:hidden flex items-center gap-2 overflow-x-auto px-4 py-2 border-t border-slate-100 bg-slate-50/70">
        {NAV.filter(nav => nav.path !== '/circuit' && nav.path !== '/benchmark').map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              `shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-blue-600 text-white font-semibold shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`
            }
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </NavLink>
        ))}
      </div>

      {/* Sub Navigation Bar for Tech View */}
      <div className={`overflow-hidden transition-all duration-300 ease-in-out ${showTechView ? 'max-h-24 opacity-100' : 'max-h-0 opacity-0'}`}>
        {/* Desktop Tech Sub-nav */}
        <div className="hidden xl:flex items-center gap-4 px-6 sm:px-8 lg:px-12 py-3 bg-slate-900 border-t border-slate-800 shadow-inner">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider pr-4 border-r border-slate-700">
            <Terminal className="w-4 h-4 text-emerald-400" />
            Tech View Workspace
          </div>
          <nav className="flex items-center gap-2">
            {NAV.filter(nav => nav.path === '/circuit' || nav.path === '/benchmark').map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? `bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-xs font-bold`
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Mobile Tech Sub-nav */}
        <div className="xl:hidden flex items-center gap-2 overflow-x-auto px-4 py-2 border-t border-slate-800 bg-slate-900 shadow-inner">
          <div className="shrink-0 flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider pr-2 border-r border-slate-700">
            <Terminal className="w-3 h-3 text-emerald-400" /> TECH
          </div>
          {NAV.filter(nav => nav.path === '/circuit' || nav.path === '/benchmark').map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold shadow-xs'
                    : 'bg-transparent border border-transparent hover:bg-slate-800 text-slate-400 hover:text-slate-200'
                }`
              }
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </NavLink>
          ))}
        </div>
      </div>
    </header>
  );
}
