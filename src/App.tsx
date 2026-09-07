import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TopBar from './components/layout/TopBar';
import DiagnosticDashboard from './pages/DiagnosticDashboard';
import CircuitInspector from './pages/CircuitInspector';
import BenchmarkBattleground from './pages/BenchmarkBattleground';
import AuditHistory from './pages/AuditHistory';
import ClinicianProfile from './pages/ClinicianProfile';

function Footer() {
  return (
    <footer className="w-full bg-surface-container-lowest border-t border-outline-variant/20 py-space-lg">
      <div className="w-full px-gutter-desktop mx-auto flex flex-col md:flex-row items-center justify-between gap-space-md text-on-surface-variant font-code-sm text-code-sm">
        <div>© 2025 SchrodingDx Clinical Quantum Intelligence • ISO-13485 &amp; HIPAA Compliant</div>
        <div className="flex items-center gap-space-lg">
          <span className="flex items-center gap-space-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
            QASM 3.0 Transpiler Active
          </span>
          <span>Fidelity Rate: 99.82%</span>
          <span>Quantum Advantage Co-Processor L2</span>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-surface">
        <TopBar />
        <main className="flex-1 w-full pt-16 bg-surface">
          <Routes>
            <Route path="/"          element={<DiagnosticDashboard />} />
            <Route path="/circuit"   element={<CircuitInspector />} />
            <Route path="/benchmark" element={<BenchmarkBattleground />} />
            <Route path="/audit"     element={<AuditHistory />} />
            <Route path="/profile"   element={<ClinicianProfile />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
