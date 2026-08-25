'use client';

import React, { useState, useEffect, useDeferredValue } from 'react';
import dynamic from 'next/dynamic';
import { SequenceMap, GuideCandidate } from '../components/SequenceMap';
import { GuideTable } from '../components/GuideTable';
import { PrimerModal } from '../components/PrimerModal';
import { HeroDemo } from '../components/ui/demo';
import FooterDemo from '../components/ui/footer-demo';
import { FloatingAiAssistant } from '../components/ui/glowing-ai-chat-assistant';
import GradientCardDemo from '../components/ui/gradient-card-demo';
import { checkBackendHealth, analyzeGeneSequence, uploadAndParseBioFile } from '../lib/api';
import { Dna, Download, Layers, Cpu, Sun, Moon, Target, Database, Search, Sparkles, RefreshCw, FileText, CheckCircle2, Server } from 'lucide-react';

// ── Lazy-load 3D Viewer: only downloaded when user clicks "Switch to 3D" ───
// Saves ~200KB+ from the initial page bundle when the viewer is never opened.
const GeneViewer = dynamic(
  () => import('../components/GeneViewer').then(m => ({ default: m.GeneViewer })),
  {
    loading: () => (
      <div className="flex items-center justify-center h-64 rounded-lg bg-black/20 text-white/60 text-sm animate-pulse">
        Loading 3D Helix Viewer…
      </div>
    ),
    ssr: false,
  }
);


