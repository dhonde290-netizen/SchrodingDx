'use me';
'use client';

import React, { useState } from 'react';
import { GuideCandidate } from './SequenceMap';
import { Filter, ArrowUpDown, ExternalLink, Dna, Info, AlertTriangle } from 'lucide-react';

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
    let color = '#f87171';
    let bg = 'rgba(248, 113, 113, 0.15)';
    if (score >= thresholdHigh) {
      color = '#34d399';
      bg = 'rgba(52, 211, 153, 0.15)';
    } else if (score >= thresholdMed) {
      color = '#facc15';
      bg = 'rgba(250, 204, 21, 0.15)';
    }

    return (
      <span style={{
        padding: '3px 8px',
        borderRadius: '6px',
        fontWeight: 700,
        fontSize: '12px',
        color: color,
        background: bg,
        display: 'inline-block',
        minWidth: '36px',
        textAlign: 'center'
      }}>
        {score}
      </span>
    );
  };

  return (
    <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Controls & Filter Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={18} /> Predicted Guide Sequences for Target PAMs
          </h3>
          <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
            Ranked by Specificity (Hsu et al.) & Efficiency (Doench Azimuth / Moreno-Mateos / RS3).
          </p>
        </div>

        {/* Prefix Filter Checkboxes */}
        <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#f1f5f9', background: 'rgba(15,23,42,0.8)', padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(56,189,248,0.2)' }}>
          <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input type="checkbox" checked={onlyG} onChange={(e) => setOnlyG(e.target.checked)} /> Only G-
          </label>
          <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input type="checkbox" checked={onlyGG} onChange={(e) => setOnlyGG(e.target.checked)} /> Only GG-
          </label>
          <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input type="checkbox" checked={onlyA} onChange={(e) => setOnlyA(e.target.checked)} /> Only A-
          </label>
        </div>
      </div>

      {/* Guide Table */}
      <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid var(--panel-border)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: 'var(--table-header-bg)', color: 'var(--text-muted)', borderBottom: '1px solid var(--panel-border)' }}>
              <th style={{ padding: '12px', cursor: 'pointer' }} onClick={() => handleSort('position')}>
                Position / Strand <ArrowUpDown size={12} />
              </th>
              <th style={{ padding: '12px' }}>Guide Sequence + PAM</th>
              <th style={{ padding: '12px', cursor: 'pointer' }} onClick={() => handleSort('mitScore')}>
                MIT Spec <ArrowUpDown size={12} />
              </th>
              <th style={{ padding: '12px', cursor: 'pointer' }} onClick={() => handleSort('cfdScore')}>
                CFD Spec <ArrowUpDown size={12} />
              </th>
              <th style={{ padding: '12px', cursor: 'pointer' }} onClick={() => handleSort('doenchScore')}>
                Doench &apos;16 <ArrowUpDown size={12} />
              </th>
              <th style={{ padding: '12px', cursor: 'pointer' }} onClick={() => handleSort('morenoScore')}>
                Moreno-Mateos <ArrowUpDown size={12} />
              </th>
              <th style={{ padding: '12px', cursor: 'pointer' }} onClick={() => handleSort('oofScore')}>
                Out-of-Frame <ArrowUpDown size={12} />
              </th>
              <th style={{ padding: '12px', cursor: 'pointer' }} onClick={() => handleSort('lindelScore')}>
                Lindel <ArrowUpDown size={12} />
              </th>
              <th style={{ padding: '12px' }}>Off-Targets (0-1-2-3-4)</th>
              <th style={{ padding: '12px' }}>Actions</th>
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
                    background: isSelected ? 'rgba(56, 189, 248, 0.12)' : 'transparent',
                    cursor: 'pointer',
                    transition: 'background 0.15s ease'
                  }}
                >
                  <td style={{ padding: '12px', fontWeight: 600, color: '#f1f5f9' }}>
                    {g.position} / {g.strand}
                  </td>

                  <td style={{ padding: '12px', fontFamily: 'monospace' }}>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: '#f1f5f9' }}>
                      {g.sequence} <span style={{ color: '#a855f7' }}>{g.pam}</span>
                    </div>
                    {g.pol3Warning && (
                      <div style={{ color: '#facc15', fontSize: '11px', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <AlertTriangle size={12} /> Pol III TT-motif warning
                      </div>
                    )}
                    {g.enzymes.length > 0 && (
                      <div style={{ color: '#64748b', fontSize: '11px', marginTop: '2px' }}>
                        Enzymes: {g.enzymes.join(', ')}
                      </div>
                    )}
                  </td>

                  <td style={{ padding: '12px' }}>{getScoreBadge(g.mitScore)}</td>
                  <td style={{ padding: '12px' }}>{getScoreBadge(g.cfdScore)}</td>
                  <td style={{ padding: '12px' }}>{getScoreBadge(g.doenchScore, 60, 40)}</td>
                  <td style={{ padding: '12px' }}>{getScoreBadge(g.morenoScore, 60, 40)}</td>
                  <td style={{ padding: '12px' }}>{getScoreBadge(g.oofScore, 60, 40)}</td>
                  <td style={{ padding: '12px' }}>{getScoreBadge(g.lindelScore, 70, 50)}</td>

                  <td style={{ padding: '12px', fontSize: '12px', color: '#94a3b8' }}>
                    <div>{g.offTargetCount.join(' - ')}</div>
                    <div style={{ color: '#64748b', fontSize: '11px' }}>
                      Seed: {g.offTargetsSeed.join(' - ')}
                    </div>
                  </td>

                  <td style={{ padding: '12px' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenPrimers(g);
                      }}
                      className="btn-primary"
                      style={{ fontSize: '11px', padding: '5px 10px', display: 'flex', alignItems: 'center', gap: '4px' }}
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
