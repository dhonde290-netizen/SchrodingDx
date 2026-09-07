import { useState, useRef } from 'react';
import {
  RotateCcw,
  Code2,
  Play,
  CheckCircle2,
  Zap,
  Copy,
  TrendingDown,
  ArrowLeftRight,
  FlaskConical,
  Terminal,
  Info,
} from 'lucide-react';

/* ── Gate flyout data ───────────────────────────────────────────── */
interface GateData {
  gate: string; wire: string; param: string; angle: string; gradient: string;
}

const GATE_DATA: Record<string, GateData> = {
  'ry-q0': { gate: 'Ry Rotation',       wire: 'q0', param: 'Radius Mean (z=1.84)',       angle: '2.140 rad', gradient: '-0.342' },
  'ry-q1': { gate: 'Ry Rotation',       wire: 'q1', param: 'Texture Mean (z=0.42)',      angle: '0.780 rad', gradient: '+0.118' },
  'ry-q2': { gate: 'Ry Rotation',       wire: 'q2', param: 'Perimeter Mean (z=1.15)',    angle: '1.420 rad', gradient: '-0.205' },
  'ry-q3': { gate: 'Ry Rotation',       wire: 'q3', param: 'Smoothness Mean (z=2.01)',   angle: '2.890 rad', gradient: '-0.491' },
  'rz-q0': { gate: 'Rz Rotation',       wire: 'q0', param: 'Weight Kernel W0',           angle: '0.840 rad', gradient: '-0.082' },
  'rz-q1': { gate: 'Rz Rotation',       wire: 'q1', param: 'Weight Kernel W1',           angle: '1.120 rad', gradient: '+0.144' },
  'rz-q2': { gate: 'Rz Rotation',       wire: 'q2', param: 'Weight Kernel W2',           angle: '0.450 rad', gradient: '-0.035' },
  'rz-q3': { gate: 'Rz Rotation',       wire: 'q3', param: 'Weight Kernel W3',           angle: '1.920 rad', gradient: '-0.279' },
  'meas-q0': { gate: 'Pauli-Z Expectation', wire: 'q0', param: 'Diagnostic Output Channel 0', angle: 'N/A', gradient: 'Confidence 95.5%' },
  'meas-q1': { gate: 'Pauli-Z Expectation', wire: 'q1', param: 'Diagnostic Output Channel 1', angle: 'N/A', gradient: 'Confidence 91.2%' },
  'meas-q2': { gate: 'Pauli-Z Expectation', wire: 'q2', param: 'Diagnostic Output Channel 2', angle: 'N/A', gradient: 'Confidence 78.4%' },
  'meas-q3': { gate: 'Pauli-Z Expectation', wire: 'q3', param: 'Diagnostic Output Channel 3', angle: 'N/A', gradient: 'Confidence 96.8%' },
};

const QASM_CODE = `OPENQASM 3.0;
include "stdgates.inc";

qubit[4] q;
bit[4] c;

// Stage 1: Angle Embedding (Radius, Texture, Perimeter, Smoothness)
ry(2.1400) q[0];
ry(0.7800) q[1];
ry(1.4200) q[2];
ry(2.8900) q[3];

// Stage 2: Entangling Cascade
cx q[0], q[1];
cx q[1], q[2];
cx q[2], q[3];

// Stage 3: Variational Rotations
rz(0.8400) q[0];
rz(1.1200) q[1];
rz(0.4500) q[2];
rz(1.9200) q[3];

// Measurement operators
c[0] = measure q[0];
c[1] = measure q[1];
c[2] = measure q[2];
c[3] = measure q[3];`;

