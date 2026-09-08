import React, { createContext, useContext, useState, useEffect } from 'react';

export type ClinicalSpecialty = 'oncology' | 'cardio' | 'neuro';

export interface SpecialtyConfig {
  id: ClinicalSpecialty;
  name: string;
  subTitle: string;
  clinicalDomain: string;
  description: string;
  benchmarkId: string;
  benchmarkName: string;
  patientUuid: string;
  featureTag: string;
  theme: {
    name: string;
    primaryHex: string;
    accentTailwind: string;
    activeBorder: string;
    activeRing: string;
    activeBgGradient: string;
    activeBadge: string;
    iconBg: string;
    appBackground: string;
    ambientGlow: string;
    sliderAccent: string;
    buttonActive: string;
    tabAccent: string;
  };
  metrics: {
    label1: string;
    unit1: string;
    val1: number;
    min1: number;
    max1: number;
    step1: number;
    norm1: string;

    label2: string;
    unit2: string;
    val2: number;
    min2: number;
    max2: number;
    step2: number;
    norm2: string;

    label3: string;
    unit3: string;
    val3: number;
    min3: number;
    max3: number;
    step3: number;
    norm3: string;

    label4: string;
    unit4: string;
    val4: number;
    min4: number;
    max4: number;
    step4: number;
    norm4: string;

    label5: string;
    unit5: string;
    val5: number;
    min5: number;
    max5: number;
    step5: number;
    norm5: string;
  };
  consensus: {
    riskMetricName: string;
    initialRisk: string;
    quantumConfidence: string;
    ensembleConfidence: string;
    statusLabel: string;
    clinicalVerdict: string;
    verdictDescription: string;
    purity: string;
    pauli: string;
    ansatz: string;
    qecCodeDistance: string;
    logicalErrorRate: string;
    quantumAdvantage: string;
    quantumAuc: string;
    classicalAuc: string;
    coherenceTime: string;
    stateFidelity: string;
    shotCount: string;
    circuitDepth: string;
    enclaveHash: string;
    operatingThreshold: string;
    confidenceMetricName: string;
    confidenceStatus: string;
  };
  crispr: {
    targetGene: string;
    exon: string;
    targetTitle: string;
    pamSequence: string;
    grnaSequence: string;
    hdrEfficiency: string;
    nhejDisruption: string;
    therapeuticAction: string;
    repairDonutPct: number;
    fidelity: string;
  };
}

export interface GlobalConfig {
  specialties: Record<ClinicalSpecialty, SpecialtyConfig>;
  pipelineNodesSpec: any[];
  gateData: Record<string, any>;
  qasmCode: string;
  modeAllocations: Record<string, any>;
}

const DX_BASE = import.meta.env.VITE_API_URL || '';

interface SpecialtyContextType {
  specialty: ClinicalSpecialty;
  setSpecialty: (specialty: ClinicalSpecialty) => void;
  config: SpecialtyConfig | null;
  globalConfig: GlobalConfig | null;
  isDataFed: boolean;
  setIsDataFed: (fed: boolean) => void;
  activeDataStream: string | null;
  setActiveDataStream: (stream: string | null) => void;
  feedDataStream: (streamName: string, explicitTrack?: ClinicalSpecialty) => void;
  clearDataStream: () => void;
}

const SpecialtyContext = createContext<SpecialtyContextType | undefined>(undefined);

export function SpecialtyProvider({ children }: { children: React.ReactNode }) {
  const [specialty, setSpecialty] = useState<ClinicalSpecialty>('oncology');
  const [isDataFed, setIsDataFed] = useState<boolean>(false);
  const [activeDataStream, setActiveDataStream] = useState<string | null>(null);
  
  const [globalConfig, setGlobalConfig] = useState<GlobalConfig | null>(null);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${DX_BASE}/api/frontend-config`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch config');
        return res.json();
      })
      .then((data: GlobalConfig) => {
        setGlobalConfig(data);
        setIsLoadingConfig(false);
      })
      .catch((err) => {
        console.error('Config fetch error:', err);
        setConfigError(err.message);
        setIsLoadingConfig(false);
      });
  }, []);

  const config = globalConfig ? globalConfig.specialties[specialty] : null;

  const feedDataStream = (streamName: string, explicitTrack?: ClinicalSpecialty) => {
    let detected: ClinicalSpecialty = explicitTrack || 'oncology';
    if (!explicitTrack) {
      const lower = streamName.toLowerCase();
      if (lower.includes('cardio') || lower.includes('mit-bih') || lower.includes('ecg') || lower.includes('holter') || lower.includes('troponin') || lower.includes('st-elevation') || lower.includes('arrhythmia') || lower.includes('qrs')) {
        detected = 'cardio';
      } else if (lower.includes('neuro') || lower.includes('chb-mit') || lower.includes('eeg') || lower.includes('epilept') || lower.includes('synaptic') || lower.includes('spike') || lower.includes('coherence')) {
        detected = 'neuro';
      } else {
        detected = 'oncology';
      }
    }
    setSpecialty(detected);
    setActiveDataStream(streamName);
    setIsDataFed(true);
  };

  const clearDataStream = () => {
    setIsDataFed(false);
    setActiveDataStream(null);
  };

  useEffect(() => {
    if (config) {
      document.documentElement.style.setProperty('--app-accent-color', config.theme.primaryHex);
      document.documentElement.style.setProperty('--app-ambient-glow', config.theme.ambientGlow);
    }
  }, [specialty, config]);

  if (isLoadingConfig) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin"></div>
        <div className="text-slate-400 font-mono text-sm">Initializing Quantum Configuration...</div>
      </div>
    );
  }

  if (configError || !globalConfig || !config) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 p-4 text-center">
        <div className="text-rose-500 font-mono text-lg">Configuration Error</div>
        <div className="text-slate-400 font-mono text-sm max-w-md">{configError || 'Failed to load configuration.'}</div>
        <button onClick={() => window.location.reload()} className="px-4 py-2 bg-slate-800 text-white rounded hover:bg-slate-700 font-mono text-sm mt-4">
          Retry
        </button>
      </div>
    );
  }

  return (
    <SpecialtyContext.Provider
      value={{
        specialty,
        setSpecialty,
        config,
        globalConfig,
        isDataFed,
        setIsDataFed,
        activeDataStream,
        setActiveDataStream,
        feedDataStream,
        clearDataStream,
      }}
    >
      {children}
    </SpecialtyContext.Provider>
  );
}

export function useSpecialty() {
  const context = useContext(SpecialtyContext);
  if (!context) {
    throw new Error('useSpecialty must be used within a SpecialtyProvider');
  }
  return context as SpecialtyContextType & { config: SpecialtyConfig; globalConfig: GlobalConfig };
}