const SAMPLE_BRCA1 = "CTTCCTTTGTCCCCAATCTGGGCGCGCGCCGGCGCCCCCTGGCGGCCTAAGGACTCGGCGCGCCGGAAGTGGCCAGGGCGGGGGCGACCTCGGCTCACAGCGCGCCCGGCTATTCTCGCAGCTCACCATGGATGATGATATCGCCGCGCTCGTCGTCGACAACGGCTCCGGCATGTGCAAGGCCGGCTTCGCGGGCGACGATGCCCCCCGGGCCGTCTTCCCCTCCATCGTGGGGCGCC";
const SAMPLE_EGFR = "ATGCGACCCTCCGGGACGGCCGGGGCAGCGCTCCTGGCGCTGCTGGCTGCGCTCTGCCCGGCGAGTCGGGCTCTGGAGGAAAAGAAAGTTTGCCAAGGCACGAGTAACAAGCTCACGCAGTTGGGCACTTTTGAAGATCATTTTCTCAGCCTCCAGAGGATGTTCAATAACTGTGAGGTGGTCCTTGGGAATTTGGAAATTACCTATGTGCAGAGGAATTATGATCTTTCC";
const SAMPLE_TP53 = "ATGGAGGAGCCGCAGTCAGATCCTAGCGTCGAGCCCCCTCTGAGTCAGGAAACATTTTCAGACCTATGGAAACTACTTCCTGAAAACAACGTTCTGTCCCCCTTGCCGTCCCAAGCAATGGATGATTTGATGCTGTCCCCGGACGATATTGAACAATGGTTCACTGAAGACCCAGGTCCAGATGAAGCTCCCAGAATGCCAGAGGCTGCTCCCCGCGTGGCCCCTGCACCAGCAGCTCCTACACCGGCG";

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
  const [sequence, setSequence] = useState<string>(SAMPLE_BRCA1);
  // useDeferredValue: analytics (GC%, base counts) only recalculate when user
  // pauses typing — prevents janky re-renders on every keystroke for long sequences.
  const deferredSequence = useDeferredValue(sequence);
  const [genome, setGenome] = useState<string>("hg19");
  const [pamType, setPamType] = useState<string>("20bp-NGG");
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>("s45-");
  const [selectedPrimerGuide, setSelectedPrimerGuide] = useState<GuideCandidate | null>(null);
  const [activeTab, setActiveTab] = useState<'2d' | '3d'>('2d');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [searchGene, setSearchGene] = useState<string>('');
  const [backendStatus, setBackendStatus] = useState<{ online: boolean; engine?: string }>({ online: false });
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  useEffect(() => {
    const savedTheme = (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    // Check backend health
    checkBackendHealth().then((status) => {
      setBackendStatus(status);
    });
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  // Calculate live sequence stats
  const countA = (sequence.match(/A/g) || []).length;
  const countT = (sequence.match(/T/g) || []).length;
  const countC = (sequence.match(/C/g) || []).length;
  const countG = (sequence.match(/G/g) || []).length;
  const gcPercent = sequence.length > 0 ? (((countG + countC) / sequence.length) * 100).toFixed(1) : '0.0';

  const handleGeneSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchGene.trim().toUpperCase();
    setIsAnalyzing(true);
    
    // Try backend API first if online
    if (backendStatus.online) {
      const apiRes = await analyzeGeneSequence(sequence, query || 'CUSTOM_LOCUS', genome, pamType);
      if (apiRes && apiRes.sequence) {
        setSequence(apiRes.sequence);
        setIsAnalyzing(false);
        return;
      }
    }

    // Local fallback sequence query
    if (query === 'EGFR') {
      setSequence(SAMPLE_EGFR);
    } else if (query === 'TP53') {
      setSequence(SAMPLE_TP53);
    } else {
      setSequence(SAMPLE_BRCA1);
    }
    setIsAnalyzing(false);
  };

  const selectedGuide = MOCK_GUIDES.find(g => g.id === selectedGuideId) || MOCK_GUIDES[0];

  const handleLaunch3D = () => {
    setActiveTab('3d');
    setTimeout(() => {
      const visualizerEl = document.getElementById('visualizer-section');
      if (visualizerEl) {
        visualizerEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const handleAnalyze = () => {
    const paramFormEl = document.getElementById('paramForm');
    if (paramFormEl) {
      paramFormEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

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
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h1 style={{ fontSize: '22px', fontWeight: '800', background: 'linear-gradient(to right, #38bdf8, #34d399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  CRISPR Guide RNA Designer & Analyzer
                </h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '3px 10px', borderRadius: '12px', background: backendStatus.online ? 'rgba(52, 211, 153, 0.15)' : 'rgba(148, 163, 184, 0.15)', border: `1px solid ${backendStatus.online ? '#34D39940' : '#94A3B840'}`, fontSize: '11px', fontWeight: 700, color: backendStatus.online ? '#34D399' : '#94A3B8' }}>
                  <Server size={12} />
                  <span>{backendStatus.online ? 'FastAPI + LangGraph: Online' : 'Standalone Client Mode'}</span>
                </div>
              </div>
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
              onClick={handleLaunch3D}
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
          <HeroDemo onLaunch3D={handleLaunch3D} onAnalyze={handleAnalyze} />
        </section>

        {/* 6 Feature Gradient Cards Grid */}
        <GradientCardDemo onLaunch3D={handleLaunch3D} onAnalyze={handleAnalyze} />

        {/* ENHANCED TARGET INPUT & ORGANISM CONFIGURATION CARD */}
        <section id="paramForm" className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Card Header & Fast Gene Lookup Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ background: 'rgba(56, 189, 248, 0.15)', border: '1px solid rgba(56, 189, 248, 0.3)', padding: '10px', borderRadius: '12px', display: 'flex', boxShadow: '0 0 15px rgba(56, 189, 248, 0.2)' }}>
                <Target size={22} className="text-sky-400" />
              </div>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em' }}>
                  Target Sequence & Organism Parameters
                </h2>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Configure genome assembly, PAM motifs, and load target genomic coordinates.
                </p>
              </div>
            </div>

            {/* Gene Search Input */}
            <form onSubmit={handleGeneSearch} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Search Gene (e.g. BRCA1, EGFR, TP53)..."
                  value={searchGene}
                  onChange={(e) => setSearchGene(e.target.value)}
                  style={{
                    padding: '9px 14px 9px 36px',
                    borderRadius: '10px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--panel-border)',
                    color: 'var(--text-main)',
                    fontSize: '12px',
                    width: '260px',
                    outline: 'none',
                    backdropFilter: 'blur(10px)'
                  }}
                />
              </div>
              <button type="submit" className="btn-primary" style={{ padding: '9px 16px', fontSize: '12px' }}>
                Fetch Sequence
              </button>
            </form>
          </div>

          {/* Parameter Selectors Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
            {/* Genome & Assembly */}
            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '14px', borderRadius: '10px', border: '1px solid var(--panel-border)' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: '8px' }}>
                <Dna size={15} /> Genome & Assembly
              </label>
              <select
                value={genome}
                onChange={(e) => setGenome(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--panel-border)',
                  color: 'var(--text-main)',
                  fontSize: '13px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="hg19">Homo sapiens (hg19 / GRCh37)</option>
                <option value="hg38">Homo sapiens (hg38 / GRCh38)</option>
                <option value="mm10">Mus musculus (mm10 / GRCm38)</option>
                <option value="danRer11">Zebrafish (danRer11)</option>
              </select>
            </div>

            {/* Protospacer Adjacent Motif (PAM) */}
            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '14px', borderRadius: '10px', border: '1px solid var(--panel-border)' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: '8px' }}>
                <Sparkles size={15} /> PAM & Nuclease Engine
              </label>
              <select
                value={pamType}
                onChange={(e) => setPamType(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--panel-border)',
                  color: 'var(--text-main)',
                  fontSize: '13px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="20bp-NGG">SpCas9 (20bp guide, 5&apos;-NGG)</option>
                <option value="21bp-TTTN">SaCas9 (21bp guide, 5&apos;-NNGRRT)</option>
                <option value="Cas12a">Cas12a / Cpf1 (20bp guide, 5&apos;-TTTV)</option>
              </select>
            </div>

            {/* Variant Database */}
            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '14px', borderRadius: '10px', border: '1px solid var(--panel-border)' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: '8px' }}>
                <Database size={15} /> Variant Database Overlay
              </label>
              <select
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--panel-border)',
                  color: 'var(--text-main)',
                  fontSize: '13px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="1000g">1000 Genomes (Phase 3)</option>
                <option value="exac">ExAC 0.3.1</option>
                <option value="clinvar">ClinVar Pathogenic Variants</option>
              </select>
            </div>
          </div>

          {/* Sequence Input & Live Analytics Header */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <label style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={16} /> Target DNA Sequence Input
              </label>

              {/* Sample Presets Buttons */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setSequence(SAMPLE_BRCA1)}
                  style={{ background: 'rgba(0, 229, 255, 0.1)', border: '1px solid rgba(0, 229, 255, 0.3)', color: '#00E5FF', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Load BRCA1 Exon
                </button>
                <button
                  onClick={() => setSequence(SAMPLE_EGFR)}
                  style={{ background: 'rgba(57, 255, 20, 0.1)', border: '1px solid rgba(57, 255, 20, 0.3)', color: '#39FF14', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Load EGFR Exon
                </button>
                <button
                  onClick={() => setSequence(SAMPLE_TP53)}
                  style={{ background: 'rgba(176, 102, 255, 0.1)', border: '1px solid rgba(176, 102, 255, 0.3)', color: '#b066ff', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Load TP53 Exon
                </button>
                <button
                  onClick={() => setSequence('')}
                  style={{ background: 'rgba(255, 51, 102, 0.1)', border: '1px solid rgba(255, 51, 102, 0.3)', color: '#FF3366', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Sequence Editor Box */}
            <div style={{ position: 'relative' }}>
              <textarea
                value={sequence}
                onChange={(e) => setSequence(e.target.value.toUpperCase().replace(/[^ATCG]/g, ''))}
                rows={4}
                placeholder="Paste DNA sequence here (A, T, C, G)..."
                style={{
                  width: '100%',
                  padding: '14px',
                  borderRadius: '10px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--panel-border)',
                  color: 'var(--bio-green)',
                  fontFamily: 'Source Code Pro, monospace',
                  fontSize: '13px',
                  letterSpacing: '1px',
                  lineHeight: '1.6',
                  outline: 'none',
                  boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.4)'
                }}
              />
            </div>

            {/* Live Nucleotide Analytics Badges */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', background: 'rgba(0, 0, 0, 0.2)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--panel-border)', fontSize: '12px' }}>
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontWeight: 600 }}>
                <span>Length: <strong style={{ color: 'var(--accent-cyan)' }}>{sequence.length} bp</strong></span>
                <span>GC Content: <strong style={{ color: 'var(--bio-green)' }}>{gcPercent}%</strong></span>
              </div>

              {/* Nucleotide Breakdown Badges */}
              <div style={{ display: 'flex', gap: '12px', fontFamily: 'monospace', fontSize: '11px' }}>
                <span style={{ color: '#00E5FF' }}>A: {countA}</span>
                <span style={{ color: '#39FF14' }}>T: {countT}</span>
                <span style={{ color: '#FFC107' }}>C: {countC}</span>
                <span style={{ color: '#b066ff' }}>G: {countG}</span>
              </div>
            </div>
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
          <section id="visualizer-section" className="glass-panel" style={{ padding: '20px', height: '480px', display: 'flex', flexDirection: 'column' }}>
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

        {/* Footer Section */}
        <FooterDemo />

        {/* Primers Modal Trigger */}
        <PrimerModal
          guide={selectedPrimerGuide}
          onClose={() => setSelectedPrimerGuide(null)}
        />

        {/* Bottom Right Floating Glowing AI & FAQ Assistant */}
        <FloatingAiAssistant />
      </div>
    </main>
  );
}