export default function CircuitInspector() {
  const [qubits, setQubits]     = useState(4);
  const [depth, setDepth]       = useState(3);
  const [encoding, setEncoding] = useState<'ry' | 'zz'>('ry');
  const [flyout, setFlyout]     = useState<GateData | null>(null);
  const [flyoutPos, setFlyoutPos] = useState({ top: 0, left: 0 });
  const [simState, setSimState] = useState<'idle' | 'running' | 'done'>('idle');
  const [copyLabel, setCopyLabel] = useState('Copy QASM');
  const vpRef = useRef<HTMLDivElement>(null);

  const showFlyout = (key: string, e: React.MouseEvent<SVGGElement>) => {
    const data = GATE_DATA[key];
    if (!data || !vpRef.current) return;
    const vr = vpRef.current.getBoundingClientRect();
    const er = (e.currentTarget as SVGGElement).getBoundingClientRect();
    setFlyoutPos({ top: er.top - vr.top - 130, left: er.left - vr.left - 40 });
    setFlyout(data);
  };

  const runSim = () => {
    setSimState('running');
    setTimeout(() => { setSimState('done'); setTimeout(() => setSimState('idle'), 2000); }, 750);
  };

  const copyQasm = () => {
    navigator.clipboard.writeText(QASM_CODE).then(() => {
      setCopyLabel('Copied!');
      setTimeout(() => setCopyLabel('Copy QASM'), 1800);
    });
  };

  const ToggleGroup = ({ value, options, onChange }: { value: string|number, options: {v: string|number, label: string}[], onChange: (v: any) => void }) => (
    <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/80">
      {options.map(o => (
        <button key={String(o.v)} onClick={() => onChange(o.v)}
          className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-all ${
            value === o.v ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}>
          {o.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="w-full max-w-[1560px] mx-auto px-6 sm:px-8 lg:px-10 space-y-8">
      {/* Status anchor card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-6 sm:gap-8">
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
            <div className="flex flex-col">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">Active Engine</span>
              <span className="text-base font-bold text-slate-900 flex items-center gap-2">
                Pennylane-Lightning C++
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-mono font-semibold border border-blue-200/60">AVX-512</span>
              </span>
            </div>
          </div>
          <div className="hidden sm:block h-10 w-px bg-slate-200"></div>
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-6">
            {[
              { label: 'Diagnostic Token', value: 'Case #QDX-8842', cls: 'text-blue-700 font-mono' },
              { label: 'Active Qubits',    value: `${qubits} Qubits`, cls: 'font-mono' },
              { label: 'Circuit Depth',    value: `${depth} Layers`, cls: 'font-mono' },
              { label: 'State Purity (γ)', value: '0.984', cls: 'text-emerald-700 font-mono font-bold' },
            ].map(m => (
              <div key={m.label} className="flex flex-col">
                <span className="text-xs text-slate-500 font-mono">{m.label}</span>
                <span className={`text-base font-semibold text-slate-900 ${m.cls ?? ''}`}>{m.value}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 self-stretch xl:self-auto justify-end">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold font-mono">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Fidelity Validated
          </div>
          <div className="px-3.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-mono font-medium">
            Entanglement: Full Ladder
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">Allocated Qubits</label>
            <ToggleGroup value={qubits} options={[{v:4,label:'4 Qubits'},{v:8,label:'8 Qubits'},{v:12,label:'12 Qubits'}]} onChange={setQubits} />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">Variational Layers</label>
            <ToggleGroup value={depth} options={[{v:1,label:'1 Layer'},{v:2,label:'2 Layers'},{v:3,label:'3 Layers'}]} onChange={setDepth} />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">Quantum Feature Map</label>
            <ToggleGroup value={encoding} options={[{v:'ry',label:'Angle Embedding (Ry)'},{v:'zz',label:'ZZ-Feature Map'}]} onChange={setEncoding} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2 lg:pt-0">
          <button onClick={() => {setQubits(4); setDepth(3); setEncoding('ry');}}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all border border-slate-200">
            <RotateCcw className="w-4 h-4" /> Reset Parameters
          </button>
          <button onClick={copyQasm}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-all border border-blue-200">
            <Code2 className="w-4 h-4" /> Export QASM 3.0
          </button>
          <button onClick={runSim}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 active:scale-95 transition-all">
            <Play className={`w-4 h-4 fill-current ${simState === 'running' ? 'animate-spin' : ''}`} />
            {simState === 'running' ? 'Simulating...' : simState === 'done' ? 'Unitary Converged' : 'Run Unitary Simulation'}
          </button>
        </div>
      </div>

      {/* Circuit Canvas */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 lg:p-10 shadow-xs flex flex-col gap-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold text-slate-900 tracking-tight">Unitary State Transformation Graph</span>
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-mono text-xs font-semibold border border-blue-200/60">U(θ, ϕ, λ)</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-mono text-xs text-slate-600">
            <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-md bg-blue-600"></span> Parameterized Rotation</span>
            <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-slate-700"></span> Entangling CNOT</span>
            <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-md bg-slate-200 border border-slate-300"></span> Pauli Measurement</span>
          </div>
        </div>

        <div ref={vpRef} className="w-full overflow-x-auto rounded-2xl bg-slate-50/70 border border-slate-200/60 p-6 relative">
          {/* Flyout */}
          {flyout && (
            <div className="absolute z-30 bg-white/95 backdrop-blur-md rounded-2xl p-5 shadow-xl border border-slate-200 max-w-xs text-slate-900 pointer-events-none"
              style={{ top: flyoutPos.top, left: flyoutPos.left }}>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-blue-600">Gate: {flyout.gate}</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-xs">Wire {flyout.wire}</span>
              </div>
              <div className="space-y-2 pt-3 font-mono text-xs">
                <div className="flex justify-between text-slate-500"><span>Physical Marker:</span><span className="text-slate-900 font-semibold">{flyout.param}</span></div>
                <div className="flex justify-between text-slate-500"><span>Rotation Angle θ:</span><span className="text-blue-700 font-bold">{flyout.angle}</span></div>
                <div className="flex justify-between text-slate-500"><span>Shift Gradient ∂L/∂θ:</span><span className="text-rose-600 font-bold">{flyout.gradient}</span></div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Shift Rule Stencil:</span><span className="font-semibold text-slate-800">r = 0.5, s = π/2</span>
                </div>
              </div>
            </div>
          )}

          {/* SVG Circuit */}
          <svg className="w-full min-w-[960px] h-auto select-none" viewBox="0 0 1020 380"
            onMouseLeave={() => setFlyout(null)}>
            <defs>
              <linearGradient id="gateGrad" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0%" stopColor="#004ccd"/><stop offset="100%" stopColor="#0f62fe"/>
              </linearGradient>
              <linearGradient id="rzGrad" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0%" stopColor="#314865"/><stop offset="100%" stopColor="#49607e"/>
              </linearGradient>
            </defs>
            {/* Stage backgrounds */}
            <rect fill="#e5eeff" fillOpacity=".45" rx="8" x="110" y="20" width="160" height="340"/>
            <text fill="#49607e" fontSize="11" fontWeight="600" letterSpacing=".05em" textAnchor="middle" x="190" y="42">STAGE 1: EMBEDDING</text>
            <rect fill="#dce9ff" fillOpacity=".3" rx="8" x="310" y="20" width="280" height="340"/>
            <text fill="#49607e" fontSize="11" fontWeight="600" letterSpacing=".05em" textAnchor="middle" x="450" y="42">STAGE 2: ENTANGLEMENT LADDER</text>
            <rect fill="#e5eeff" fillOpacity=".45" rx="8" x="630" y="20" width="160" height="340"/>
            <text fill="#49607e" fontSize="11" fontWeight="600" letterSpacing=".05em" textAnchor="middle" x="710" y="42">STAGE 3: ROTATION VARIATIONAL</text>
            <rect fill="#d3e4fe" fillOpacity=".25" rx="8" x="830" y="20" width="160" height="340"/>
            <text fill="#49607e" fontSize="11" fontWeight="600" letterSpacing=".05em" textAnchor="middle" x="910" y="42">READOUT &lt;Z&gt;</text>

            {/* Wires */}
            {[90,165,240,315].map((y,i)=>(
              <g key={i}>
                <text fill="#0b1c30" fontSize="14" fontWeight="600" x="35" y={y+4}>|q{i}⟩</text>
                <text fill="#737687" fontSize="11" x="68" y={y+4}>|0⟩</text>
                <line stroke="#737687" strokeWidth="1.75" x1="85" x2="840" y1={y} y2={y}/>
              </g>
            ))}

            {/* Ry gates */}
            {[
              {key:'ry-q0', y:66, label:'Ry(2.14)', sub:'θ₀ = 2.14 rad'},
              {key:'ry-q1', y:141,label:'Ry(0.78)', sub:'θ₁ = 0.78 rad'},
              {key:'ry-q2', y:216,label:'Ry(1.42)', sub:'θ₂ = 1.42 rad'},
              {key:'ry-q3', y:291,label:'Ry(2.89)', sub:'θ₃ = 2.89 rad'},
            ].map(g=>(
              <g key={g.key} className="cursor-pointer" onMouseEnter={e=>showFlyout(g.key,e)}>
                <rect fill="url(#gateGrad)" rx="6" stroke="#003592" strokeWidth="1.5" x="140" y={g.y} width="100" height="48"/>
                <text fill="#fff" fontSize="13" fontWeight="600" textAnchor="middle" x="190" y={g.y+26}>{g.label}</text>
                <text fill="#b4c5ff" fontSize="9" textAnchor="middle" x="190" y={g.y+39}>{g.sub}</text>
              </g>
            ))}

            {/* CNOT ladder */}
            {[
              {ctrl:90, tgt:165, cx:370, label:'q0→q1'},
              {ctrl:165,tgt:240, cx:450, label:'q1→q2'},
              {ctrl:240,tgt:315, cx:530, label:'q2→q3'},
            ].map((c,i)=>(
              <g key={i}>
                <line stroke="#0b1c30" strokeWidth="2" x1={c.cx} x2={c.cx} y1={c.ctrl} y2={c.tgt}/>
                <circle cx={c.cx} cy={c.ctrl} fill="#0b1c30" r="5"/>
                <circle cx={c.cx} cy={c.tgt} fill="none" r="13" stroke="#0b1c30" strokeWidth="2"/>
                <line stroke="#0b1c30" strokeWidth="2" x1={c.cx-9} x2={c.cx+9} y1={c.tgt} y2={c.tgt}/>
                <line stroke="#0b1c30" strokeWidth="2" x1={c.cx} x2={c.cx} y1={c.tgt-9} y2={c.tgt+9}/>
              </g>
            ))}

            {/* Rz gates */}
            {[
              {key:'rz-q0', y:66, label:'Rz(0.84)', sub:'w₀ = 0.84'},
              {key:'rz-q1', y:141,label:'Rz(1.12)', sub:'w₁ = 1.12'},
              {key:'rz-q2', y:216,label:'Rz(0.45)', sub:'w₂ = 0.45'},
              {key:'rz-q3', y:291,label:'Rz(1.92)', sub:'w₃ = 1.92'},
            ].map(g=>(
              <g key={g.key} className="cursor-pointer" onMouseEnter={e=>showFlyout(g.key,e)}>
                <rect fill="url(#rzGrad)" rx="6" stroke="#1d2d42" strokeWidth="1.5" x="655" y={g.y} width="100" height="48"/>
                <text fill="#fff" fontSize="13" fontWeight="600" textAnchor="middle" x="705" y={g.y+26}>{g.label}</text>
                <text fill="#ccffe3" fontSize="9" textAnchor="middle" x="705" y={g.y+39}>{g.sub}</text>
              </g>
            ))}

            {/* Readout */}
            {[
              {key:'meas-q0', y:68, z:'Z₀',val:'-0.82',conf:'95.5%',color:'#006444'},
              {key:'meas-q1', y:143,z:'Z₁',val:'+0.61',conf:'91.2%',color:'#006444'},
              {key:'meas-q2', y:218,z:'Z₂',val:'-0.39',conf:'78.4%',color:'#314865'},
              {key:'meas-q3', y:293,z:'Z₃',val:'+0.94',conf:'96.8%',color:'#006444'},
            ].map(m=>(
              <g key={m.key} className="cursor-pointer" onMouseEnter={e=>showFlyout(m.key,e)}>
                <rect fill="#fff" rx="6" stroke="#c3c6d8" strokeWidth="1.5" x="850" y={m.y} width="125" height="44"/>
                <path d={`M 862 ${m.y+26} A 12 12 0 0 1 882 ${m.y+26}`} fill="none" stroke="#004ccd" strokeWidth="1.8"/>
                <line stroke="#004ccd" strokeWidth="1.8" x1="872" x2="880" y1={m.y+26} y2={m.y+14}/>
                <text fill="#0b1c30" fontSize="11" fontWeight="600" x="892" y={m.y+19}>&lt;{m.z}&gt; = {m.val}</text>
                <text fill={m.color} fontSize="9" fontWeight="600" x="892" y={m.y+33}>Conf. {m.conf}</text>
              </g>
            ))}
          </svg>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-slate-500 pt-1 border-t border-slate-100">
          <span className="flex items-center gap-2 text-slate-600">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            Hover any gate node to stream parameter-shift gradients and bio-marker associations.
          </span>
          <span className="text-emerald-700 font-semibold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Hamiltonian Expectation Converged
          </span>
        </div>
      </div>

      {/* Bottom Dual Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* QASM viewer */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 lg:p-10 shadow-xs flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                <Terminal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">QASM 3.0 Transpiled Output</h3>
                <span className="text-xs font-mono text-slate-500">stdgates.inc • Target: IBM Eagle r3</span>
              </div>
            </div>
            <button onClick={copyQasm}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-xs font-semibold border border-slate-200/80 transition-all">
              <Copy className="w-3.5 h-3.5" />
              {copyLabel}
            </button>
          </div>
          <div className="w-full rounded-2xl bg-slate-950 overflow-hidden shadow-inner border border-slate-800">
            <div className="flex items-center justify-between px-5 py-3 bg-slate-900/90 text-slate-400 font-mono text-xs border-b border-slate-800">
              <span className="text-blue-400 font-semibold">qdx_circuit_run8842.qasm</span>
              <span>AVX-512 Compiled</span>
            </div>
            <pre className="p-6 font-mono text-sm text-slate-200 overflow-x-auto leading-relaxed m-0">
{QASM_CODE.split('\n').map((line, i) => {
  const colored = line
    .replace(/\/\/.*$/g, match => `<span style="color:#64748b">${match}</span>`)
    .replace(/\b(OPENQASM|include|qubit|bit|ry|rz|cx|measure)\b/g, m => `<span style="color:#93c5fd; font-weight:600">${m}</span>`)
    .replace(/"[^"]*"/g, m => `<span style="color:#86efac">${m}</span>`)
    .replace(/\d+\.\d+/g, m => `<span style="color:#fcd34d">${m}</span>`);
  return (
    <div key={i} className="flex gap-4">
      <span className="select-none text-slate-600 text-right w-6 shrink-0 text-xs font-mono">{String(i+1).padStart(2,'0')}</span>
      <span dangerouslySetInnerHTML={{ __html: colored }} />
    </div>
  );
})}
              </pre>
            </div>
          </div>

          {/* Telemetry metrics */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200/80 flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-slate-900">State Purity Metric</span>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-mono text-xs font-semibold border border-emerald-200">Near-Coherent</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-5xl font-bold text-emerald-700 tracking-tight">0.984</span>
                <span className="font-mono text-sm text-slate-500 font-semibold">Tr(ρ²)</span>
              </div>
              <div className="w-full flex flex-col gap-2 pt-2">
                <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
                  <div className="h-full bg-emerald-600 rounded-full transition-all duration-500" style={{ width: '98.4%' }}></div>
                </div>
                <div className="flex justify-between text-xs font-mono text-slate-500 pt-1">
                  <span>Mixed (0.25)</span><span>Threshold (0.95)</span><span>Pure (1.00)</span>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
                Quantum decoherence remains within optimal tolerance limits for multi-qubit gradient evaluation via symmetric parameter-shift.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { title: 'Shot Noise Variance', val: '0.042', sub: 'σ² (8192 shots)', badge: '-14% vs MC', badgeCls: 'text-emerald-700', icon: TrendingDown },
                { title: 'CNOT Gate Error',     val: '0.012', sub: 'ε_cx avg',        badge: 'CR Tuned',     badgeCls: 'text-blue-700',   icon: CheckCircle2 },
                { title: 'Execution Latency',   val: '38.4',  sub: 'ms / epoch',      badge: 'AVX-512 Vec',  badgeCls: 'text-emerald-700', icon: Zap },
                { title: 'Shift Rule Stencil',  val: '2N = 8',sub: 'evals',           badge: 'Analytic Shift', badgeCls: 'text-blue-700',   icon: ArrowLeftRight },
              ].map(({ title, val, sub, badge, badgeCls, icon: Icon }) => (
                <div key={title} className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200/80 flex flex-col gap-2">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-500 font-bold">{title}</span>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-2xl font-bold text-slate-900">{val}</span>
                    <span className="text-xs font-mono text-slate-500">{sub}</span>
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs font-mono font-semibold ${badgeCls} pt-1`}>
                    <Icon className="w-3.5 h-3.5" />
                    <span>{badge}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                  <FlaskConical className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-slate-900">Pathology Consensus Match</span>
                  <span className="text-xs text-slate-500 font-mono">Classifier converged to Benign / Hyperplastic</span>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-mono text-blue-700 font-bold shadow-xs">
                95.5% Agreement
              </span>
            </div>
          </div>
        </div>
      </div>
    );
}
