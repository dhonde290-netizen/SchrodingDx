import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import {
  Cpu,
  User,
  LayoutDashboard,
  Binary,
  BarChart3,
  History,
  Terminal,
} from 'lucide-react';

import { useAppConfig } from '../../context/AppConfigContext';

const NAV = [
  { path: '/', label: 'Diagnostic Dashboard', icon: LayoutDashboard },
  { path: '/circuit', label: 'Circuit Inspector', icon: Binary },
  { path: '/benchmark', label: 'Benchmark Battleground', icon: BarChart3 },
  { path: '/audit', label: 'Audit History', icon: History },
];

const TECH_SECTIONS = [
  { id: 'workspace' as const, label: 'Tech View Workspace', icon: Terminal },
  { id: 'circuit'   as const, label: 'Circuit Inspector',   icon: Binary   },
  { id: 'benchmark' as const, label: 'Benchmark Battleground', icon: BarChart3 },
];

export default function TopBar() {
  const {
    specialty, config,
    showTechView, setShowTechView,
    activeTechSection, setActiveTechSection,
  } = useAppConfig();

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.pathname === '/circuit') setActiveTechSection('circuit');
    else if (location.pathname === '/benchmark') setActiveTechSection('benchmark');
    else if (location.pathname === '/') setActiveTechSection('workspace');
  }, [location.pathname, setActiveTechSection]);

  const handleTechSectionClick = (id: string) => {
    setActiveTechSection(id as any);
    if (id === 'workspace') navigate('/');
    else if (id === 'circuit') navigate('/circuit');
    else if (id === 'benchmark') navigate('/benchmark');
  };

  if (!config) return null;

  const logoGradient =
    specialty === 'cardio'
      ? 'from-rose-700 via-rose-600 to-red-600 shadow-rose-500/25'
      : specialty === 'neuro'
      ? 'from-purple-700 via-violet-600 to-indigo-600 shadow-purple-500/25'
      : 'from-blue-700 via-blue-600 to-indigo-600 shadow-blue-500/25';

  const dxColor =
    specialty === 'cardio' ? 'text-rose-600'
    : specialty === 'neuro' ? 'text-purple-600'
    : 'text-blue-600';

  /** Shared active-link pill style (specialty-aware) */
  const activeNavClass =
    specialty === 'cardio'
      ? 'bg-rose-50 text-rose-700 border border-rose-200/80 shadow-xs'
      : specialty === 'neuro'
      ? 'bg-purple-50 text-purple-700 border border-purple-200/80 shadow-xs'
      : 'bg-blue-50 text-blue-700 border border-blue-200/80 shadow-xs';

  const inactiveNavClass =
    'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent';


  return (
    <header className="fixed top-4 left-0 right-0 mx-auto w-[96%] max-w-6xl z-50 bg-white/95 backdrop-blur-lg border border-slate-200/90 rounded-3xl shadow-xl shadow-slate-200/40 transition-colors duration-500">

      {/* ── Main Bar ───────────────────────────────────────────── */}
      <div className="relative max-w-[1640px] mx-auto h-20 px-6 sm:px-8 lg:px-12 flex items-center justify-between gap-6">

        {/* Left: Brand */}
        <div className="flex items-center gap-4">
          <NavLink to="/" className="flex items-center gap-4 group shrink-0">
            <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${logoGradient} flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-all duration-300`}>
              <Cpu className="w-6 h-6 text-white" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-[22px] font-extrabold tracking-tight text-slate-950">
                Schroding<span className={`${dxColor} transition-colors duration-500`}>Dx</span>
              </span>
              <span className="text-[11px] text-slate-400 font-medium tracking-wide mt-0.5">
                Quantum Clinical Intelligence
              </span>
            </div>
          </NavLink>
        </div>

        {/* Center: Desktop Nav */}
        <nav className="hidden xl:flex items-center justify-center gap-1 absolute left-1/2 -translate-x-1/2">
            {NAV
              .filter(n => n.path !== '/circuit' && n.path !== '/benchmark')
              .map(({ path, label, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={path === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                      isActive ? activeNavClass : inactiveNavClass
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </NavLink>
              ))}

            {/* Tech View Toggle — same pill shape as nav links */}
            <button
              onClick={() => setShowTechView(!showTechView)}
              className={`flex items-center gap-2.5 px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all ml-3 border ${
                showTechView
                  ? 'bg-slate-900 text-emerald-400 border-slate-700 shadow-sm shadow-slate-900/20 ring-1 ring-emerald-500/30'
                  : 'text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Terminal className={`w-4 h-4 ${showTechView ? 'text-emerald-400' : ''}`} />
              {showTechView ? 'Tech View Active' : 'Tech View'}
            </button>
          </nav>

        {/* Right: Profile */}
        <div className="flex items-center gap-3">
          <NavLink
            to="/profile"
            className="w-10 h-10 rounded-2xl bg-slate-100 hover:bg-blue-50 border border-slate-200/90 hover:border-blue-300 flex items-center justify-center text-slate-600 hover:text-blue-700 transition-all shadow-xs"
            aria-label="Clinician Profile"
          >
            <User className="w-5 h-5" />
          </NavLink>
        </div>
      </div>

      {/* ── Mobile Nav Row ──────────────────────────────────────── */}
      <div className="xl:hidden flex items-center gap-2 overflow-x-auto px-4 py-2 border-t border-slate-100 bg-slate-50/70">
        {NAV
          .filter(n => n.path !== '/circuit' && n.path !== '/benchmark')
          .map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              className={({ isActive }) =>
                `shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </NavLink>
          ))}
        <button
          onClick={() => setShowTechView(!showTechView)}
          className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ml-1 ${
            showTechView
              ? 'bg-slate-900 text-emerald-400 border-slate-700'
              : 'bg-white border-slate-200 text-slate-600'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          Tech View
        </button>
      </div>

      {/* ── Section Tabs Bar — slides in when Tech View is on ───── */}
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          showTechView ? 'max-h-14 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        {/* Desktop Section Tabs — floating centered pill */}
        <div className="hidden xl:flex items-center justify-center py-2 border-t border-slate-100 bg-white/80">
          <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-full p-1 shadow-sm">
            {TECH_SECTIONS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => handleTechSectionClick(id)}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                  activeTechSection === id
                    ? 'bg-white text-blue-700 shadow-sm border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Section Tabs — floating centered pill */}
        <div className="xl:hidden flex items-center justify-center py-2 border-t border-slate-100 bg-white/80">
          <div className="flex items-center gap-0.5 bg-slate-100 border border-slate-200 rounded-full p-1 shadow-sm">
            {[
              { id: 'workspace' as const, label: 'Workspace',  icon: Terminal },
              { id: 'circuit'   as const, label: 'Circuit',    icon: Binary   },
              { id: 'benchmark' as const, label: 'Benchmark',  icon: BarChart3 },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => handleTechSectionClick(id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  activeTechSection === id
                    ? 'bg-white text-blue-700 shadow-sm border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-3 h-3" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

    </header>
  );
}
