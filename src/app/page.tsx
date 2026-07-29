'use me';
'use client';

import React, { useState, useEffect } from 'react';
import { SequenceMap, GuideCandidate } from '../components/SequenceMap';
import { GuideTable } from '../components/GuideTable';
import { GeneViewer } from '../components/GeneViewer';
import { PrimerModal } from '../components/PrimerModal';
import { HeroDemo } from '../components/ui/demo';
import { Dna, Download, Layers, Cpu, Sun, Moon } from 'lucide-react';

const SAMPLE_SEQUENCE = "CTTCCTTTGTCCCCAATCTGGGCGCGCGCCGGCGCCCCCTGGCGGCCTAAGGACTCGGCGCGCCGGAAGTGGCCAGGGCGGGGGCGACCTCGGCTCACAGCGCGCCCGGCTATTCTCGCAGCTCACCATGGATGATGATATCGCCGCGCTCGTCGTCGACAACGGCTCCGGCATGTGCAAGGCCGGCTTCGCGGGCGACGATGCCCCCCGGGCCGTCTTCCCCTCCATCGTGGGGCGCC";

const MOCK_GUIDES: GuideCandidate[] = [
  {
    id: "s45-",
    position: 46,
    strand: "rev",
    sequence: "TTCCGGCGCGCCGAGTCCTT",
    pam: "AGG",
    mitScore: 97,
    cfdScore: 98,
    doenchScore: 47,
    morenoScore: 57,
    rs3Score: 52,
    oofScore: 67,
    lindelScore: 75,
    offTargetCount: [0, 0, 0, 0, 14],
    offTargetsSeed: [0, 0, 0, 0, 1],
    enzymes: ["Bse21I", "BshFI", "SsiI", "TauI"],
    variants: [],
    pol3Warning: true
  },
  {
    id: "s162+",
    position: 162,
    strand: "+",
    sequence: "GATGATGATATCGCCGCGCT",
    pam: "CGG",
    mitScore: 84,
    cfdScore: 89,
    doenchScore: 68,
    morenoScore: 72,
    rs3Score: 75,
    oofScore: 54,
    lindelScore: 68,
    offTargetCount: [0, 0, 0, 1, 8],
    offTargetsSeed: [0, 0, 0, 0, 0],
    enzymes: ["SsiI", "Fsp4HI"],
    variants: [{ pos: 170, ref: "C", alt: "T", rsid: "rs2908425", freq: 0.287 }]
  },
  {
    id: "s11-",
    position: 11,
    strand: "rev",
    sequence: "CCCCAATCTGGGCGCGCGCC",
    pam: "GGC",
    mitScore: 91,
    cfdScore: 94,
    doenchScore: 55,
    morenoScore: 61,
    rs3Score: 58,
    oofScore: 71,
    lindelScore: 80,
    offTargetCount: [0, 0, 0, 0, 5],
    offTargetsSeed: [0, 0, 0, 0, 0],
    enzymes: ["BssHII"],
    variants: []
  },
  {
    id: "s179+",
    position: 179,
    strand: "+",
    sequence: "CGTCGACAACGGCTCCGGCA",
    pam: "TGG",
    mitScore: 32,
    cfdScore: 41,
    doenchScore: 38,
    morenoScore: 40,
    rs3Score: 35,
    oofScore: 42,
    lindelScore: 49,
    offTargetCount: [0, 1, 4, 18, 52],
    offTargetsSeed: [0, 1, 2, 6, 15],
    enzymes: ["SalI", "AccI"],
    variants: []
  }
];

