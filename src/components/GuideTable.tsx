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
    let color = '#FF3366'; // Stark Crimson
    let bg = 'rgba(255, 51, 102, 0.15)';
    if (score >= thresholdHigh) {
      color = '#39FF14'; // Bio-Green
      bg = 'rgba(57, 255, 20, 0.15)';
    } else if (score >= thresholdMed) {
      color = '#FFC107'; // Vivid Amber
      bg = 'rgba(255, 193, 7, 0.15)';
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
        textAlign: 'center',
        boxShadow: `0 0 6px ${bg}`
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
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={18} /> Predicted Guide Sequences for Target PAMs
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Ranked by Specificity (Hsu et al.) & Efficiency (Doench Azimuth / Moreno-Mateos / RS3).
          </p>
        </div>

        {/* Prefix Filter Checkboxes */}
        <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: 'var(--text-main)', background: 'var(--input-bg)', padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--panel-border)' }}>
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
                    background: isSelected ? 'rgba(0, 229, 255, 0.12)' : 'transparent',
                    cursor: 'pointer',
                    transition: 'background 0.15s ease'
                  }}
                >
                  <td style={{ padding: '12px', fontWeight: 600, color: 'var(--text-main)' }}>
                    {g.position} / {g.strand}
                  </td>

                  <td style={{ padding: '12px', fontFamily: 'monospace' }}>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-main)' }}>
                      {g.sequence} <span style={{ color: '#00E5FF' }}>{g.pam}</span>
                    </div>
                    {g.pol3Warning && (
                      <div style={{ color: '#FFC107', fontSize: '11px', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                        <AlertTriangle size={12} color="#FFC107" /> Pol III TT-motif warning
                      </div>
                    )}
                    {g.enzymes.length > 0 && (
                      <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '2px' }}>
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

                  <td style={{ padding: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>
                    <div>{g.offTargetCount.join(' - ')}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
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
