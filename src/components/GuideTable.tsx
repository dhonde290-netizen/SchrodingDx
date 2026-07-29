'use me';
'use client';

import React, { useState } from 'react';
import { GuideCandidate } from './SequenceMap';
import { Filter, ArrowUpDown, Dna, AlertTriangle } from 'lucide-react';

interface GuideTableProps {
  guides: GuideCandidate[];
  selectedGuideId: string | null;
  onSelectGuide: (guideId: string) => void;
  onOpenPrimers: (guide: GuideCandidate) => void;
}

type SortField = 'mitScore' | 'cfdScore' | 'doenchScore' | 'morenoScore' | 'rs3Score' | 'oofScore' | 'lindelScore' | 'position';

export const GuideTable: React.FC<GuideTableProps> = ({
  guides,
  selectedGuideId,
  onSelectGuide,
  onOpenPrimers,
}) => {
  const [sortField, setSortField] = useState<SortField>('mitScore');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  // Prefix filters
  const [onlyG, setOnlyG] = useState(false);
  const [onlyGG, setOnlyGG] = useState(false);
  const [onlyA, setOnlyA] = useState(false);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  // Filter logic
  const filteredGuides = guides.filter((g) => {
    if (onlyG && !g.sequence.startsWith('G')) return false;
    if (onlyGG && !g.sequence.startsWith('GG')) return false;
    if (onlyA && !g.sequence.startsWith('A')) return false;
    return true;
  });

  // Sort logic
  const sortedGuides = [...filteredGuides].sort((a, b) => {
    const valA = a[sortField];
    const valB = b[sortField];
    return sortAsc ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
  });

  const getScoreBadge = (score: number, thresholdHigh = 70, thresholdMed = 50) => {
    let color = '#FB7185'; // Stark Crimson
    let bg = 'rgba(251, 113, 133, 0.18)';
    if (score >= thresholdHigh) {
      color = '#34D399'; // Bio-Green
      bg = 'rgba(52, 211, 153, 0.18)';
    } else if (score >= thresholdMed) {
      color = '#FBBF24'; // Vivid Amber
      bg = 'rgba(251, 191, 36, 0.18)';
    }

    return (
      <span style={{
        padding: '4px 10px',
        borderRadius: '8px',
        fontWeight: 800,
        fontSize: '12px',
        color: color,
        background: bg,
        display: 'inline-block',
        minWidth: '40px',
        textAlign: 'center',
        boxShadow: `0 0 10px ${bg}`,
        border: `1px solid ${color}40`,
        backdropFilter: 'blur(8px)'
      }}>
        {score}
      </span>
    );
  };

  return (
    <div className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Controls & Filter Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '20px' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Filter size={20} className="text-sky-400" /> Predicted Guide Candidates for Loci
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Ranked by Specificity (Hsu et al.) & Efficiency (Doench Azimuth / Moreno-Mateos / RS3).
          </p>
        </div>

        {/* Prefix Filter Checkboxes */}
        <div style={{ display: 'flex', gap: '18px', fontSize: '12px', color: 'var(--text-main)', background: 'rgba(15, 23, 42, 0.8)', padding: '9px 16px', borderRadius: '10px', border: '1px solid var(--panel-border)', backdropFilter: 'blur(12px)' }}>
          <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
            <input type="checkbox" checked={onlyG} onChange={(e) => setOnlyG(e.target.checked)} /> Only G-
          </label>
          <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
            <input type="checkbox" checked={onlyGG} onChange={(e) => setOnlyGG(e.target.checked)} /> Only GG-
          </label>
          <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
            <input type="checkbox" checked={onlyA} onChange={(e) => setOnlyA(e.target.checked)} /> Only A-
          </label>
        </div>
      </div>

      {/* Glassmorphic Guide Table */}
      <div style={{ overflowX: 'auto', borderRadius: '12px', border: '1px solid var(--panel-border)', background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(16px)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: 'rgba(30, 41, 59, 0.85)', color: 'var(--text-muted)', borderBottom: '1px solid var(--panel-border)', backdropFilter: 'blur(12px)' }}>
              <th style={{ padding: '14px', cursor: 'pointer', fontWeight: 700 }} onClick={() => handleSort('position')}>
                Position / Strand <ArrowUpDown size={13} style={{ display: 'inline', marginLeft: '4px' }} />
              </th>
              <th style={{ padding: '14px', fontWeight: 700 }}>Guide Sequence + PAM</th>
              <th style={{ padding: '14px', cursor: 'pointer', fontWeight: 700 }} onClick={() => handleSort('mitScore')}>
                MIT Spec <ArrowUpDown size={13} style={{ display: 'inline', marginLeft: '4px' }} />
              </th>
              <th style={{ padding: '14px', cursor: 'pointer', fontWeight: 700 }} onClick={() => handleSort('cfdScore')}>
                CFD Spec <ArrowUpDown size={13} style={{ display: 'inline', marginLeft: '4px' }} />
              </th>
              <th style={{ padding: '14px', cursor: 'pointer', fontWeight: 700 }} onClick={() => handleSort('doenchScore')}>
                Doench &apos;16 <ArrowUpDown size={13} style={{ display: 'inline', marginLeft: '4px' }} />
              </th>
              <th style={{ padding: '14px', cursor: 'pointer', fontWeight: 700 }} onClick={() => handleSort('morenoScore')}>
                Moreno-Mateos <ArrowUpDown size={13} style={{ display: 'inline', marginLeft: '4px' }} />
              </th>
              <th style={{ padding: '14px', cursor: 'pointer', fontWeight: 700 }} onClick={() => handleSort('oofScore')}>
                Out-of-Frame <ArrowUpDown size={13} style={{ display: 'inline', marginLeft: '4px' }} />
              </th>
              <th style={{ padding: '14px', cursor: 'pointer', fontWeight: 700 }} onClick={() => handleSort('lindelScore')}>
                Lindel <ArrowUpDown size={13} style={{ display: 'inline', marginLeft: '4px' }} />
              </th>
              <th style={{ padding: '14px', fontWeight: 700 }}>Off-Targets (0-1-2-3-4)</th>
              <th style={{ padding: '14px', fontWeight: 700 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedGuides.map((g) => {
              const isSelected = g.id === selectedGuideId;
              return (
                <tr
                  key={g.id}
                  onClick={() => onSelectGuide(g.id)}
                  style={{
                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                    background: isSelected ? 'rgba(56, 189, 248, 0.14)' : 'transparent',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  className="hover:bg-slate-800/50"
                >
                  <td style={{ padding: '14px', fontWeight: 800, color: 'var(--text-main)' }}>
                    {g.position} / {g.strand}
                  </td>

                  <td style={{ padding: '14px', fontFamily: 'monospace' }}>
                    <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-main)', letterSpacing: '0.5px' }}>
                      {g.sequence} <span style={{ color: '#38BDF8', fontWeight: 900 }}>{g.pam}</span>
                    </div>
                    {g.pol3Warning && (
                      <div style={{ color: '#FBBF24', fontSize: '11px', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700 }}>
                        <AlertTriangle size={13} color="#FBBF24" /> Pol III TT-motif warning
                      </div>
                    )}
                    {g.enzymes.length > 0 && (
                      <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '3px' }}>
                        Enzymes: <strong style={{ color: 'var(--accent-cyan)' }}>{g.enzymes.join(', ')}</strong>
                      </div>
                    )}
                  </td>

                  <td style={{ padding: '14px' }}>{getScoreBadge(g.mitScore)}</td>
                  <td style={{ padding: '14px' }}>{getScoreBadge(g.cfdScore)}</td>
                  <td style={{ padding: '14px' }}>{getScoreBadge(g.doenchScore, 60, 40)}</td>
                  <td style={{ padding: '14px' }}>{getScoreBadge(g.morenoScore, 60, 40)}</td>
                  <td style={{ padding: '14px' }}>{getScoreBadge(g.oofScore, 60, 40)}</td>
                  <td style={{ padding: '14px' }}>{getScoreBadge(g.lindelScore, 70, 50)}</td>

                  <td style={{ padding: '14px', fontSize: '12px', color: 'var(--text-muted)' }}>
                    <div style={{ fontWeight: 700 }}>{g.offTargetCount.join(' - ')}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
                      Seed: {g.offTargetsSeed.join(' - ')}
                    </div>
                  </td>

                  <td style={{ padding: '14px' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenPrimers(g);
                      }}
                      className="btn-primary"
                      style={{ fontSize: '11px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                      <Dna size={14} /> Primers
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
