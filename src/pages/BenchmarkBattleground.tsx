import { useState } from 'react';
import {
  Trophy,
  Award,
  BarChart3,
} from 'lucide-react';

/* ── Data ───────────────────────────────────────────────────────── */
interface Model {
  id: string; name: string; tech: string;
  auc: number; sens: number; spec: number; f1: number;
  latency: number; params: string; winner: boolean;
  color: string; stroke: string;
}

const MODELS: Model[] = [
  { id: 'vqc',    name: 'Hybrid VQC',         tech: 'Quantum',  auc: 0.987, sens: 0.972, spec: 0.958, f1: 0.965, latency: 78,  params: '4 qubits, 3 layers', winner: true,  color: '#e5eeff', stroke: '#004ccd' },
  { id: 'qsvm',   name: 'Quantum SVM',        tech: 'Quantum',  auc: 0.952, sens: 0.934, spec: 0.921, f1: 0.927, latency: 120, params: 'RBF kernel q-space', winner: false, color: '#dce9ff', stroke: '#003da9' },
  { id: 'gbm',    name: 'Gradient Boost (GBM)', tech: 'Classical', auc: 0.922, sens: 0.891, spec: 0.863, f1: 0.876, latency: 18, params: '450 estimators', winner: false, color: '#eff4ff', stroke: '#49607e' },
  { id: 'rf',     name: 'Random Forest',       tech: 'Classical', auc: 0.904, sens: 0.866, spec: 0.832, f1: 0.849, latency: 23, params: '300 trees', winner: false, color: '#eff4ff', stroke: '#314865' },
  { id: 'lr',     name: 'Logistic Regression', tech: 'Classical', auc: 0.878, sens: 0.822, spec: 0.801, f1: 0.811, latency: 4,  params: 'L2 regularized', winner: false, color: '#eff4ff', stroke: '#737687' },
];

const RADAR_METRICS = ['AUC', 'Sensitivity', 'Specificity', 'F1-Score', 'Speed*'];
const N = RADAR_METRICS.length;

function radarPoint(val: number, maxR: number, idx: number): [number, number] {
  const angle = (idx / N) * 2 * Math.PI - Math.PI / 2;
  return [cx + maxR * val * Math.cos(angle), cy + maxR * val * Math.sin(angle)];
}
const cx = 200, cy = 200, maxR = 160;

function modelToRadar(m: Model): [number, number][] {
  const speedScore = Math.max(0, 1 - m.latency / 200);
  const vals = [m.auc, m.sens, m.spec, m.f1, speedScore];
  return vals.map((v, i) => radarPoint(v, maxR, i));
}

function pointsStr(pts: [number, number][]) { return pts.map(p => p.join(',')).join(' '); }

function ringPoints(r: number): string {
  return Array.from({ length: N }, (_, i) => {
    const angle = (i / N) * 2 * Math.PI - Math.PI / 2;
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
  }).join(' ');
}

