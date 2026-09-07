import {
  User,
  ShieldCheck,
  Building2,
  Settings,
  Activity,
} from 'lucide-react';

export default function ClinicianProfile() {
  return (
    <div className="w-full max-w-[1560px] mx-auto px-6 sm:px-8 lg:px-10 space-y-8">
      {/* Header & ID Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-10 shadow-xs flex flex-col md:flex-row items-center md:items-start gap-8 relative overflow-hidden">
        {/* Avatar/Badge */}
        <div className="flex flex-col items-center gap-3 shrink-0">
          <div className="w-28 h-28 rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <User className="w-14 h-14" />
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-mono text-xs font-semibold border border-emerald-200 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Tier 1 Auth
          </span>
        </div>

        {/* Details */}
        <div className="flex flex-col justify-center gap-2 text-center md:text-left flex-1">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dr. Sarah Chen, MD, PhD</h1>
          <div className="text-sm text-blue-700 font-semibold">Chief Oncologist &amp; Bioinformatics Lead</div>
          <div className="text-xs text-slate-500 flex items-center justify-center md:justify-start gap-1.5 pt-1">
            <Building2 className="w-4 h-4 text-slate-400" /> Massachusetts General Hospital • Department of Molecular Oncology
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-xs font-mono font-medium text-slate-400 uppercase tracking-wider block">NPI Number</span>
              <span className="text-sm font-mono font-bold text-slate-900">1932405812</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-xs font-mono font-medium text-slate-400 uppercase tracking-wider block">Access Clearance</span>
              <span className="text-sm font-mono font-bold text-blue-700">Global PII &amp; QPU</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-xs font-mono font-medium text-slate-400 uppercase tracking-wider block">Last Active Session</span>
              <span className="text-sm font-mono font-bold text-slate-900">2025-05-12 14:02 UTC</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Settings */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-10 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <Settings className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">Account Security &amp; Compliance</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/60">
              <div>
                <div className="text-sm font-semibold text-slate-900">Two-Factor Authentication (2FA)</div>
                <div className="text-xs text-slate-500">Required for zero-trust enclave access</div>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-mono text-xs font-semibold border border-emerald-200">Enabled (YubiKey)</span>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/60">
              <div>
                <div className="text-sm font-semibold text-slate-900">Data Locality Enclave</div>
                <div className="text-xs text-slate-500">Target cloud region for homomorphic ops</div>
              </div>
              <select className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 font-mono text-xs text-slate-800 outline-none">
                <option>US East (N. Virginia)</option>
                <option>EU (Frankfurt)</option>
                <option>UK (London)</option>
              </select>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/60">
              <div>
                <div className="text-sm font-semibold text-slate-900">Session Inactivity Timeout</div>
                <div className="text-xs text-slate-500">Auto-lock after clinician inactivity</div>
              </div>
              <select className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 font-mono text-xs text-slate-800 outline-none">
                <option>15 Minutes (HIPAA Strict)</option>
                <option>30 Minutes</option>
                <option>1 Hour</option>
              </select>
            </div>
          </div>
        </div>

        {/* Activity Summary */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-10 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <Activity className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">30-Day Clinical Diagnostics Summary</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold block">Quantum VQC Runs</span>
              <span className="font-mono text-3xl font-bold text-blue-700">142</span>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold block">CRISPR Syntheses</span>
              <span className="font-mono text-3xl font-bold text-emerald-700">38</span>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold block">High-Risk Cases</span>
              <span className="font-mono text-3xl font-bold text-rose-600">12</span>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold block">Avg QPU Latency</span>
              <span className="font-mono text-3xl font-bold text-slate-900">84ms</span>
            </div>
          </div>

          <button className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-mono font-semibold transition-all border border-slate-200">
            View Full Personal Audit Log
          </button>
        </div>
      </div>
    </div>
  );
}
