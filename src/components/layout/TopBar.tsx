import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

const NAV = [
  { path: '/',              label: 'Diagnostic Dashboard', data: 'diagnostic-dashboard' },
  { path: '/circuit',       label: 'Circuit Inspector',    data: 'circuit-inspector' },
  { path: '/benchmark',     label: 'Benchmark Battleground', data: 'benchmark-battleground' },
  { path: '/audit',         label: 'Audit History',        data: 'audit-history' },
];

export default function TopBar() {
  const location = useLocation();

  return (
    <header className="fixed top-0 w-full z-50 bg-surface-container-lowest/95 backdrop-blur-xl border-b border-outline-variant/30 shadow-[0_1px_8px_rgba(10,37,64,0.04)]">
      <div className="h-16 w-full px-gutter-desktop flex items-center justify-between gap-space-lg">
        {/* Logo + Nav */}
        <div className="flex items-center gap-space-xl">
          <div className="flex items-center gap-space-sm">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-on-primary shadow-sm">
              <span className="material-symbols-outlined text-[20px]">memory</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-space-xs">
                <span className="font-title-md text-title-md tracking-tight text-on-surface">
                  Schroding<span className="text-primary">Dx</span>
                </span>
                <span className="font-code-sm text-code-sm uppercase px-space-xs py-space-2xs rounded bg-surface-container-high text-on-surface-variant font-semibold tracking-wider">
                  HQML
                </span>
              </div>
              <span className="font-code-sm text-code-sm text-on-surface-variant leading-none">
                Quantum Diagnostics v4.2
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-space-xs">
            {NAV.map(({ path, label }) => (
              <NavLink
                key={path}
                to={path}
                end={path === '/'}
                className={({ isActive }) =>
                  `px-space-md py-space-sm rounded-lg font-body-md text-body-md transition-all ${
                    isActive
                      ? 'bg-surface-container text-primary font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right badges */}
        <div className="flex items-center gap-space-md">
          <div className="hidden md:flex items-center gap-space-sm px-space-md py-space-xs rounded-full bg-surface-container-low border border-outline-variant/30 text-tertiary">
            <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
            <span className="font-code-sm text-code-sm font-semibold tracking-wide uppercase">System Live</span>
          </div>
          <div className="hidden lg:flex items-center gap-space-xs px-space-md py-space-xs rounded-lg bg-surface-container-low border border-outline-variant/30">
            <span className="material-symbols-outlined text-[15px] text-secondary">memory</span>
            <span className="font-code-sm text-code-sm text-on-surface font-medium">
              IBM Eagle r3 <span className="text-on-surface-variant">(127Q)</span>
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-space-xs px-space-md py-space-xs rounded-lg bg-surface-container border border-outline-variant/40">
            <span className="material-symbols-outlined text-[15px] text-primary">folder_shared</span>
            <span className="font-code-sm text-code-sm text-on-surface font-semibold">#QDX-8842</span>
          </div>
          <NavLink
            to="/profile"
            className="w-8 h-8 rounded-full bg-primary flex items-center justify-center hover:opacity-90 transition-opacity"
            aria-label="Clinician Profile"
          >
            <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
          </NavLink>
        </div>
      </div>

      {/* Mobile nav drawer (simple bottom strip) */}
      <div className="xl:hidden flex items-center gap-space-xs overflow-x-auto px-space-md pb-space-xs">
        {NAV.map(({ path, label }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              `shrink-0 px-space-sm py-space-2xs rounded-full font-code-sm text-code-sm transition-all ${
                isActive
                  ? 'bg-primary text-on-primary font-semibold'
                  : 'bg-surface-container text-on-surface-variant'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </div>
    </header>
  );
}
