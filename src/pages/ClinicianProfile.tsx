import React from 'react';

export default function ClinicianProfile() {
  return (
    <div className="flex flex-col w-full px-gutter-desktop py-space-lg gap-space-lg max-w-[1560px] mx-auto">
      {/* Header & ID Card */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col md:flex-row gap-space-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-bl-full pointer-events-none"></div>
        
        {/* Avatar/Badge */}
        <div className="flex flex-col items-center gap-space-sm shrink-0 z-10">
          <div className="w-32 h-32 rounded-full bg-surface-container border-4 border-surface flex items-center justify-center text-primary shadow-sm overflow-hidden relative">
            <span className="material-symbols-outlined text-[64px] opacity-20">person</span>
            {/* Real avatar would go here */}
            <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-transparent"></div>
          </div>
          <span className="px-space-sm py-space-2xs rounded-full bg-tertiary/10 text-tertiary font-code-sm text-code-sm font-semibold uppercase tracking-wider flex items-center gap-space-2xs">
            <span className="material-symbols-outlined text-[14px]">verified_user</span> Tier 1 Auth
          </span>
        </div>

        {/* Details */}
        <div className="flex flex-col justify-center gap-space-xs z-10">
          <div className="flex items-center gap-space-xs">
            <h1 className="font-headline-lg text-headline-lg text-on-surface">Dr. Sarah Chen, MD, PhD</h1>
          </div>
          <div className="font-title-md text-title-md text-primary font-medium">Chief Oncologist &amp; Bioinformatics Lead</div>
          <div className="font-body-md text-body-md text-on-surface-variant flex items-center gap-space-xs mt-space-2xs">
            <span className="material-symbols-outlined text-[18px]">local_hospital</span> Massachusetts General Hospital
          </div>
          
          <div className="flex flex-wrap gap-space-md mt-space-md pt-space-md border-t border-outline-variant/30">
            <div className="flex flex-col gap-space-2xs">
              <span className="font-label-md text-label-md text-secondary uppercase">NPI Number</span>
              <span className="font-code-base text-code-base text-on-surface">1932405812</span>
            </div>
            <div className="h-10 w-px bg-outline-variant/30 mx-space-sm"></div>
            <div className="flex flex-col gap-space-2xs">
              <span className="font-label-md text-label-md text-secondary uppercase">Access Level</span>
              <span className="font-code-base text-code-base text-on-surface">Global PII &amp; Quantum Diagnostics</span>
            </div>
            <div className="h-10 w-px bg-outline-variant/30 mx-space-sm"></div>
            <div className="flex flex-col gap-space-2xs">
              <span className="font-label-md text-label-md text-secondary uppercase">Last Login</span>
              <span className="font-code-base text-code-base text-on-surface">2025-05-12 14:02 UTC</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-space-lg">
        {/* Settings */}
        <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md">
          <div className="flex items-center gap-space-sm border-b border-outline-variant/30 pb-space-sm">
            <span className="material-symbols-outlined text-on-surface-variant text-[24px]">manage_accounts</span>
            <h2 className="font-title-md text-title-md text-on-surface">Account Settings</h2>
          </div>
          
          <div className="flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-body-md text-body-md text-on-surface font-medium">Two-Factor Authentication (2FA)</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">Required for zero-trust enclave access</span>
              </div>
              <span className="px-space-sm py-space-xs rounded bg-tertiary/10 text-tertiary font-code-sm text-code-sm font-semibold">Enabled (YubiKey)</span>
            </div>
            <div className="flex items-center justify-between pt-space-sm border-t border-outline-variant/20">
              <div className="flex flex-col">
                <span className="font-body-md text-body-md text-on-surface font-medium">Data Locality Preference</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">Default region for homomorphic encryption</span>
              </div>
              <select className="bg-surface-container p-space-xs rounded font-code-sm text-code-sm text-on-surface border-none outline-none">
                <option>US East (N. Virginia)</option>
                <option>EU (Frankfurt)</option>
                <option>UK (London)</option>
              </select>
            </div>
            <div className="flex items-center justify-between pt-space-sm border-t border-outline-variant/20">
              <div className="flex flex-col">
                <span className="font-body-md text-body-md text-on-surface font-medium">Session Timeout</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">Auto-logout after inactivity</span>
              </div>
              <select className="bg-surface-container p-space-xs rounded font-code-sm text-code-sm text-on-surface border-none outline-none">
                <option>15 Minutes (HIPAA Strict)</option>
                <option>30 Minutes</option>
                <option>1 Hour</option>
              </select>
            </div>
          </div>
        </div>

        {/* Activity Summary */}
        <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md">
          <div className="flex items-center gap-space-sm border-b border-outline-variant/30 pb-space-sm">
            <span className="material-symbols-outlined text-primary text-[24px]">monitoring</span>
            <h2 className="font-title-md text-title-md text-on-surface">30-Day Activity Summary</h2>
          </div>
          
          <div className="grid grid-cols-2 gap-space-sm">
            <div className="bg-surface-container-low p-space-md rounded-lg flex flex-col gap-space-2xs">
              <span className="font-code-sm text-code-sm text-secondary uppercase">Quantum Diagnostics Run</span>
              <span className="font-data-metric text-[32px] text-primary">142</span>
            </div>
            <div className="bg-surface-container-low p-space-md rounded-lg flex flex-col gap-space-2xs">
              <span className="font-code-sm text-code-sm text-secondary uppercase">CRISPR gRNA Synthesized</span>
              <span className="font-data-metric text-[32px] text-tertiary">38</span>
            </div>
            <div className="bg-surface-container-low p-space-md rounded-lg flex flex-col gap-space-2xs">
              <span className="font-code-sm text-code-sm text-secondary uppercase">High-Risk Cases Identified</span>
              <span className="font-data-metric text-[32px] text-error">12</span>
            </div>
            <div className="bg-surface-container-low p-space-md rounded-lg flex flex-col gap-space-2xs">
              <span className="font-code-sm text-code-sm text-secondary uppercase">Avg. Diagnostic Latency</span>
              <span className="font-data-metric text-[32px] text-on-surface">84ms</span>
            </div>
          </div>
          <button className="mt-space-sm w-full py-space-sm rounded-lg bg-surface-container hover:bg-surface-container-highest text-on-surface transition-colors font-label-md text-label-md font-semibold">
            View Full Personal Audit Log
          </button>
        </div>
      </div>
    </div>
  );
}
