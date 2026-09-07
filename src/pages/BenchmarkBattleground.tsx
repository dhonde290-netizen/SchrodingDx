import React, { useState } from 'react';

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

  const best = MODELS.reduce((a, b) => (metricFn(a) > metricFn(b) ? a : b));

  return (
    <div className="flex flex-col w-full px-gutter-desktop py-space-lg gap-space-lg max-w-[1560px] mx-auto">
      {/* Header */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-sm relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-space-md">
          <div className="flex flex-col gap-space-2xs">
            <div className="flex items-center gap-space-xs">
              <span className="material-symbols-outlined text-primary text-[20px]">leaderboard</span>
              <span className="font-label-md text-label-md text-secondary uppercase font-semibold">Quantum vs Classical Multi-Trial Benchmarks</span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface">Benchmark Battleground</h1>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
              Head-to-head performance comparison of hybrid quantum-classical and classical ML classifiers on the WDBC Breast Cancer Dataset (n=569, 30 features). 5-fold stratified cross-validation.
            </p>
          </div>
          <div className="flex flex-col items-start lg:items-end gap-space-sm">
            <div className="flex items-center gap-space-sm bg-tertiary-fixed text-on-tertiary-fixed px-space-md py-space-xs rounded-full font-code-sm text-code-sm font-semibold shadow-sm">
              <span className="material-symbols-outlined text-[18px]">emoji_events</span>
              Champion: Hybrid VQC · AUC 0.987 (+7.1% Δ-AUC)
            </div>
            <div className="flex flex-wrap gap-space-sm font-code-sm text-code-sm">
              <span className="flex items-center gap-space-xs text-on-surface-variant">
                <span className="w-2 h-2 rounded-full bg-primary"></span> Quantum-powered
              </span>
              <span className="flex items-center gap-space-xs text-on-surface-variant">
                <span className="w-2 h-2 rounded-full bg-secondary"></span> Classical baseline
              </span>
              <span className="text-secondary">Dataset: WDBC UCI MLR • Cohort: 569 Cases</span>
            </div>
          </div>
        </div>

        {/* Filter / metric switch */}
        <div className="flex flex-wrap items-center gap-space-md pt-space-xs">
          <div className="flex items-center bg-surface-container-low rounded-lg p-space-2xs">
            {(['all','Quantum','Classical'] as const).map(t => (
              <button key={t} onClick={() => setFilterTech(t)}
                className={`px-space-md py-space-xs rounded-lg font-code-sm text-code-sm transition-all ${
                  filterTech === t ? 'bg-primary text-on-primary font-semibold shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                }`}>
                {t === 'all' ? 'All Models' : t}
              </button>
            ))}
          </div>
          <div className="flex items-center bg-surface-container-low rounded-lg p-space-2xs">
            {(['auc','f1','sens'] as const).map(k => (
              <button key={k} onClick={() => setMetricKey(k)}
                className={`px-space-md py-space-xs rounded-lg font-code-sm text-code-sm transition-all ${
                  metricKey === k ? 'bg-surface-container-highest text-on-surface font-semibold' : 'text-on-surface-variant'
                }`}>
                {k === 'auc' ? 'ROC-AUC' : k === 'f1' ? 'F1 Score' : 'Sensitivity'}
              </button>
            ))}
          </div>
          <span className="font-code-sm text-code-sm text-secondary ml-auto">Click cards to add to radar (max 3)</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg items-start">
        {/* Model Cards */}
        <div className="xl:col-span-5 flex flex-col gap-space-md">
          {visibleModels.map((m, i) => {
            const rank = MODELS.slice().sort((a,b) => metricFn(b) - metricFn(a)).findIndex(x => x.id === m.id) + 1;
            const isSelected = selected.includes(m.id);
            return (
              <button key={m.id} onClick={() => toggleModel(m.id)}
                className={`w-full text-left bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex items-center justify-between gap-space-md transition-all group ${
                  isSelected ? 'ring-2 ring-primary shadow-md' : 'hover:shadow-md hover:bg-surface-container-low/50'
                }`}>
                <div className="flex items-center gap-space-md">
                  <div className="flex flex-col items-center justify-center w-10 h-10 rounded-xl font-data-metric text-[18px] leading-none"
                    style={{ background: m.color, color: m.stroke }}>
                    #{rank}
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-space-xs">
                      <span className="font-title-md text-title-md text-on-surface">{m.name}</span>
                      {m.winner && (
                        <span className="px-space-xs py-space-2xs rounded-full bg-primary/10 text-primary font-code-sm text-[10px] font-bold uppercase flex items-center gap-space-2xs">
                          <span className="material-symbols-outlined text-[12px]">military_tech</span> Q-Best
                        </span>
                      )}
                      <span className={`px-space-xs py-space-2xs rounded font-code-sm text-[10px] font-semibold ${
                        m.tech === 'Quantum' ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant'
                      }`}>{m.tech}</span>
                    </div>
                    <span className="font-code-sm text-code-sm text-secondary">{m.params}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-space-2xs">
                  <span className="font-data-metric text-[22px] leading-none" style={{ color: m.stroke }}>
                    {(metricFn(m) * 100).toFixed(1)}%
                  </span>
                  <span className="font-code-sm text-code-sm text-secondary">{metricLabel}</span>
                  <span className="font-code-sm text-[10px] text-on-surface-variant">{m.latency}ms latency</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Radar Chart */}
        <div className="xl:col-span-7 flex flex-col gap-space-md">
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[22px]">radar</span>
                <span className="font-title-md text-title-md text-on-surface">Multi-Axis Performance Spider (Selected Models)</span>
              </div>
              <div className="flex flex-wrap gap-space-sm">
                {selectedModels.map(m => (
                  <span key={m.id} className="flex items-center gap-space-xs px-space-sm py-space-2xs rounded-full font-code-sm text-code-sm font-semibold"
                    style={{ background: m.color, color: m.stroke, border: `1.5px solid ${m.stroke}` }}>
                    <span className="w-2 h-2 rounded-full" style={{ background: m.stroke }}></span>
                    {m.name}
                  </span>
                ))}
              </div>
            </div>
            <svg className="w-full aspect-square max-h-[420px] mx-auto" viewBox="0 0 400 400">
              {/* Background rings */}
              {[0.2, 0.4, 0.6, 0.8, 1.0].map((r, i) => (
                <polygon key={i} points={ringPoints(r * maxR)}
                  fill="none" stroke="#c3c6d8" strokeWidth={i === 4 ? 1.5 : 0.8} opacity={0.6}/>
              ))}
              {/* Ring labels */}
              {[0.25, 0.5, 0.75, 1.0].map((r, i) => (
                <text key={i} x={cx + 4} y={cy - r * maxR + 4} fontSize="9" fill="#737687">{(r * 100).toFixed(0)}%</text>
              ))}
              {/* Axis lines */}
              {RADAR_METRICS.map((_, i) => {
                const [px, py] = radarPoint(1, maxR, i);
                return <line key={i} x1={cx} y1={cy} x2={px} y2={py} stroke="#c3c6d8" strokeWidth="1" opacity={0.7}/>;
              })}
              {/* Axis labels */}
              {RADAR_METRICS.map((label, i) => {
                const [px, py] = radarPoint(1.18, maxR, i);
                const anchor = px < cx - 5 ? 'end' : px > cx + 5 ? 'start' : 'middle';
                return (
                  <text key={i} x={px} y={py} textAnchor={anchor} dominantBaseline="middle"
                    fontSize="11" fontWeight="600" fill="#0b1c30">{label}</text>
                );
              })}
              {/* Model polygons */}
              {selectedModels.map(m => {
                const pts = modelToRadar(m);
                return (
                  <g key={m.id}>
                    <polygon points={pointsStr(pts)} fill={m.color} fillOpacity="0.25"
                      stroke={m.stroke} strokeWidth="2" strokeLinejoin="round"/>
                    {pts.map(([px, py], i) => (
                      <circle key={i} cx={px} cy={py} r="4.5" fill={m.stroke} stroke="#fff" strokeWidth="2"/>
                    ))}
                  </g>
                );
              })}
            </svg>
            <p className="font-code-sm text-code-sm text-on-surface-variant text-center">
              * Speed axis normalized: lower latency = higher score. Spider chart renders 5-fold stratified CV mean values.
            </p>
          </div>

          {/* Leaderboard Summary */}
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-sm">
            <span className="font-title-md text-title-md text-on-surface">Performance Summary Table</span>
            <div className="overflow-x-auto">
              <table className="w-full font-code-sm text-code-sm text-left">
                <thead>
                  <tr className="border-b border-outline-variant/40">
                    <th className="py-space-xs pr-space-md font-semibold text-on-surface-variant">#</th>
                    <th className="py-space-xs pr-space-md font-semibold text-on-surface-variant">Model</th>
                    <th className="py-space-xs pr-space-md font-semibold text-on-surface-variant">Tech</th>
                    <th className="py-space-xs pr-space-md font-semibold text-on-surface-variant">AUC</th>
                    <th className="py-space-xs pr-space-md font-semibold text-on-surface-variant">Sensitivity</th>
                    <th className="py-space-xs pr-space-md font-semibold text-on-surface-variant">F1</th>
                    <th className="py-space-xs font-semibold text-on-surface-variant">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {MODELS.slice().sort((a,b) => b.auc - a.auc).map((m, i) => (
                    <tr key={m.id} className={`transition-colors hover:bg-surface-container-low ${m.winner ? 'font-semibold' : ''}`}>
                      <td className="py-space-xs pr-space-md text-on-surface-variant">{i + 1}</td>
                      <td className="py-space-xs pr-space-md text-on-surface flex items-center gap-space-xs">
                        {m.winner && <span className="material-symbols-outlined text-[14px] text-primary">military_tech</span>}
                        {m.name}
                      </td>
                      <td className="py-space-xs pr-space-md">
                        <span className={`px-space-xs py-space-2xs rounded text-[10px] font-semibold ${
                          m.tech === 'Quantum' ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant'
                        }`}>{m.tech}</span>
                      </td>
                      <td className={`py-space-xs pr-space-md ${m.winner ? 'text-primary' : 'text-on-surface'}`}>{(m.auc * 100).toFixed(1)}%</td>
                      <td className="py-space-xs pr-space-md text-on-surface">{(m.sens * 100).toFixed(1)}%</td>
                      <td className="py-space-xs pr-space-md text-on-surface">{(m.f1 * 100).toFixed(1)}%</td>
                      <td className={`py-space-xs ${m.latency > 100 ? 'text-secondary' : 'text-tertiary'}`}>{m.latency}ms</td>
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
