import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TopBar from './components/layout/TopBar';
import DiagnosticDashboard from './pages/DiagnosticDashboard';
import CircuitInspector from './pages/CircuitInspector';
import BenchmarkBattleground from './pages/BenchmarkBattleground';
import AuditHistory from './pages/AuditHistory';
import ClinicianProfile from './pages/ClinicianProfile';
import TherapeuticDashboard from './pages/TherapeuticDashboard';
import { AppConfigProvider, useAppConfig } from './context/AppConfigContext';

function Footer() {
  return (
    <footer className="w-full bg-white/90 backdrop-blur-md border-t border-slate-200/80 py-8 mt-auto">
      <div className="max-w-[1640px] mx-auto px-6 sm:px-8 lg:px-10 flex flex-col md:flex-row items-center justify-between gap-4 text-slate-500 text-xs font-mono">
        <div>© 2025 SchrodingDx Clinical Quantum Intelligence • ISO-13485 &amp; HIPAA Compliant</div>
        <div className="flex flex-wrap items-center gap-6">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            QASM 3.0 Transpiler Active
          </span>
          <span>Fidelity: 99.82%</span>
          <span className="text-blue-600 font-semibold">Quantum Advantage Co-Processor L2</span>
        </div>
      </div>
    </footer>
  );
}

function AppLayout() {
  const { config, isLoading, error, showTechView } = useAppConfig();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">Loading Configuration...</div>;
  }

  if (error || !config) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-red-500">Error: {error || 'Failed to load config'}</div>;
  }

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-700 ease-in-out ${config.theme.appBackground}`}
      style={{
        backgroundImage: `radial-gradient(ellipse 80% 50% at 50% -10%, ${config.theme.ambientGlow}, transparent 70%)`,
      }}
    >
      <TopBar />
      <main className={`flex-1 w-full ${showTechView ? 'pt-40 sm:pt-44' : 'pt-28 sm:pt-32'} pb-24 transition-all duration-300`}>
        <Routes>
          <Route path="/"          element={<DiagnosticDashboard />} />
          <Route path="/circuit"   element={<CircuitInspector />} />
          <Route path="/benchmark" element={<BenchmarkBattleground />} />
          <Route path="/audit"     element={<AuditHistory />} />
          <Route path="/profile"   element={<ClinicianProfile />} />
          <Route path="/therapeutics" element={<TherapeuticDashboard />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppConfigProvider>
        <AppLayout />
      </AppConfigProvider>
    </BrowserRouter>
  );
}

