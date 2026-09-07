import React, { useState } from 'react';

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
    <div className="flex flex-col w-full px-gutter-desktop py-space-lg gap-space-lg max-w-[1560px] mx-auto">
      {/* Header */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-tertiary/5 rounded-bl-full pointer-events-none"></div>
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-space-md">
          <div className="flex flex-col gap-space-2xs z-10">
            <div className="flex items-center gap-space-xs">
              <span className="material-symbols-outlined text-on-surface-variant text-[20px]">history</span>
              <span className="font-label-md text-label-md text-secondary uppercase font-semibold">HIPAA / GDPR Compliance Ledger</span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface">Immutable Audit History</h1>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
              Cryptographically signed ledger of all diagnostic workflows, user access, and system events. This log satisfies CFR 21 Part 11 requirements.
            </p>
          </div>
          <div className="flex items-center gap-space-sm z-10">
            <button className="flex items-center gap-space-xs px-space-md py-space-xs rounded-lg bg-surface-container-low text-on-surface-variant font-code-sm text-code-sm hover:bg-surface-container transition-all">
              <span className="material-symbols-outlined text-[18px]">download</span> Export CSV
            </button>
            <div className="flex items-center gap-space-xs px-space-md py-space-xs rounded-lg bg-tertiary/10 text-tertiary font-code-sm text-code-sm font-semibold">
              <span className="material-symbols-outlined text-[18px]">verified</span> Blockchain Anchored
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-space-md pt-space-xs z-10">
          <div className="flex items-center bg-surface-container-low rounded-lg p-space-2xs">
            {(['all','SUCCESS','WARNING','DENIED'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-space-md py-space-xs rounded-lg font-code-sm text-code-sm transition-all ${
                  filter === f ? 'bg-surface-container-highest text-on-surface font-semibold shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                }`}>
                {f === 'all' ? 'All Events' : f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Log Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-surface-container-low font-code-sm text-code-sm text-on-surface-variant border-b border-outline-variant/40">
              <tr>
                <th className="px-space-md py-space-sm font-semibold whitespace-nowrap">Timestamp (UTC)</th>
                <th className="px-space-md py-space-sm font-semibold whitespace-nowrap">Event ID</th>
                <th className="px-space-md py-space-sm font-semibold whitespace-nowrap">User / Entity</th>
                <th className="px-space-md py-space-sm font-semibold whitespace-nowrap">Role</th>
                <th className="px-space-md py-space-sm font-semibold whitespace-nowrap">Action</th>
                <th className="px-space-md py-space-sm font-semibold whitespace-nowrap">Status</th>
                <th className="px-space-md py-space-sm font-semibold min-w-[200px]">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 font-code-sm text-code-sm">
              {filteredLogs.map((log, i) => (
                <tr key={i} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="px-space-md py-space-sm whitespace-nowrap text-on-surface-variant">{log.timestamp}</td>
                  <td className="px-space-md py-space-sm whitespace-nowrap font-semibold text-on-surface">{log.id}</td>
                  <td className="px-space-md py-space-sm whitespace-nowrap">
                    <span className="flex items-center gap-space-xs">
                      <span className="material-symbols-outlined text-[16px] text-secondary">
                        {log.user.startsWith('SYSTEM') ? 'smart_toy' : 'person'}
                      </span>
                      {log.user}
                    </span>
                  </td>
                  <td className="px-space-md py-space-sm whitespace-nowrap text-secondary">{log.role}</td>
                  <td className="px-space-md py-space-sm text-on-surface font-medium">{log.action}</td>
                  <td className="px-space-md py-space-sm whitespace-nowrap">
                    <span className={`px-space-xs py-space-2xs rounded text-[10px] font-bold uppercase ${
                      log.status === 'SUCCESS' ? 'bg-tertiary/10 text-tertiary' :
                      log.status === 'WARNING' ? 'bg-[#ffa726]/10 text-[#f57c00]' :
                      'bg-error/10 text-error'
                    }`}>
                      {log.status}
                    </span>
                  </td>
                  <td className="px-space-md py-space-sm text-on-surface-variant max-w-xs truncate" title={log.details}>
                    {log.details}
                  </td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-space-md py-space-xl text-center text-secondary font-body-md">
                    No events match the selected filter.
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
