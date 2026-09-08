import { NavLink } from 'react-router-dom';
import {
  Activity,
  Cpu,
  FolderGit2,
  User,
  LayoutDashboard,
  Binary,
  Trophy,
  History,
} from 'lucide-react';

import { useAppConfig } from '../../context/AppConfigContext';

const NAV = [
  { path: '/', label: 'Diagnostic Dashboard', icon: LayoutDashboard },
  { path: '/circuit', label: 'Circuit Inspector', icon: Binary },
  { path: '/benchmark', label: 'Benchmark Battleground', icon: Trophy },
  { path: '/audit', label: 'Audit History', icon: History },
];

export default function TopBar() {
  const { specialty, config, isDataFed } = useAppConfig();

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
                <span className="text-xs font-mono uppercase px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold border border-slate-200 shadow-2xs">
                  HQML v4.2
                </span>
                <span
                  className={`hidden sm:inline-flex text-[11px] font-mono uppercase px-2.5 py-1 rounded-lg font-bold border shadow-2xs transition-all duration-500 ${specialtyBadgeStyle}`}
                >
                  {isDataFed ? `${config.name} Enclave` : 'Standby Enclave'}
                </span>
              </div>
              <span className="text-xs text-slate-500 font-medium tracking-wide">
                Quantum Clinical Intelligence &amp; Epistatic Biomarker Diagnostics
              </span>
            </div>
          </NavLink>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-2">
            {NAV.map(({ path, label, icon: Icon }) => (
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
          </nav>
        </div>

        {/* Right Status & Badges */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Live indicator */}
          <div className="hidden md:flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold font-mono tracking-wide shadow-2xs">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
            </span>
            <span>SYSTEM LIVE</span>
          </div>

          {/* QPU Allocation Chip */}
          <div className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold font-mono">
            <Activity className={`w-4 h-4 ${isDataFed ? 'text-blue-600' : 'text-slate-400'}`} />
            <span>
              {isDataFed ? (
                <>IBM Eagle r3 <span className="text-slate-400">(127Q)</span></>
              ) : (
                <>QPU: Standby <span className="text-slate-400">(127Q Enclave)</span></>
              )}
            </span>
          </div>

          {/* Case Session Chip */}
          <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-2xl bg-blue-50 border border-blue-200/80 text-blue-800 text-xs font-bold font-mono shadow-2xs">
            <FolderGit2 className="w-4 h-4 text-blue-600" />
            <span>{isDataFed ? `#${config.patientUuid}` : 'Case: Standby'}</span>
          </div>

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
        {NAV.map(({ path, label, icon: Icon }) => (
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
    </header>
  );
}
