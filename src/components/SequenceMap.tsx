'use me';
'use client';

import React, { useState } from 'react';
import { Target, Zap, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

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
    if (mitScore >= 70) return '#34d399'; // Green (High specificity)
    if (mitScore >= 50) return '#facc15'; // Yellow (Medium specificity)
    return '#f87171'; // Red (Low specificity / High off-target risk)
  };

  return (
    <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Target size={18} /> Interactive PAM & Sequence Track
          </h3>
          <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
            Click on any PAM site or guide highlight to inspect guide properties and off-target profiles.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', fontSize: '12px' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#34d399' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#34d399', display: 'inline-block' }}></span> High Spec (&ge;70)
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#facc15' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#facc15', display: 'inline-block' }}></span> Med Spec (50-69)
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#f87171' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f87171', display: 'inline-block' }}></span> Low Spec (&lt;50)
          </span>
        </div>
      </div>

      {/* Sequence Track Box */}
      <div style={{
        background: 'rgba(11, 15, 25, 0.95)',
        borderRadius: '8px',
        padding: '16px',
        border: '1px solid rgba(56, 189, 248, 0.2)',
        overflowX: 'auto',
        fontFamily: 'monospace',
        fontSize: '13px',
        lineHeight: '1.6'
      }}>
        {/* Ruler Position Markers */}
        <div style={{ color: '#64748b', fontSize: '11px', display: 'flex', marginBottom: '4px', userSelect: 'none' }}>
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
                highlightBg = activeGuide.strand === '+' ? 'rgba(56, 189, 248, 0.25)' : 'rgba(168, 85, 247, 0.25)';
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
                  color: isHighlighted ? '#34d399' : '#f1f5f9',
                  background: isHighlighted ? highlightBg : (hoveredPos === index ? 'rgba(255,255,255,0.1)' : 'transparent'),
                  borderRadius: '2px',
                  fontWeight: isHighlighted ? '700' : '400',
                  cursor: 'pointer'
                }}
              >
                {char}
              </span>
            );
          })}
        </div>

        {/* PAM & Guide Ribbons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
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
                  padding: '6px 12px',
                  borderRadius: '6px',
                  background: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.03)',
                  borderLeft: `4px solid ${scoreColor}`,
                  border: isSelected ? '1px solid rgba(56, 189, 248, 0.4)' : '1px solid transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <span style={{ fontSize: '11px', color: '#94a3b8', width: '50px' }}>
                  Pos {g.position} ({g.strand})
                </span>

                <span style={{ color: scoreColor, fontWeight: 700, fontFamily: 'monospace' }}>
                  {g.sequence} <span style={{ color: '#a855f7', textDecoration: 'underline' }}>{g.pam}</span>
                </span>

                {g.pol3Warning && (
                  <span title="Contains TT-motif / Pol III termination warning" style={{ display: 'flex', alignItems: 'center', color: '#facc15', fontSize: '11px' }}>
                    <AlertTriangle size={13} style={{ marginRight: '4px' }} /> Pol III Warning
                  </span>
                )}

                <div style={{ marginLeft: 'auto', display: 'flex', gap: '16px', fontSize: '11px' }}>
                  <span style={{ color: '#94a3b8' }}>MIT Spec: <strong style={{ color: scoreColor }}>{g.mitScore}</strong></span>
                  <span style={{ color: '#94a3b8' }}>CFD Spec: <strong style={{ color: scoreColor }}>{g.cfdScore}</strong></span>
                  <span style={{ color: '#94a3b8' }}>Doench '16: <strong style={{ color: '#38bdf8' }}>{g.doenchScore}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
