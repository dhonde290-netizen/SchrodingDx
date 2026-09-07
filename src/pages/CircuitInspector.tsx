import React, { useState, useRef } from 'react';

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
    <div className="inline-flex rounded-lg bg-surface-container-low p-space-2xs">
      {options.map(o => (
        <button key={String(o.v)} onClick={() => onChange(o.v)}
          className={`px-space-md py-space-xs rounded-lg font-code-sm text-code-sm transition-all ${
            value === o.v ? 'bg-primary text-on-primary shadow-sm font-semibold' : 'text-on-surface-variant font-medium hover:text-on-surface'
          }`}>
          {o.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col w-full">
      {/* Status anchor */}
      <div className="w-full px-gutter-desktop py-space-md">
        <div className="flex flex-wrap items-center justify-between gap-space-md bg-surface-container-lowest rounded-xl p-space-md shadow-sm">
          <div className="flex flex-wrap items-center gap-space-lg">
            <div className="flex items-center gap-space-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-tertiary animate-pulse"></span>
              <div className="flex flex-col">
                <span className="font-code-sm text-code-sm uppercase tracking-wider text-on-surface-variant font-semibold">Active Engine</span>
                <span className="font-code-base text-code-base font-semibold text-on-surface flex items-center gap-space-xs">
                  pennylane-lightning C++
                  <span className="px-space-xs py-space-2xs rounded bg-surface-container text-primary font-code-sm text-code-sm font-semibold">AVX-512</span>
                </span>
              </div>
            </div>
            <div className="h-8 w-px bg-surface-variant"></div>
            <div className="flex items-center gap-space-md">
              {[
                { label: 'Diagnostic Token', value: 'Case #QDX-8842', cls: 'text-primary' },
                { label: 'Active Qubits',    value: `${qubits} Qubits` },
                { label: 'Circuit Depth',    value: `${depth} Layers` },
                { label: 'State Purity (γ)', value: '0.984', cls: 'text-tertiary' },
              ].map(m => (
                <div key={m.label} className="flex flex-col">
                  <span className="font-code-sm text-code-sm text-on-surface-variant">{m.label}</span>
                  <span className={`font-title-md text-on-surface font-data-metric ${m.cls ?? ''}`}>{m.value}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-space-sm">
            <div className="hidden xl:flex items-center gap-space-xs px-space-sm py-space-xs rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-code-sm font-semibold">
              <span className="material-symbols-outlined text-[16px]">verified</span> Fidelity Validated
            </div>
            <div className="px-space-sm py-space-xs rounded-lg bg-surface-container font-code-sm text-code-sm text-on-surface-variant">Entanglement: Full Ladder</div>
          </div>
        </div>
      </div>

      <div className="w-full px-gutter-desktop pb-space-2xl flex flex-col gap-space-lg">
        {/* Controls Bar */}
        <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-space-md">
          <div className="flex flex-wrap items-center gap-space-lg">
            <div className="flex flex-col gap-space-2xs">
              <label className="font-code-sm text-code-sm uppercase tracking-wider text-on-surface-variant font-semibold">Allocated Qubits</label>
              <ToggleGroup value={qubits} options={[{v:4,label:'4 Qubits'},{v:8,label:'8 Qubits'},{v:12,label:'12 Qubits'}]} onChange={setQubits} />
            </div>
            <div className="flex flex-col gap-space-2xs">
              <label className="font-code-sm text-code-sm uppercase tracking-wider text-on-surface-variant font-semibold">Variational Layers</label>
              <ToggleGroup value={depth} options={[{v:1,label:'1 Layer'},{v:2,label:'2 Layers'},{v:3,label:'3 Layers'}]} onChange={setDepth} />
            </div>
            <div className="flex flex-col gap-space-2xs">
              <label className="font-code-sm text-code-sm uppercase tracking-wider text-on-surface-variant font-semibold">Quantum Feature Map</label>
              <ToggleGroup value={encoding} options={[{v:'ry',label:'Angle Embedding (Ry)'},{v:'zz',label:'ZZ-Feature Map'}]} onChange={setEncoding} />
            </div>
          </div>
          <div className="flex items-center gap-space-sm pt-space-xs lg:pt-0">
            <button onClick={() => {setQubits(4); setDepth(3); setEncoding('ry');}}
              className="flex items-center gap-space-xs px-space-md py-space-sm rounded-lg bg-surface-container-low text-on-surface-variant font-body-md text-body-sm font-medium hover:bg-surface-container hover:text-on-surface transition-all">
              <span className="material-symbols-outlined text-[18px]">restart_alt</span> Reset Parameters
            </button>
            <button onClick={copyQasm}
              className="flex items-center gap-space-xs px-space-md py-space-sm rounded-lg bg-surface-container text-primary font-body-md text-body-sm font-semibold hover:bg-surface-variant transition-all">
              <span className="material-symbols-outlined text-[18px]">code</span> Export QASM 3.0
            </button>
            <button onClick={runSim}
              className="flex items-center gap-space-xs px-space-lg py-space-sm rounded-lg bg-primary text-on-primary font-body-md text-body-sm font-semibold shadow-md hover:bg-surface-tint active:scale-95 transition-all">
              <span className={`material-symbols-outlined text-[18px] ${simState === 'running' ? 'animate-spin' : ''}`}>
                {simState === 'running' ? 'refresh' : simState === 'done' ? 'done' : 'play_arrow'}
              </span>
              {simState === 'running' ? 'Simulating...' : simState === 'done' ? 'Unitary Converged' : 'Run Unitary Simulation'}
            </button>
          </div>
        </div>

        {/* Circuit Canvas */}
        <div className="relative bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-xs">
            <div className="flex items-center gap-space-sm">
              <span className="font-title-md text-title-md text-on-surface">Unitary State Transformation Graph</span>
              <span className="px-space-xs py-space-2xs rounded bg-surface-container text-on-surface-variant font-code-sm text-code-sm">U(θ, ϕ, λ)</span>
            </div>
            <div className="flex items-center gap-space-lg font-code-sm text-code-sm text-on-surface-variant">
              <span className="flex items-center gap-space-xs"><span className="w-2.5 h-2.5 rounded-sm bg-primary"></span> Parameterized Rotation</span>
              <span className="flex items-center gap-space-xs"><span className="w-2.5 h-2.5 rounded-full bg-secondary"></span> Entangling CNOT</span>
              <span className="flex items-center gap-space-xs"><span className="w-2.5 h-2.5 rounded-sm bg-surface-container-highest"></span> Pauli Measurement</span>
            </div>
          </div>

          <div ref={vpRef} className="w-full overflow-x-auto rounded-lg bg-surface-container-low/60 p-space-md relative">
            {/* Flyout */}
            {flyout && (
              <div className="absolute z-30 bg-surface-container-lowest/95 backdrop-blur-md rounded-xl p-space-md shadow-xl max-w-xs text-on-surface pointer-events-none"
                style={{ top: flyoutPos.top, left: flyoutPos.left }}>
                <div className="flex items-center justify-between pb-space-xs">
                  <span className="font-code-sm text-code-sm font-semibold uppercase tracking-wider text-primary">Gate: {flyout.gate}</span>
                  <span className="px-space-xs py-space-2xs rounded bg-surface-container text-on-surface-variant font-code-sm text-code-sm">Wire {flyout.wire}</span>
                </div>
                <div className="space-y-space-xs pt-space-xs font-code-sm text-code-sm">
                  <div className="flex justify-between text-on-surface-variant"><span>Physical Marker:</span><span className="text-on-surface font-medium">{flyout.param}</span></div>
                  <div className="flex justify-between text-on-surface-variant"><span>Rotation Angle θ:</span><span className="text-on-surface font-semibold font-data-metric">{flyout.angle}</span></div>
                  <div className="flex justify-between text-on-surface-variant"><span>Shift Gradient ∂L/∂θ:</span><span className="text-error font-medium">{flyout.gradient}</span></div>
                  <div className="pt-space-xs flex items-center justify-between text-[11px] text-tertiary"><span>Shift Rule Stencil:</span><span className="font-semibold">r = 0.5, s = π/2</span></div>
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
                  <rect fill="url(#gateGrad)" rx="8" x="135" y={g.y} width="100" height="48"/>
                  <text fill="#fff" fontSize="13" fontWeight="600" textAnchor="middle" x="185" y={g.y+22}>{g.label}</text>
                  <text fill="#f3f3ff" fontSize="10" opacity=".85" textAnchor="middle" x="185" y={g.y+37}>{g.sub}</text>
                </g>
              ))}

              {/* CNOT cascade */}
              {[{x:360,y1:90,y2:165},{x:440,y1:165,y2:240},{x:520,y1:240,y2:315}].map((c,i)=>(
                <g key={i}>
                  <line stroke="#49607e" strokeWidth="2.5" x1={c.x} x2={c.x} y1={c.y1} y2={c.y2}/>
                  <circle cx={c.x} cy={c.y1} r="7" fill="#0b1c30"/>
                  <circle cx={c.x} cy={c.y2} r="14" fill="#fff" stroke="#49607e" strokeWidth="2.5"/>
                  <line stroke="#49607e" strokeWidth="2" x1={c.x-12} x2={c.x+12} y1={c.y2} y2={c.y2}/>
                  <line stroke="#49607e" strokeWidth="2" x1={c.x} x2={c.x} y1={c.y2-12} y2={c.y2+12}/>
                </g>
              ))}

              {/* Rz gates */}
              {[
                {key:'rz-q0', y:66, label:'Rz(0.84)', sub:'ϕ₀ = 0.84 rad'},
                {key:'rz-q1', y:141,label:'Rz(1.12)', sub:'ϕ₁ = 1.12 rad'},
                {key:'rz-q2', y:216,label:'Rz(0.45)', sub:'ϕ₂ = 0.45 rad'},
                {key:'rz-q3', y:291,label:'Rz(1.92)', sub:'ϕ₃ = 1.92 rad'},
              ].map(g=>(
                <g key={g.key} className="cursor-pointer" onMouseEnter={e=>showFlyout(g.key,e)}>
                  <rect fill="url(#rzGrad)" rx="8" x="660" y={g.y} width="100" height="48"/>
                  <text fill="#fff" fontSize="13" fontWeight="600" textAnchor="middle" x="710" y={g.y+22}>{g.label}</text>
                  <text fill="#dce9ff" fontSize="10" opacity=".9" textAnchor="middle" x="710" y={g.y+37}>{g.sub}</text>
                </g>
              ))}

              {/* Measurement readouts */}
              {[
                {key:'meas-q0', y:68, z:'Z₀',val:'+0.91',conf:'95.5%',color:'#006444'},
                {key:'meas-q1', y:143,z:'Z₁',val:'+0.86',conf:'91.2%',color:'#006444'},
                {key:'meas-q2', y:218,z:'Z₂',val:'+0.64',conf:'78.4%',color:'#49607e'},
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

          <div className="flex items-center justify-between text-on-surface-variant font-code-sm text-code-sm px-space-xs">
            <span className="flex items-center gap-space-xs">
              <span className="material-symbols-outlined text-[15px] text-primary">info</span>
              Hover any gate node to stream parameter-shift gradients and bio-marker associations.
            </span>
            <span className="text-tertiary font-semibold flex items-center gap-space-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span> Hamiltonian Expectation Converged
            </span>
          </div>
        </div>

        {/* Bottom dual panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
          {/* QASM viewer */}
          <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[20px]">terminal</span>
                <span className="font-title-md text-title-md text-on-surface">QASM 3.0 Transpiled Output</span>
                <span className="px-space-xs py-space-2xs rounded bg-surface-container font-code-sm text-code-sm text-on-surface-variant">stdgates.inc</span>
              </div>
              <button onClick={copyQasm}
                className="flex items-center gap-space-xs px-space-md py-space-xs rounded-lg bg-surface-container-low text-primary font-code-sm text-code-sm font-semibold hover:bg-surface-container transition-all">
                <span className="material-symbols-outlined text-[16px]">content_copy</span>
                {copyLabel}
              </button>
            </div>
            <div className="w-full rounded-lg bg-[#0b1c30] overflow-hidden shadow-inner">
              <div className="flex items-center justify-between px-space-md py-space-xs bg-[#06101c] text-on-surface-variant font-code-sm text-code-sm">
                <span>qdx_circuit_run8842.qasm</span>
                <span>Target: IBM Eagle r3 / C++ Sim</span>
              </div>
              <pre className="p-space-md font-code-base text-code-base text-[#e5eeff] overflow-x-auto leading-relaxed m-0 text-sm">
{QASM_CODE.split('\n').map((line, i) => {
  const colored = line
    .replace(/\/\/.*$/g, match => `<span style="color:#737687">${match}</span>`)
    .replace(/\b(OPENQASM|include|qubit|bit|ry|rz|cx|measure)\b/g, m => `<span style="color:#b4c5ff">${m}</span>`)
    .replace(/"[^"]*"/g, m => `<span style="color:#ccffe3">${m}</span>`)
    .replace(/\d+\.\d+/g, m => `<span style="color:#85f8c4">${m}</span>`);
  return (
    <div key={i} className="flex gap-space-md">
      <span className="select-none text-slate-500 text-right w-6 shrink-0 font-code-sm text-code-sm">{String(i+1).padStart(2,'0')}</span>
      <span dangerouslySetInnerHTML={{ __html: colored }} />
    </div>
  );
})}
              </pre>
            </div>
          </div>

          {/* Telemetry metrics */}
          <div className="lg:col-span-5 flex flex-col gap-space-md">
            <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md">
              <div className="flex items-center justify-between">
                <span className="font-title-md text-title-md text-on-surface">State Purity Metric</span>
                <span className="px-space-sm py-space-2xs rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-code-sm font-semibold">Near-Coherent</span>
              </div>
              <div className="flex items-baseline gap-space-sm">
                <span className="font-data-metric text-display-lg text-tertiary tracking-tight">0.984</span>
                <span className="font-code-base text-code-base text-on-surface-variant font-medium">Tr(ρ²)</span>
              </div>
              <div className="w-full flex flex-col gap-space-xs">
                <div className="w-full h-3 bg-surface-container-low rounded-full overflow-hidden">
                  <div className="h-full bg-tertiary rounded-full" style={{ width: '98.4%' }}></div>
                </div>
                <div className="flex justify-between font-code-sm text-code-sm text-on-surface-variant">
                  <span>Mixed (0.25)</span><span>Purity Threshold (0.95)</span><span>Pure State (1.00)</span>
                </div>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Quantum decoherence remains within acceptable tolerance limits for multi-qubit gradient evaluation via symmetric parameter-shift.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-space-md">
              {[
                { title: 'Shot Noise Variance', val: '0.042', sub: 'σ² (8192 shots)', badge: '-14% vs classical Monte Carlo', badgeCls: 'text-tertiary', icon: 'trending_down' },
                { title: 'CNOT Gate Error',     val: '0.012', sub: 'ε_cx avg',        badge: 'Cross-Resonance Tuned',        badgeCls: 'text-primary',  icon: 'check_circle' },
                { title: 'Execution Latency',   val: '38.4',  sub: 'ms / epoch',      badge: 'AVX-512 Vectorized',           badgeCls: 'text-tertiary', icon: 'bolt' },
                { title: 'Shift Rule Stencil',  val: '2N = 8',sub: 'evals',           badge: 'Exact Analytic Shift',         badgeCls: 'text-primary',  icon: 'swap_horiz' },
              ].map(m => (
                <div key={m.title} className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex flex-col gap-space-xs">
                  <span className="font-code-sm text-code-sm uppercase tracking-wider text-on-surface-variant font-semibold">{m.title}</span>
                  <div className="flex items-baseline gap-space-xs">
                    <span className="font-data-metric text-data-metric text-on-surface">{m.val}</span>
                    <span className="font-code-sm text-code-sm text-on-surface-variant">{m.sub}</span>
                  </div>
                  <div className={`flex items-center gap-space-xs font-code-sm text-code-sm ${m.badgeCls}`}>
                    <span className="material-symbols-outlined text-[15px]">{m.icon}</span>
                    <span>{m.badge}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-surface-container-low rounded-xl p-space-md flex items-center justify-between gap-space-md">
              <div className="flex items-center gap-space-sm">
                <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[20px]">science</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-body-md text-body-sm font-semibold text-on-surface">Pathology Consensus Match</span>
                  <span className="font-code-sm text-code-sm text-on-surface-variant">Malignancy classifier converged to Benign / Hyperplastic</span>
                </div>
              </div>
              <span className="px-space-sm py-space-xs rounded-lg bg-surface-container font-code-sm text-code-sm text-primary font-semibold">95.5% Agreement</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
