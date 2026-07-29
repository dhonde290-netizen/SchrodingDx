'use client';

import React, { useState } from 'react';
import { GeneViewer } from '../components/GeneViewer';
import { Dna, Cpu, Layers, Sparkles, Terminal, Activity } from 'lucide-react';

export default function Home() {
  const [sequence, setSequence] = useState('ATCGGCTAGCTAGCTA');
  const [activeTab, setActiveTab] = useState('viewer');

  return (
    <main style={{ padding: '24px', height: '100vh', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <header className="glass-panel" style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ background: 'linear-gradient(135deg, #0284c7, #a855f7)', padding: '10px', borderRadius: '10px', display: 'flex' }}>
            <Dna size={24} color="#ffffff" />
          </div>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: '700', background: 'linear-gradient(to right, #38bdf8, #34d399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Gene Editing Platform
            </h1>
            <p style={{ fontSize: '12px', color: '#94a3b8' }}>
              Tauri v2 • Next.js Static Export • WebGPU 3D • PyTorch & LangGraph Backend
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} /> Analyze Guide RNA
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px', flex: 1, minHeight: 0 }}>
        {/* 3D Visualization Canvas */}
        <section className="glass-panel" style={{ display: 'flex', flexDirection: 'column', padding: '16px', position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 600 }}>
              <Layers size={18} color="#38bdf8" /> 3D Biomolecular Visualizer
            </div>
            <div style={{ fontSize: '12px', color: '#34d399', background: 'rgba(52, 211, 153, 0.1)', padding: '4px 10px', borderRadius: '12px' }}>
              Cross-Platform Ready
            </div>
          </div>
          <div style={{ flex: 1, borderRadius: '8px', overflow: 'hidden' }}>
            <GeneViewer sequence={sequence} />
          </div>
        </section>

        {/* Side Control Panel */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Target Sequence Input */}
          <div className="glass-panel" style={{ padding: '18px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', color: '#38bdf8' }}>
              <Terminal size={16} /> Sequence Input
            </h3>
            <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '6px' }}>
              Target DNA/gRNA Sequence:
            </label>
            <input
              type="text"
              value={sequence}
              onChange={(e) => setSequence(e.target.value.toUpperCase())}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '6px',
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                color: '#34d399',
                fontFamily: 'monospace',
                fontSize: '14px',
                outline: 'none'
              }}
            />
          </div>

          {/* System Hardware & Acceleration Info */}
          <div className="glass-panel" style={{ padding: '18px', flex: 1 }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', color: '#a855f7' }}>
              <Cpu size={16} /> Hardware Acceleration
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
              <div style={{ padding: '10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '6px', borderLeft: '3px solid #38bdf8' }}>
                <div style={{ color: '#f1f5f9', fontWeight: 500 }}>Snapdragon X Elite Optimized</div>
                <div style={{ color: '#94a3b8', fontSize: '11px', marginTop: '2px' }}>
                  WebGPU / PyTorch ARM64 binaries
                </div>
              </div>

              <div style={{ padding: '10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '6px', borderLeft: '3px solid #34d399' }}>
                <div style={{ color: '#f1f5f9', fontWeight: 500 }}>Universal Fallback</div>
                <div style={{ color: '#94a3b8', fontSize: '11px', marginTop: '2px' }}>
                  WebGL 2.0 / CPU PyTorch wheel ready
                </div>
              </div>

              <div style={{ padding: '10px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '6px', borderLeft: '3px solid #a855f7' }}>
                <div style={{ color: '#f1f5f9', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Activity size={14} color="#a855f7" /> LangGraph Agent Status
                </div>
                <div style={{ color: '#94a3b8', fontSize: '11px', marginTop: '2px' }}>
                  Backend ready for local inference
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
