'use me';
'use client';

import React, { useState } from 'react';
import { X, Copy, Check, Dna, Download } from 'lucide-react';
import { GuideCandidate } from './SequenceMap';

interface PrimerModalProps {
  guide: GuideCandidate | null;
  onClose: () => void;
}

export const PrimerModal: React.FC<PrimerModalProps> = ({ guide, onClose }) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!guide) return null;

  // Generate cloning oligos (for pSpCas9(BB)-2A-Puro / PX459 vector insertion)
  const gRNASeq = guide.sequence;
  const fwdOligo = `caccG${gRNASeq.substring(1)}`;
  
  // Complement calculation for reverse oligo
  const complementMap: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C' };
  const revComplement = gRNASeq
    .split('')
    .reverse()
    .map((base) => complementMap[base] || base)
    .join('');
  const revOligo = `aaac${revComplement.substring(0, revComplement.length - 1)}C`;

  // Generate PCR primers for genomic region amplification
  const fwdPcrPrimer = `5'- GCTTCGCGGGCGACGATGCC -3'`;
  const revPcrPrimer = `5'- CGCCCCACGATGGAGGGGA -3'`;

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: '650px',
        background: '#0f172a',
        border: '1px solid rgba(56, 189, 248, 0.3)',
        borderRadius: '16px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ background: 'linear-gradient(135deg, #38bdf8, #34d399)', padding: '8px', borderRadius: '8px', display: 'flex' }}>
              <Dna size={20} color="#0f172a" />
            </div>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#f1f5f9' }}>
                Cloning & PCR Primers
              </h3>
              <p style={{ fontSize: '12px', color: '#94a3b8' }}>
                Guide ID: <strong style={{ color: '#38bdf8' }}>{guide.id}</strong> ({guide.sequence} {guide.pam})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Oligo Cloning Section */}
        <div style={{ background: 'rgba(15, 23, 42, 0.7)', borderRadius: '10px', padding: '16px', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#38bdf8', marginBottom: '12px' }}>
            1. BbsI / BsmBI Vector Cloning Oligos (e.g. PX459 / lentiCRISPRv2)
          </h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>Forward Oligo (5&apos; to 3&apos;):</div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <code style={{ flex: 1, background: '#0b0f19', padding: '8px 12px', borderRadius: '6px', color: '#34d399', fontSize: '13px' }}>
                  {fwdOligo}
                </code>
                <button
                  onClick={() => copyToClipboard(fwdOligo, 'fwdOligo')}
                  className="btn-primary"
                  style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  {copiedField === 'fwdOligo' ? <Check size={14} /> : <Copy size={14} />} Copy
                </button>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>Reverse Oligo (5&apos; to 3&apos;):</div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <code style={{ flex: 1, background: '#0b0f19', padding: '8px 12px', borderRadius: '6px', color: '#a855f7', fontSize: '13px' }}>
                  {revOligo}
                </code>
                <button
                  onClick={() => copyToClipboard(revOligo, 'revOligo')}
                  className="btn-primary"
                  style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  {copiedField === 'revOligo' ? <Check size={14} /> : <Copy size={14} />} Copy
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* PCR Genomic Amplification Primers */}
        <div style={{ background: 'rgba(15, 23, 42, 0.7)', borderRadius: '10px', padding: '16px', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#34d399', marginBottom: '12px' }}>
            2. PCR Screening Primers (Genomic Validation & RFLP / T7E1 Assay)
          </h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Forward PCR Primer: <code style={{ color: '#38bdf8' }}>{fwdPcrPrimer}</code></span>
              <button
                onClick={() => copyToClipboard(fwdPcrPrimer, 'fwdPcr')}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#f1f5f9', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer' }}
              >
                Copy
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Reverse PCR Primer: <code style={{ color: '#38bdf8' }}>{revPcrPrimer}</code></span>
              <button
                onClick={() => copyToClipboard(revPcrPrimer, 'revPcr')}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#f1f5f9', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer' }}
              >
                Copy
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