export default function Home() {
  const [sequence, setSequence] = useState<string>(SAMPLE_SEQUENCE);
  const [genome, setGenome] = useState<string>("hg19");
  const [pamType, setPamType] = useState<string>("20bp-NGG");
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>("s45-");
  const [selectedPrimerGuide, setSelectedPrimerGuide] = useState<GuideCandidate | null>(null);
  const [activeTab, setActiveTab] = useState<'2d' | '3d'>('2d');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const savedTheme = (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  const selectedGuide = MOCK_GUIDES.find(g => g.id === selectedGuideId) || MOCK_GUIDES[0];

  return (
    <main style={{ padding: '24px 16px', minHeight: '100vh', background: 'var(--bg-color)', color: 'var(--text-main)' }}>
      {/* Centered Main Layout Container */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Header Bar */}
        <header className="glass-panel" style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ background: 'linear-gradient(135deg, #0284c7, #a855f7)', padding: '10px', borderRadius: '12px', display: 'flex' }}>
              <Dna size={26} color="#ffffff" />
            </div>
            <div>
              <h1 style={{ fontSize: '22px', fontWeight: '800', background: 'linear-gradient(to right, #38bdf8, #34d399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                CRISPR Guide RNA Designer & Analyzer
              </h1>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                CRISPOR Engine • Off-Target & Specificity Scoring • WebGPU 3D Biomolecular Viewer
              </p>
            </div>
          </div>

          {/* Action Controls */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid var(--panel-border)',
                borderRadius: '10px',
                padding: '10px 14px',
                color: 'var(--text-main)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600,
                fontSize: '13px',
                transition: 'all 0.2s ease'
              }}
            >
              {theme === 'dark' ? <Sun size={18} color="#facc15" /> : <Moon size={18} color="#38bdf8" />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            <button
              onClick={() => setActiveTab(activeTab === '2d' ? '3d' : '2d')}
              className="btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.08)', border: '1px solid var(--panel-border)', color: 'var(--text-main)' }}
            >
              <Layers size={16} /> Switch to {activeTab === '2d' ? '3D Structure View' : '2D Sequence Map'}
            </button>

            <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Download size={16} /> Export XLS / FASTA
            </button>
          </div>
        </header>

        {/* Hero Showcase Section */}
        <section className="glass-panel overflow-hidden">
          <HeroDemo />
        </section>

        {/* Target Input & Organism Configuration Panel */}
        <section className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: '6px' }}>
                Genome & Assembly:
              </label>
              <select
                value={genome}
                onChange={(e) => setGenome(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--panel-border)',
                  color: 'var(--text-main)',
                  outline: 'none'
                }}
              >
                <option value="hg19">Homo sapiens (hg19 / GRCh37)</option>
                <option value="hg38">Homo sapiens (hg38 / GRCh38)</option>
                <option value="mm10">Mus musculus (mm10 / GRCm38)</option>
                <option value="danRer11">Zebrafish (danRer11)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: '6px' }}>
                Protospacer Adjacent Motif (PAM):
              </label>
              <select
                value={pamType}
                onChange={(e) => setPamType(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--panel-border)',
                  color: 'var(--text-main)',
                  outline: 'none'
                }}
              >
                <option value="20bp-NGG">SpCas9 (20bp guide, 5&apos;-NGG)</option>
                <option value="21bp-TTTN">SaCas9 (21bp guide, 5&apos;-NNGRRT)</option>
                <option value="Cas12a">Cas12a / Cpf1 (20bp guide, 5&apos;-TTTV)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: '6px' }}>
                Variant Database:
              </label>
              <select
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--panel-border)',
                  color: 'var(--text-main)',
                  outline: 'none'
                }}
              >
                <option value="1000g">1000 Genomes (Phase 3)</option>
                <option value="exac">ExAC 0.3.1</option>
                <option value="clinvar">ClinVar Pathogenic Variants</option>
              </select>
            </div>
          </div>

          {/* Input Target Sequence Text Area */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: '6px' }}>
              Target DNA Sequence ({sequence.length} bp):
            </label>
            <textarea
              value={sequence}
              onChange={(e) => setSequence(e.target.value.toUpperCase().replace(/[^ATCG]/g, ''))}
              rows={3}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                background: 'var(--input-bg)',
                border: '1px solid var(--panel-border)',
                color: 'var(--accent-emerald)',
                fontFamily: 'monospace',
                fontSize: '13px',
                lineHeight: '1.5',
                outline: 'none'
              }}
            />
          </div>
        </section>

        {/* Main Viewport: 2D Track Map vs 3D Biomolecular Structure */}
        {activeTab === '2d' ? (
          <SequenceMap
            sequence={sequence}
            guides={MOCK_GUIDES}
            selectedGuideId={selectedGuideId}
            onSelectGuide={(id) => setSelectedGuideId(id)}
          />
        ) : (
          <section className="glass-panel" style={{ padding: '20px', height: '480px', display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Cpu size={18} /> 3D Double Helix & Guide Region (WebGPU / WebGL)
            </h3>
            <div style={{ flex: 1, borderRadius: '8px', overflow: 'hidden' }}>
              <GeneViewer sequence={selectedGuide.sequence} theme={theme} />
            </div>
          </section>
        )}

        {/* CRISPOR Guide Candidate Table */}
        <GuideTable
          guides={MOCK_GUIDES}
          selectedGuideId={selectedGuideId}
          onSelectGuide={(id) => setSelectedGuideId(id)}
          onOpenPrimers={(guide) => setSelectedPrimerGuide(guide)}
        />

        {/* Primers Modal Trigger */}
        <PrimerModal
          guide={selectedPrimerGuide}
          onClose={() => setSelectedPrimerGuide(null)}
        />
      </div>
    </main>
  );
}
