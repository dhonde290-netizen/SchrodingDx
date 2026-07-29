'use me';
'use client';

import React, { useState } from 'react';
import { Target, AlertTriangle, ArrowRight, ArrowLeft, Scissors, Copy, Check } from 'lucide-react';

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
  const [strandFilter, setStrandFilter] = useState<'all' | '+' | 'rev'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const getScoreColor = (mitScore: number) => {
    if (mitScore >= 70) return '#34D399'; // Bio-Green
    if (mitScore >= 50) return '#FBBF24'; // Vivid Amber
    return '#FB7185'; // Stark Crimson
  };

  const handleCopyGuide = (g: GuideCandidate, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`${g.sequence}${g.pam}`);
    setCopiedId(g.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredGuides = guides.filter(g => {
    if (strandFilter === 'all') return true;
    return g.strand === strandFilter;
  });

  const activeGuide = guides.find(g => g.id === selectedGuideId) || guides[0];
  const cutPosition = activeGuide ? (activeGuide.strand === '+' ? activeGuide.position + 17 : activeGuide.position + 3) : null;

  return (
    <div className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Enhanced Card Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ background: 'rgba(56, 189, 248, 0.15)', border: '1px solid rgba(56, 189, 248, 0.3)', padding: '10px', borderRadius: '12px', display: 'flex', boxShadow: '0 0 15px rgba(56, 189, 248, 0.2)' }}>
            <Target size={22} className="text-sky-400" />
          </div>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-main)' }}>
              Interactive PAM & Sequence Track Visualizer
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Click any PAM site to highlight 20bp guide sequence & expected -3bp cleavage cut site.
            </p>
          </div>
        </div>

        {/* Legend & Strand Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          {/* Strand Filter Controls */}
          <div style={{ display: 'flex', background: 'rgba(15, 23, 42, 0.8)', padding: '4px', borderRadius: '10px', border: '1px solid var(--panel-border)', backdropFilter: 'blur(12px)' }}>
            <button
              onClick={() => setStrandFilter('all')}
              style={{
                padding: '5px 12px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                background: strandFilter === 'all' ? 'var(--accent-cyan)' : 'transparent',
                color: strandFilter === 'all' ? '#0F172A' : 'var(--text-muted)'
              }}
            >
              All Strands
            </button>
            <button
              onClick={() => setStrandFilter('+')}
              style={{
                padding: '5px 12px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                background: strandFilter === '+' ? '#38BDF8' : 'transparent',
                color: strandFilter === '+' ? '#0F172A' : 'var(--text-muted)'
              }}
            >
              Forward (+)
            </button>
            <button
              onClick={() => setStrandFilter('rev')}
              style={{
                padding: '5px 12px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                background: strandFilter === 'rev' ? '#C084FC' : 'transparent',
                color: strandFilter === 'rev' ? '#0F172A' : 'var(--text-muted)'
              }}
            >
              Reverse (-)
            </button>
          </div>

          {/* Specificity Score Legend Badges */}
          <div style={{ display: 'flex', gap: '14px', fontSize: '12px', fontWeight: 700 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#34D399' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#34D399', boxShadow: '0 0 8px #34D399' }}></span> Bio-Green (&ge;70)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#FBBF24' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#FBBF24', boxShadow: '0 0 8px #FBBF24' }}></span> Amber (50-69)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#FB7185' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#FB7185', boxShadow: '0 0 8px #FB7185' }}></span> Crimson (&lt;50)
            </span>
          </div>
        </div>
      </div>

      {/* Sequence Track Viewer Container */}
      <div style={{
        background: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(16px)',
        borderRadius: '14px',
        padding: '22px',
        border: '1px solid var(--panel-border)',
        overflowX: 'auto',
        fontFamily: 'Source Code Pro, monospace',
        fontSize: '13px',
        lineHeight: '1.8',
        boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.4), 0 8px 32px rgba(0,0,0,0.2)'
      }}>
        {/* Ruler Position Markers */}
        <div style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'flex', marginBottom: '8px', userSelect: 'none' }}>
          {Array.from({ length: Math.ceil(sequence.length / 10) }).map((_, i) => (
            <span key={i} style={{ width: '100px', display: 'inline-block', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '4px' }}>
              {i * 10}bp
            </span>
          ))}
        </div>

        {/* Target DNA Sequence Letters with Cut Site Indicator */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px', marginBottom: '16px', position: 'relative' }}>
          {sequence.split('').map((char, index) => {
            let isHighlighted = false;
            let isCutSite = index === cutPosition;
            let highlightBg = 'transparent';

            if (activeGuide) {
              const start = activeGuide.position;
              const end = start + activeGuide.sequence.length;
              if (index >= start && index < end) {
                isHighlighted = true;
                highlightBg = activeGuide.strand === '+' ? 'rgba(56, 189, 248, 0.28)' : 'rgba(192, 132, 252, 0.28)';
              }
            }

            return (
              <span
                key={index}
                onMouseEnter={() => setHoveredPos(index)}
                onMouseLeave={() => setHoveredPos(null)}
                title={`Pos ${index}: ${char} ${isCutSite ? '(Cas9 Cleavage Site -3bp)' : ''}`}
                style={{
                  width: '13px',
                  textAlign: 'center',
                  color: isCutSite ? '#FB7185' : (isHighlighted ? '#34D399' : 'var(--text-main)'),
                  background: isCutSite ? 'rgba(251, 113, 133, 0.35)' : (isHighlighted ? highlightBg : (hoveredPos === index ? 'rgba(255,255,255,0.12)' : 'transparent')),
                  borderRadius: '3px',
                  fontWeight: isHighlighted || isCutSite ? '800' : '400',
                  border: isCutSite ? '1px solid #FB7185' : '1px solid transparent',
                  cursor: 'pointer',
                  transition: 'all 0.1s ease',
                  textShadow: isHighlighted ? '0 0 8px rgba(52,211,153,0.7)' : (isCutSite ? '0 0 8px #FB7185' : 'none')
                }}
              >
                {char}
              </span>
            );
          })}
        </div>

        {/* Cleavage Cut Site Callout */}
        {activeGuide && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#38BDF8', background: 'rgba(56, 189, 248, 0.12)', padding: '8px 14px', borderRadius: '10px', marginBottom: '18px', width: 'fit-content', border: '1px solid rgba(56, 189, 248, 0.3)', backdropFilter: 'blur(10px)' }}>
            <Scissors size={15} color="#FB7185" />
            <span>Active Cut Site: <strong>Pos {cutPosition}bp</strong> (-3bp from PAM {activeGuide.pam})</span>
            <span style={{ color: 'var(--text-muted)' }}>| Strand: {activeGuide.strand === '+' ? 'Forward (+)' : 'Reverse (-)'}</span>
          </div>
        )}

        {/* Enhanced PAM & Guide Glass Cards / Ribbons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          {filteredGuides.map((g) => {
            const isSelected = g.id === selectedGuideId;
            const scoreColor = getScoreColor(g.mitScore);
            return (
              <div
                key={g.id}
                onClick={() => onSelectGuide(g.id)}
                className="glass-card-inner"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '14px 18px',
                  borderRadius: '12px',
                  background: isSelected ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255,255,255,0.02)',
                  borderLeft: `5px solid ${scoreColor}`,
                  border: isSelected ? '1px solid rgba(56, 189, 248, 0.5)' : '1px solid rgba(255,255,255,0.06)',
                  cursor: 'pointer',
                  transition: 'all 0.25s ease',
                  boxShadow: isSelected ? '0 0 25px rgba(56, 189, 248, 0.2)' : 'none'
                }}
              >
                {/* Position & Strand Badge */}
                <div style={{ display: 'flex', flexDirection: 'column', width: '85px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-main)' }}>
                    Pos {g.position}
                  </span>
                  <span style={{ fontSize: '11px', color: g.strand === '+' ? '#38BDF8' : '#C084FC', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                    {g.strand === '+' ? <ArrowRight size={12} /> : <ArrowLeft size={12} />} {g.strand === '+' ? 'Forward' : 'Reverse'}
                  </span>
                </div>

                {/* Sequence & PAM Display */}
                <div style={{ flex: 1, fontFamily: 'monospace' }}>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: scoreColor, letterSpacing: '0.5px' }}>
                    {g.sequence} <span style={{ color: '#38BDF8', background: 'rgba(56, 189, 248, 0.15)', padding: '2px 8px', borderRadius: '6px', textDecoration: 'underline' }}>{g.pam}</span>
                  </div>

                  <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginTop: '6px' }}>
                    {g.pol3Warning && (
                      <span title="Pol III TT-motif warning" style={{ display: 'flex', alignItems: 'center', color: '#FBBF24', fontSize: '11px', fontWeight: 700 }}>
                        <AlertTriangle size={13} style={{ marginRight: '4px' }} /> Pol III Warning
                      </span>
                    )}

                    {g.enzymes.length > 0 && (
                      <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
                        ✂ Enzymes: <strong style={{ color: 'var(--accent-cyan)' }}>{g.enzymes.join(', ')}</strong>
                      </span>
                    )}
                  </div>
                </div>

                {/* Score Meters */}
                <div style={{ display: 'flex', gap: '18px', alignItems: 'center' }}>
                  {/* MIT Score Meter */}
                  <div style={{ textAlign: 'center', width: '70px' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>MIT Spec</div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: scoreColor }}>{g.mitScore}</div>
                    <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', marginTop: '3px' }}>
                      <div style={{ width: `${g.mitScore}%`, height: '100%', background: scoreColor }} />
                    </div>
                  </div>

                  {/* CFD Score Meter */}
                  <div style={{ textAlign: 'center', width: '70px' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>CFD Spec</div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: scoreColor }}>{g.cfdScore}</div>
                    <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', marginTop: '3px' }}>
                      <div style={{ width: `${g.cfdScore}%`, height: '100%', background: scoreColor }} />
                    </div>
                  </div>

                  {/* Doench '16 Meter */}
                  <div style={{ textAlign: 'center', width: '70px' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>Doench &apos;16</div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#38BDF8' }}>{g.doenchScore}</div>
                    <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', marginTop: '3px' }}>
                      <div style={{ width: `${g.doenchScore}%`, height: '100%', background: '#38BDF8' }} />
                    </div>
                  </div>
                </div>

                {/* Quick Copy Button */}
                <button
                  onClick={(e) => handleCopyGuide(g, e)}
                  title="Copy Guide Sequence + PAM"
                  style={{
                    background: copiedId === g.id ? 'rgba(52, 211, 153, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--panel-border)',
                    color: copiedId === g.id ? '#34D399' : 'var(--text-main)',
                    padding: '8px 14px',
                    borderRadius: '10px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    backdropFilter: 'blur(10px)'
                  }}
                >
                  {copiedId === g.id ? <Check size={14} /> : <Copy size={14} />}
                  {copiedId === g.id ? 'Copied' : 'Copy'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
