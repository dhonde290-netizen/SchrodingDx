'use me';
'use client';

import React, { useState } from 'react';
import { Target, AlertTriangle } from 'lucide-react';

export interface GuideCandidate {
  id: string;
  position: number;
  strand: '+' | 'rev';
  sequence: string;
  pam: string;
  mitScore: number;
  cfdScore: number;
  doenchScore: number;
  morenoScore: number;
  rs3Score: number;
  oofScore: number;
  lindelScore: number;
  offTargetCount: [number, number, number, number, number];
  offTargetsSeed: [number, number, number, number, number];
  enzymes: string[];
  variants: Array<{ pos: number; ref: string; alt: string; rsid: string; freq: number }>;
  pol3Warning?: boolean;
}

interface SequenceMapProps {
  sequence: string;
  guides: GuideCandidate[];
  selectedGuideId: string | null;
  onSelectGuide: (guideId: string) => void;
}

export const SequenceMap: React.FC<SequenceMapProps> = ({
  sequence,
  guides,
  selectedGuideId,
  onSelectGuide,
}) => {
  const [hoveredPos, setHoveredPos] = useState<number | null>(null);

  const getScoreColor = (mitScore: number) => {
    if (mitScore >= 70) return '#39FF14'; // Bio-Green (High specificity)
    if (mitScore >= 50) return '#FFC107'; // Vivid Amber (Medium specificity)
    return '#FF3366'; // Stark Crimson (Low specificity / High off-target risk)
  };

  return (
    <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Target size={18} /> Interactive PAM & Sequence Track
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Click on any PAM site or guide highlight to inspect guide properties and off-target profiles.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '14px', fontSize: '12px', fontWeight: 600 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#39FF14' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#39FF14', display: 'inline-block', boxShadow: '0 0 8px #39FF14' }}></span> Bio-Green (&ge;70)
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#FFC107' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#FFC107', display: 'inline-block', boxShadow: '0 0 8px #FFC107' }}></span> Vivid Amber (50-69)
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#FF3366' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#FF3366', display: 'inline-block', boxShadow: '0 0 8px #FF3366' }}></span> Stark Crimson (&lt;50)
          </span>
        </div>
      </div>

      {/* Sequence Track Box */}
      <div style={{
        background: 'var(--input-bg)',
        borderRadius: '10px',
        padding: '16px',
        border: '1px solid var(--panel-border)',
        overflowX: 'auto',
        fontFamily: 'monospace',
        fontSize: '13px',
        lineHeight: '1.6'
      }}>
        {/* Ruler Position Markers */}
        <div style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'flex', marginBottom: '4px', userSelect: 'none' }}>
          {Array.from({ length: Math.ceil(sequence.length / 10) }).map((_, i) => (
            <span key={i} style={{ width: '100px', display: 'inline-block' }}>
              {i * 10}bp
            </span>
          ))}
        </div>

        {/* Target DNA Sequence Letters */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1px', marginBottom: '12px' }}>
          {sequence.split('').map((char, index) => {
            const activeGuide = guides.find(g => selectedGuideId === g.id);
            let isHighlighted = false;
            let highlightBg = 'transparent';

            if (activeGuide) {
              const start = activeGuide.position;
              const end = start + activeGuide.sequence.length;
              if (index >= start && index < end) {
                isHighlighted = true;
                highlightBg = activeGuide.strand === '+' ? 'rgba(0, 229, 255, 0.25)' : 'rgba(176, 102, 255, 0.25)';
              }
            }

            return (
              <span
                key={index}
                onMouseEnter={() => setHoveredPos(index)}
                onMouseLeave={() => setHoveredPos(null)}
                style={{
                  width: '12px',
                  textAlign: 'center',
                  color: isHighlighted ? '#39FF14' : 'var(--text-main)',
                  background: isHighlighted ? highlightBg : (hoveredPos === index ? 'rgba(255,255,255,0.1)' : 'transparent'),
                  borderRadius: '2px',
                  fontWeight: isHighlighted ? '700' : '400',
                  cursor: 'pointer',
                  textShadow: isHighlighted ? '0 0 6px rgba(57,255,20,0.6)' : 'none'
                }}
              >
                {char}
              </span>
            );
          })}
        </div>

        {/* PAM & Guide Ribbons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          {guides.map((g) => {
            const isSelected = g.id === selectedGuideId;
            const scoreColor = getScoreColor(g.mitScore);
            return (
              <div
                key={g.id}
                onClick={() => onSelectGuide(g.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  background: isSelected ? 'rgba(0, 229, 255, 0.12)' : 'rgba(255,255,255,0.02)',
                  borderLeft: `4px solid ${scoreColor}`,
                  border: isSelected ? '1px solid rgba(0, 229, 255, 0.5)' : '1px solid transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', width: '55px' }}>
                  Pos {g.position} ({g.strand})
                </span>

                <span style={{ color: scoreColor, fontWeight: 700, fontFamily: 'monospace' }}>
                  {g.sequence} <span style={{ color: '#00E5FF', textDecoration: 'underline' }}>{g.pam}</span>
                </span>

                {g.pol3Warning && (
                  <span title="Contains TT-motif / Pol III termination warning" style={{ display: 'flex', alignItems: 'center', color: '#FFC107', fontSize: '11px', fontWeight: 600 }}>
                    <AlertTriangle size={13} style={{ marginRight: '4px' }} /> Pol III Warning
                  </span>
                )}

                <div style={{ marginLeft: 'auto', display: 'flex', gap: '16px', fontSize: '11px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>MIT Spec: <strong style={{ color: scoreColor }}>{g.mitScore}</strong></span>
                  <span style={{ color: 'var(--text-muted)' }}>CFD Spec: <strong style={{ color: scoreColor }}>{g.cfdScore}</strong></span>
                  <span style={{ color: 'var(--text-muted)' }}>Doench &apos;16: <strong style={{ color: '#00E5FF' }}>{g.doenchScore}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
