import { useState } from 'react';
import {
  History,
  Download,
  ShieldCheck,
  Bot,
  User,
} from 'lucide-react';

const LOGS = [
  { id: 'AUTH-9421', timestamp: '2025-05-12 14:02:11', user: 'Dr. Sarah Chen', role: 'Chief Oncologist', action: 'Accessed Patient Record #9042-MAL', status: 'SUCCESS', details: 'Zero-Trust ZK-Proof Validated' },
  { id: 'QDX-1102',  timestamp: '2025-05-12 14:05:44', user: 'Dr. Sarah Chen', role: 'Chief Oncologist', action: 'Initiated Quantum VQC Pipeline', status: 'SUCCESS', details: 'IBM Eagle r3 backend. 8,192 shots.' },
  { id: 'SYST-004',  timestamp: '2025-05-12 14:05:51', user: 'SYSTEM (HQML)',  role: 'Q-Co-Processor', action: 'State Decoherence Alert', status: 'WARNING', details: 'Tr(ρ²) dropped to 0.88. Auto-calibrated.' },
  { id: 'QDX-1103',  timestamp: '2025-05-12 14:06:12', user: 'SYSTEM (HQML)',  role: 'Q-Co-Processor', action: 'Pipeline Convergence Reached', status: 'SUCCESS', details: 'Malignancy Probability: 94.2%' },
  { id: 'DATA-774',  timestamp: '2025-05-12 14:10:05', user: 'Dr. James Ryu',  role: 'Pathologist', action: 'Downloaded Diagnostic Report', status: 'SUCCESS', details: 'Encrypted via AES-256' },
  { id: 'CRISP-99',  timestamp: '2025-05-12 14:15:30', user: 'SYSTEM (EDI)',   role: 'Synthesis Engine', action: 'Generated gRNA Candidate', status: 'SUCCESS', details: 'Locus 17q21.31 (BRCA1)' },
  { id: 'AUTH-9422', timestamp: '2025-05-12 15:30:00', user: 'Unknown IP',     role: 'Unauthenticated', action: 'API Endpoint Probe', status: 'DENIED', details: 'Blocked by Edge WAF' },
];

export default function AuditHistory() {
  const [filter, setFilter] = useState<'all' | 'SUCCESS' | 'WARNING' | 'DENIED'>('all');

  const filteredLogs = LOGS.filter(l => filter === 'all' || l.status === filter);

  return (
    <div className="w-full max-w-[1560px] mx-auto px-6 sm:px-8 lg:px-10 space-y-8">
      {/* Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-10 shadow-xs space-y-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-blue-700">
              <History className="w-4 h-4 text-blue-600" />
              HIPAA / GDPR Compliance Ledger
            </div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Immutable Audit History</h1>
            <p className="text-sm text-slate-500 max-w-2xl">
              Cryptographically signed ledger of all diagnostic workflows, user access, and system events. This log satisfies CFR 21 Part 11 requirements.
            </p>
          </div>
          <div className="flex items-center gap-3 self-stretch lg:self-auto justify-end">
            <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-xs font-semibold transition-all border border-slate-200">
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Blockchain Anchored
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200/80">
            {(['all','SUCCESS','WARNING','DENIED'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-all ${
                  filter === f ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}>
                {f === 'all' ? 'All Events' : f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Log Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">Timestamp (UTC)</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">Event ID</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">User / Entity</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">Role</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">Action</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">Status</th>
                <th className="px-6 py-4 font-semibold min-w-[200px]">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log, i) => (
                <tr key={i} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-slate-500">{log.timestamp}</td>
                  <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-900">{log.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="flex items-center gap-2 font-sans font-medium text-slate-800">
                      {log.user.startsWith('SYSTEM') ? (
                        <Bot className="w-4 h-4 text-blue-600" />
                      ) : (
                        <User className="w-4 h-4 text-slate-500" />
                      )}
                      {log.user}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-500 font-sans">{log.role}</td>
                  <td className="px-6 py-4 text-slate-900 font-medium font-sans">{log.action}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      log.status === 'SUCCESS' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      log.status === 'WARNING' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}>
                      {log.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-600 max-w-xs truncate" title={log.details}>
                    {log.details}
                  </td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400 font-sans text-sm">
                    No compliance events match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