export default function BenchmarkBattleground() {
  const [selected, setSelected] = useState<string[]>(['vqc', 'gbm']);
  const [filterTech, setFilterTech] = useState<'all' | 'Quantum' | 'Classical'>('all');
  const [metricKey, setMetricKey] = useState<'auc' | 'f1' | 'sens'>('auc');

  const visibleModels = MODELS.filter(m => filterTech === 'all' ? true : m.tech === filterTech);
  const selectedModels = MODELS.filter(m => selected.includes(m.id));

  const toggleModel = (id: string) => {
    setSelected(prev => prev.includes(id)
      ? prev.length > 1 ? prev.filter(x => x !== id) : prev
      : prev.length < 3 ? [...prev, id] : prev);
  };

  const metricLabel = { auc: 'ROC-AUC Score', f1: 'F1 Score', sens: 'Sensitivity (Recall)' }[metricKey];
  const metricFn = (m: Model) => ({ auc: m.auc, f1: m.f1, sens: m.sens })[metricKey];

  return (
    <div className="w-full max-w-[1560px] mx-auto px-6 sm:px-8 lg:px-10 space-y-8">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-10 shadow-xs space-y-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-blue-700">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              Quantum vs Classical Multi-Trial Benchmarks
            </div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Benchmark Battleground</h1>
            <p className="text-sm text-slate-500 max-w-2xl">
              Head-to-head performance comparison of hybrid quantum-classical and classical ML classifiers on the WDBC Breast Cancer Dataset (n=569, 30 features). 5-fold stratified cross-validation.
            </p>
          </div>
          <div className="flex flex-col items-start lg:items-end gap-3 self-stretch lg:self-auto">
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-semibold font-mono shadow-xs">
              <Trophy className="w-4 h-4 text-emerald-600" />
              Champion: Hybrid VQC · AUC 0.987 (+7.1% Δ-AUC)
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span> Quantum-powered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-slate-400"></span> Classical baseline
              </span>
              <span className="text-slate-400">Dataset: WDBC UCI MLR (n=569)</span>
            </div>
          </div>
        </div>

        {/* Filter / metric switch */}
        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100">
          <div className="flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200/80">
            {(['all','Quantum','Classical'] as const).map(t => (
              <button key={t} onClick={() => setFilterTech(t)}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-all ${
                  filterTech === t ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}>
                {t === 'all' ? 'All Models' : t}
              </button>
            ))}
          </div>
          <div className="flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200/80">
            {(['auc','f1','sens'] as const).map(k => (
              <button key={k} onClick={() => setMetricKey(k)}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-all ${
                  metricKey === k ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}>
                {k === 'auc' ? 'ROC-AUC' : k === 'f1' ? 'F1 Score' : 'Sensitivity'}
              </button>
            ))}
          </div>
          <span className="text-xs font-mono text-slate-400 ml-auto">Click cards to add to radar (max 3)</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Model Cards */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          {visibleModels.map((m) => {
            const rank = MODELS.slice().sort((a,b) => metricFn(b) - metricFn(a)).findIndex(x => x.id === m.id) + 1;
            const isSelected = selected.includes(m.id);
            return (
              <button key={m.id} onClick={() => toggleModel(m.id)}
                className={`w-full text-left bg-white rounded-2xl p-5 sm:p-6 shadow-xs border transition-all flex items-center justify-between gap-4 group ${
                  isSelected ? 'border-blue-600 ring-2 ring-blue-500/20 shadow-md' : 'border-slate-200/80 hover:border-blue-300 hover:shadow-md'
                }`}>
                <div className="flex items-center gap-4">
                  <div className="flex flex-col items-center justify-center w-12 h-12 rounded-xl font-mono text-lg font-bold shadow-xs shrink-0"
                    style={{ background: m.color, color: m.stroke }}>
                    #{rank}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-slate-900">{m.name}</span>
                      {m.winner && (
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-mono text-[10px] font-bold uppercase flex items-center gap-1">
                          <Award className="w-3 h-3" /> Q-Best
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-semibold ${
                        m.tech === 'Quantum' ? 'bg-blue-50 text-blue-700 border border-blue-200/60' : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}>{m.tech}</span>
                    </div>
                    <span className="text-xs font-mono text-slate-500 block">{m.params}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  <span className="font-mono text-2xl font-bold" style={{ color: m.stroke }}>
                    {(metricFn(m) * 100).toFixed(1)}%
                  </span>
                  <span className="text-xs font-mono text-slate-500">{metricLabel}</span>
                  <span className="text-[11px] font-mono text-slate-400">{m.latency}ms latency</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Radar Chart & Summary */}
        <div className="xl:col-span-7 flex flex-col gap-8">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-10 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-bold text-slate-900">Multi-Axis Performance Spider</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedModels.map(m => (
                  <span key={m.id} className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold"
                    style={{ background: m.color, color: m.stroke, border: `1px solid ${m.stroke}` }}>
                    <span className="w-2 h-2 rounded-full" style={{ background: m.stroke }}></span>
                    {m.name}
                  </span>
                ))}
              </div>
            </div>
            <svg className="w-full aspect-square max-h-[400px] mx-auto" viewBox="0 0 400 400">
              {/* Background rings */}
              {[0.2, 0.4, 0.6, 0.8, 1.0].map((r, i) => (
                <polygon key={i} points={ringPoints(r * maxR)}
                  fill="none" stroke="#e2e8f0" strokeWidth={i === 4 ? 1.5 : 0.8} />
              ))}
              {/* Ring labels */}
              {[0.25, 0.5, 0.75, 1.0].map((r, i) => (
                <text key={i} x={cx + 4} y={cy - r * maxR + 4} fontSize="9" fill="#94a3b8">{(r * 100).toFixed(0)}%</text>
              ))}
              {/* Axis lines */}
              {RADAR_METRICS.map((_, i) => {
                const [px, py] = radarPoint(1, maxR, i);
                return <line key={i} x1={cx} y1={cy} x2={px} y2={py} stroke="#e2e8f0" strokeWidth="1" />;
              })}
              {/* Axis labels */}
              {RADAR_METRICS.map((label, i) => {
                const [px, py] = radarPoint(1.18, maxR, i);
                const anchor = px < cx - 5 ? 'end' : px > cx + 5 ? 'start' : 'middle';
                return (
                  <text key={i} x={px} y={py} textAnchor={anchor} dominantBaseline="middle"
                    fontSize="11" fontWeight="600" fill="#1e293b">{label}</text>
                );
              })}
              {/* Model polygons */}
              {selectedModels.map(m => {
                const pts = modelToRadar(m);
                return (
                  <g key={m.id}>
                    <polygon points={pointsStr(pts)} fill={m.color} fillOpacity="0.3"
                      stroke={m.stroke} strokeWidth="2.5" strokeLinejoin="round"/>
                    {pts.map(([px, py], idx) => (
                      <circle key={idx} cx={px} cy={py} r="4.5" fill={m.stroke} stroke="#fff" strokeWidth="2"/>
                    ))}
                  </g>
                );
              })}
            </svg>
            <p className="text-xs font-mono text-slate-500 text-center">
              * Speed axis normalized: lower latency = higher score. Spider chart renders 5-fold stratified CV mean values.
            </p>
          </div>

          {/* Leaderboard Summary Table */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-10 shadow-xs space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Performance Summary Table</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-3 pr-4 font-semibold">#</th>
                    <th className="py-3 pr-4 font-semibold">Model</th>
                    <th className="py-3 pr-4 font-semibold">Tech</th>
                    <th className="py-3 pr-4 font-semibold">AUC</th>
                    <th className="py-3 pr-4 font-semibold">Sensitivity</th>
                    <th className="py-3 pr-4 font-semibold">F1</th>
                    <th className="py-3 font-semibold">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {MODELS.slice().sort((a,b) => b.auc - a.auc).map((m, i) => (
                    <tr key={m.id} className={`hover:bg-slate-50/70 transition-colors ${m.winner ? 'font-semibold text-blue-950' : 'text-slate-700'}`}>
                      <td className="py-3.5 pr-4 text-slate-400">{i + 1}</td>
                      <td className="py-3.5 pr-4 flex items-center gap-2">
                        {m.winner && <Award className="w-4 h-4 text-blue-600" />}
                        {m.name}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          m.tech === 'Quantum' ? 'bg-blue-50 text-blue-700 border border-blue-200/60' : 'bg-slate-100 text-slate-600'
                        }`}>{m.tech}</span>
                      </td>
                      <td className={`py-3.5 pr-4 ${m.winner ? 'text-blue-700 font-bold' : ''}`}>{(m.auc * 100).toFixed(1)}%</td>
                      <td className="py-3.5 pr-4">{(m.sens * 100).toFixed(1)}%</td>
                      <td className="py-3.5 pr-4">{(m.f1 * 100).toFixed(1)}%</td>
                      <td className={`py-3.5 ${m.latency > 100 ? 'text-slate-500' : 'text-emerald-700 font-semibold'}`}>{m.latency}ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
