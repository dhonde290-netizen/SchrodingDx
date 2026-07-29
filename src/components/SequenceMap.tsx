'use me';
'use client';

import React, { useState } from 'react';
import { Target, AlertTriangle, ArrowRight, ArrowLeft, Scissors, Copy, Check, Eye, ZoomIn, Info } from 'lucide-react';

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
    if (mitScore >= 70) return '#39FF14'; // Bio-Green
    if (mitScore >= 50) return '#FFC107'; // Vivid Amber
    return '#FF3366'; // Stark Crimson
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
    <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Enhanced Card Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid var(--panel-border)', paddingBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ background: 'rgba(0, 229, 255, 0.15)', padding: '8px', borderRadius: '8px', display: 'flex' }}>
            <Target size={22} color="#00E5FF" />
          </div>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--accent-cyan)' }}>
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
          <div style={{ display: 'flex', background: 'var(--input-bg)', padding: '3px', borderRadius: '8px', border: '1px solid var(--panel-border)' }}>
            <button
              onClick={() => setStrandFilter('all')}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                background: strandFilter === 'all' ? 'var(--accent-cyan)' : 'transparent',
                color: strandFilter === 'all' ? 'var(--bg-color)' : 'var(--text-muted)'
              }}
            >
              All Strands
            </button>
            <button
              onClick={() => setStrandFilter('+')}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                background: strandFilter === '+' ? '#00E5FF' : 'transparent',
                color: strandFilter === '+' ? 'var(--bg-color)' : 'var(--text-muted)'
              }}
            >
              Forward (+)
            </button>
            <button
              onClick={() => setStrandFilter('rev')}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                background: strandFilter === 'rev' ? '#b066ff' : 'transparent',
                color: strandFilter === 'rev' ? '#ffffff' : 'var(--text-muted)'
              }}
            >
              Reverse (-)
            </button>
          </div>

          {/* Specificity Score Legend Badges */}
          <div style={{ display: 'flex', gap: '12px', fontSize: '12px', fontWeight: 600 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#39FF14' }}>
              <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#39FF14', boxShadow: '0 0 8px #39FF14' }}></span> Bio-Green (&ge;70)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#FFC107' }}>
              <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#FFC107', boxShadow: '0 0 8px #FFC107' }}></span> Amber (50-69)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#FF3366' }}>
              <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#FF3366', boxShadow: '0 0 8px #FF3366' }}></span> Crimson (&lt;50)
            </span>
          </div>
        </div>
      </div>

      {/* Sequence Track Viewer Container */}
      <div style={{
        background: 'var(--input-bg)',
        borderRadius: '12px',
        padding: '20px',
        border: '1px solid var(--panel-border)',
        overflowX: 'auto',
        fontFamily: 'Source Code Pro, monospace',
        fontSize: '13px',
        lineHeight: '1.8',
        boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.4)'
      }}>
        {/* Ruler Position Markers */}
        <div style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'flex', marginBottom: '6px', userSelect: 'none' }}>
          {Array.from({ length: Math.ceil(sequence.length / 10) }).map((_, i) => (
            <span key={i} style={{ width: '100px', display: 'inline-block', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '4px' }}>
              {i * 10}bp
            </span>
          ))}
        </div>

        {/* Target DNA Sequence Letters with Cut Site Indicator */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px', marginBottom: '14px', position: 'relative' }}>
          {sequence.split('').map((char, index) => {
            let isHighlighted = false;
            let isCutSite = index === cutPosition;
            let highlightBg = 'transparent';

            if (activeGuide) {
              const start = activeGuide.position;
              const end = start + activeGuide.sequence.length;
              if (index >= start && index < end) {
                isHighlighted = true;
                highlightBg = activeGuide.strand === '+' ? 'rgba(0, 229, 255, 0.28)' : 'rgba(176, 102, 255, 0.28)';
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
                  color: isCutSite ? '#FF3366' : (isHighlighted ? '#39FF14' : 'var(--text-main)'),
                  background: isCutSite ? 'rgba(255, 51, 102, 0.3)' : (isHighlighted ? highlightBg : (hoveredPos === index ? 'rgba(255,255,255,0.12)' : 'transparent')),
                  borderRadius: '3px',
                  fontWeight: isHighlighted || isCutSite ? '800' : '400',
                  border: isCutSite ? '1px solid #FF3366' : '1px solid transparent',
                  cursor: 'pointer',
                  transition: 'all 0.1s ease',
                  textShadow: isHighlighted ? '0 0 8px rgba(57,255,20,0.7)' : (isCutSite ? '0 0 8px #FF3366' : 'none')
                }}
              >
                {char}
              </span>
            );
          })}
        </div>

        {/* Cleavage Cut Site Callout */}
        {activeGuide && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#00E5FF', background: 'rgba(0, 229, 255, 0.08)', padding: '6px 12px', borderRadius: '6px', marginBottom: '16px', width: 'fit-content', border: '1px solid rgba(0, 229, 255, 0.2)' }}>
            <Scissors size={14} color="#FF3366" />
            <span>Active Cut Site: <strong>Pos {cutPosition}bp</strong> (-3bp from PAM {activeGuide.pam})</span>
            <span style={{ color: 'var(--text-muted)' }}>| Strand: {activeGuide.strand === '+' ? 'Forward (+)' : 'Reverse (-)'}</span>
          </div>
        )}

        {/* Enhanced PAM & Guide Cards / Ribbons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          {filteredGuides.map((g) => {
            const isSelected = g.id === selectedGuideId;
            const scoreColor = getScoreColor(g.mitScore);
            return (
              <div
                key={g.id}
                onClick={() => onSelectGuide(g.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  background: isSelected ? 'rgba(0, 229, 255, 0.12)' : 'rgba(255,255,255,0.02)',
                  borderLeft: `5px solid ${scoreColor}`,
                  border: isSelected ? '1px solid rgba(0, 229, 255, 0.5)' : '1px solid rgba(255,255,255,0.05)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: isSelected ? '0 0 15px rgba(0, 229, 255, 0.2)' : 'none'
                }}
              >
                {/* Position & Strand Badge */}
                <div style={{ display: 'flex', flexDirection: 'column', width: '80px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-main)' }}>
                    Pos {g.position}
                  </span>
                  <span style={{ fontSize: '11px', color: g.strand === '+' ? '#00E5FF' : '#b066ff', display: 'flex', alignItems: 'center', gap: '3px' }}>
                    {g.strand === '+' ? <ArrowRight size={12} /> : <ArrowLeft size={12} />} {g.strand === '+' ? 'Forward' : 'Reverse'}
                  </span>
                </div>

                {/* Sequence & PAM Display */}
                <div style={{ flex: 1, fontFamily: 'monospace' }}>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: scoreColor, letterSpacing: '0.5px' }}>
                    {g.sequence} <span style={{ color: '#00E5FF', background: 'rgba(0, 229, 255, 0.15)', padding: '2px 6px', borderRadius: '4px', textDecoration: 'underline' }}>{g.pam}</span>
                  </div>

                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '4px' }}>
                    {g.pol3Warning && (
                      <span title="Pol III TT-motif warning" style={{ display: 'flex', alignItems: 'center', color: '#FFC107', fontSize: '11px', fontWeight: 600 }}>
                        <AlertTriangle size={12} style={{ marginRight: '4px' }} /> Pol III Warning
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
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  {/* MIT Score Meter */}
                  <div style={{ textAlign: 'center', width: '65px' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>MIT Spec</div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: scoreColor }}>{g.mitScore}</div>
                    <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', marginTop: '2px' }}>
                      <div style={{ width: `${g.mitScore}%`, height: '100%', background: scoreColor }} />
                    </div>
                  </div>

                  {/* CFD Score Meter */}
                  <div style={{ textAlign: 'center', width: '65px' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>CFD Spec</div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: scoreColor }}>{g.cfdScore}</div>
                    <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', marginTop: '2px' }}>
                      <div style={{ width: `${g.cfdScore}%`, height: '100%', background: scoreColor }} />
                    </div>
                  </div>

                  {/* Doench '16 Meter */}
                  <div style={{ textAlign: 'center', width: '65px' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Doench &apos;16</div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#00E5FF' }}>{g.doenchScore}</div>
                    <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', marginTop: '2px' }}>
                      <div style={{ width: `${g.doenchScore}%`, height: '100%', background: '#00E5FF' }} />
                    </div>
                  </div>
                </div>

                {/* Quick Copy Button */}
                <button
                  onClick={(e) => handleCopyGuide(g, e)}
                  title="Copy Guide Sequence + PAM"
                  style={{
                    background: copiedId === g.id ? 'rgba(57, 255, 20, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--panel-border)',
                    color: copiedId === g.id ? '#39FF14' : 'var(--text-main)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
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
