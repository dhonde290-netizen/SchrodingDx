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

export const SPECIALTIES: Record<ClinicalSpecialty, SpecialtyConfig> = {
  oncology: {
    id: 'oncology',
    name: 'Oncology',
    subTitle: 'Breast & Lung Malignancy',
    clinicalDomain: 'Cytology & Nuclear Atypia',
    description: 'Nuclear morphometry, fine-needle aspirate cellular atypia, and epistasis modeling.',
    benchmarkId: 'WDBC-MALIGNANT-9042',
    benchmarkName: 'WDBC Malignant PT-9042',
    patientUuid: '9042-MAL-BREAST',
    featureTag: '5 Cytological Invariants',
    theme: {
      name: 'Quantum Sapphire',
      primaryHex: '#2563eb',
      accentTailwind: 'text-blue-600',
      activeBorder: 'border-blue-500 shadow-md shadow-blue-500/10',
      activeRing: 'ring-2 ring-blue-500/30',
      activeBgGradient: 'bg-gradient-to-br from-blue-50/90 via-white to-sky-50/40',
      activeBadge: 'bg-blue-600 text-white',
      iconBg: 'bg-blue-600 text-white shadow-md shadow-blue-500/25',
      appBackground: 'bg-gradient-to-b from-blue-50/70 via-[#f8faff] to-[#f2f6fc]',
      ambientGlow: 'rgba(37, 99, 235, 0.08)',
      sliderAccent: '#2563eb',
      buttonActive: 'bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/25',
      tabAccent: 'border-blue-500 text-blue-700',
    },
    metrics: {
      label1: 'Mean Nuclear Radius',
      unit1: 'μm',
      val1: 17.99,
      min1: 6.0,
      max1: 30.0,
      step1: 0.01,
      norm1: 'z-score: +2.18σ (98th percentile)',

      label2: 'Concave Points Worst',
      unit2: 'contour count',
      val2: 0.1471,
      min2: 0.0,
      max2: 0.25,
      step2: 0.001,
      norm2: 'z-score: +2.42σ (High irregular indentation)',

      label3: 'Mean Nuclear Area',
      unit3: 'μm²',
      val3: 1001.0,
      min3: 140.0,
      max3: 2500.0,
      step3: 1.0,
      norm3: 'z-score: +2.04σ (Hypertrophic chromatin expansion)',

      label4: 'Mean Texture Index',
      unit4: 'grayscale std-dev',
      val4: 20.38,
      min4: 9.0,
      max4: 40.0,
      step4: 0.01,
      norm4: 'z-score: +1.64σ (Hyperchromatic heterogeneity)',

      label5: 'Mean Smoothness Index',
      unit5: 'radial variance',
      val5: 0.1184,
      min5: 0.05,
      max5: 0.17,
      step5: 0.0001,
      norm5: 'z-score: +1.88σ (Desmoplastic stroma variance)',
    },
    consensus: {
      riskMetricName: 'Posterior Malignancy Risk',
      initialRisk: '94.8%',
      quantumConfidence: '0.992',
      ensembleConfidence: '98.6%',
      statusLabel: 'CRITICAL',
      clinicalVerdict: 'Malignant Topology',
      verdictDescription: 'High epistatic variance and severe nuclear atypia consistent with invasive carcinoma.',
      purity: '0.984',
      pauli: '0.957',
      ansatz: 'CZ-Ring',
      qecCodeDistance: '0.942',
      logicalErrorRate: '0.812',
      quantumAdvantage: '+16.1% Δ-ROC',
      quantumAuc: '94.2%',
      classicalAuc: '78.1%',
      coherenceTime: '98.4 μs',
      stateFidelity: '99.82%',
      shotCount: '8,192',
      circuitDepth: '48',
      enclaveHash: '#qdx-e902',
      operatingThreshold: 'Operating Threshold: 40.0% Diagnostic Cutoff',
      confidenceMetricName: 'VQC Confidence Interval',
      confidenceStatus: 'HIGH CERTAINTY',
    },
    crispr: {
      targetGene: 'BRCA1',
      exon: 'Exon 11',
      targetTitle: 'BRCA1-Exon11 (c.181T>G Epistatic Locus)',
      pamSequence: 'NGG (AGG at +28bp)',
      grnaSequence: 'ATCGTAGCATGCTAGCATGC',
      hdrEfficiency: '78.4% (Cas9-HF1)',
      nhejDisruption: '8.2% (Off-target <0.02%)',
      therapeuticAction: 'Homology-directed repair template for pathogenic missense restoration.',
      repairDonutPct: 72,
      fidelity: '99.4%',
    },
  },
  cardio: {
    id: 'cardio',
    name: 'Cardiovascular',
    subTitle: 'Coronary & Arrhythmia',
    clinicalDomain: 'Hemodynamics & Holter ECG',
    description: '12-Lead Holter ST-elevation dispersion, ventricular ectopy, and arterial compliance.',
    benchmarkId: 'MIT-BIH-ARRHYTHMIA-4019',
    benchmarkName: 'MIT-BIH Arrhythmia PT-4019',
    patientUuid: '4019-ARRHYTHMIA-VENTRICULAR',
    featureTag: '12-Lead ECG Waveforms',
    theme: {
      name: 'Vital Crimson',
      primaryHex: '#e11d48',
      accentTailwind: 'text-rose-600',
      activeBorder: 'border-rose-500 shadow-md shadow-rose-500/10',
      activeRing: 'ring-2 ring-rose-500/30',
      activeBgGradient: 'bg-gradient-to-br from-rose-50/90 via-white to-red-50/40',
      activeBadge: 'bg-rose-600 text-white',
      iconBg: 'bg-rose-600 text-white shadow-md shadow-rose-500/25',
      appBackground: 'bg-gradient-to-b from-rose-50/75 via-[#fff8f9] to-[#faf3f5]',
      ambientGlow: 'rgba(225, 29, 72, 0.08)',
      sliderAccent: '#e11d48',
      buttonActive: 'bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/25',
      tabAccent: 'border-rose-500 text-rose-700',
    },
    metrics: {
      label1: 'ST-Segment Elevation (V2-V4)',
      unit1: 'mm',
      val1: 2.84,
      min1: 0.0,
      max1: 6.0,
      step1: 0.01,
      norm1: 'z-score: +2.85σ (Acute anterior STEMI profile)',

      label2: 'QRS Dispersion Interval',
      unit2: 'ms',
      val2: 118.4,
      min2: 40.0,
      max2: 180.0,
      step2: 0.5,
      norm2: 'z-score: +2.10σ (Severe intraventricular conduction delay)',

      label3: 'Arterial Compliance Index',
      unit3: 'dyn·s/cm⁵',
      val3: 842.0,
      min3: 300.0,
      max3: 1600.0,
      step3: 1.0,
      norm3: 'z-score: -1.95σ (Elevated peripheral vascular resistance)',

      label4: 'Cardiac High-Sens Troponin T',
      unit4: 'ng/mL',
      val4: 0.48,
      min4: 0.01,
      max4: 2.5,
      step4: 0.01,
      norm4: 'z-score: +3.20σ (Active myocardial ischemia necrosis)',

      label5: 'Heart Rate Variability LF/HF Ratio',
      unit5: 'ratio',
      val5: 3.82,
      min5: 0.5,
      max5: 6.0,
      step5: 0.01,
      norm5: 'z-score: +2.34σ (High sympathetic tone dominance)',
    },
    consensus: {
      riskMetricName: 'Ventricular Arrhythmia Risk',
      initialRisk: '89.4%',
      quantumConfidence: '0.931',
      ensembleConfidence: '94.8%',
      statusLabel: 'CRITICAL ARREST RISK',
      clinicalVerdict: 'Acute Coronary Stenosis & Ectopy',
      verdictDescription: 'Quantum Tensor Network indicates elevated bifurcation instability in the left anterior descending (LAD) perfusion zone.',
      purity: '0.912',
      pauli: '0.884',
      ansatz: 'QAOA-Hybrid',
      qecCodeDistance: '0.895',
      logicalErrorRate: '0.742',
      quantumAdvantage: '+12.3% Δ-ROC',
      quantumAuc: '92.1%',
      classicalAuc: '79.8%',
      coherenceTime: '97.2 μs',
      stateFidelity: '99.78%',
      shotCount: '4,096',
      circuitDepth: '42',
      enclaveHash: '#qdx-c821',
      operatingThreshold: 'Operating Threshold: 35.0% Risk Cutoff',
      confidenceMetricName: 'VQC Confidence Interval',
      confidenceStatus: 'HIGH CERTAINTY',
    },
    crispr: {
      targetGene: 'PCSK9',
      exon: 'Exon 1',
      targetTitle: 'PCSK9-Exon1 (c.679X Loss-of-Function Insertion)',
      pamSequence: 'CCN (NGG target at +14bp)',
      grnaSequence: 'CGGTACTGGTCAGCATCCAG',
      hdrEfficiency: '84.1% (Base-Editor BE4)',
      nhejDisruption: '4.6% (Off-target <0.01%)',
      therapeuticAction: 'Adenine Base Editing silencing to prevent LDL receptor degradation and stabilize coronary plaque.',
      repairDonutPct: 84,
      fidelity: '98.6%',
    },
  },
  neuro: {
    id: 'neuro',
    name: 'Neurology',
    subTitle: 'Epileptiform & Synaptic',
    clinicalDomain: 'Spectral EEG & Neural Spike Trains',
    description: '64-Channel micro-state spectral coherence, cortical spike trains, and seizure onset prediction.',
    benchmarkId: 'CHB-MIT-EPILEPTIFORM-8102',
    benchmarkName: 'CHB-MIT Epileptiform PT-8102',
    patientUuid: '8102-CHB-EPILEPTIFORM',
    featureTag: '64-Ch Spectral Spikes',
    theme: {
      name: 'Electric Amethyst',
      primaryHex: '#7c3aed',
      accentTailwind: 'text-purple-600',
      activeBorder: 'border-purple-500 shadow-md shadow-purple-500/10',
      activeRing: 'ring-2 ring-purple-500/30',
      activeBgGradient: 'bg-gradient-to-br from-purple-50/90 via-white to-violet-50/40',
      activeBadge: 'bg-purple-600 text-white',
      iconBg: 'bg-purple-600 text-white shadow-md shadow-purple-500/25',
      appBackground: 'bg-gradient-to-b from-purple-50/75 via-[#faf8ff] to-[#f4f1fa]',
      ambientGlow: 'rgba(124, 58, 237, 0.08)',
      sliderAccent: '#7c3aed',
      buttonActive: 'bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-600/25',
      tabAccent: 'border-purple-500 text-purple-700',
    },
    metrics: {
      label1: 'Delta/Theta Band Spectral Power',
      unit1: 'μV²',
      val1: 14.28,
      min1: 2.0,
      max1: 25.0,
      step1: 0.01,
      norm1: 'z-score: +2.64σ (Slowing background rhythm)',

      label2: 'Cortical Spike Synchrony Index',
      unit2: 'phase-locking value',
      val2: 0.864,
      min2: 0.1,
      max2: 1.0,
      step2: 0.001,
      norm2: 'z-score: +3.05σ (Paroxysmal hypersynchronous burst)',

      label3: 'Spectral Edge Frequency (SEF95)',
      unit3: 'Hz',
      val3: 890.0,
      min3: 200.0,
      max3: 1500.0,
      step3: 1.0,
      norm3: 'z-score: -1.82σ (Suppressed high-frequency power spectrum)',

      label4: 'Frontotemporal Phase Dispersion',
      unit4: 'radians',
      val4: 0.742,
      min4: 0.05,
      max4: 1.5,
      step4: 0.001,
      norm4: 'z-score: +2.18σ (Ictal onset propagation zone)',

      label5: 'Micro-State Class D Duration',
      unit5: 'ms',
      val5: 116.4,
      min5: 40.0,
      max5: 180.0,
      step5: 0.1,
      norm5: 'z-score: +2.55σ (Prolonged fronto-central quasi-stable state)',
    },
    consensus: {
      riskMetricName: 'Focal Seizure Propensity',
      initialRisk: '91.2%',
      quantumConfidence: '0.954',
      ensembleConfidence: '95.6%',
      statusLabel: 'HIGH ICTAL PROBABILITY',
      clinicalVerdict: 'Mesial Temporal Paroxysm Impending',
      verdictDescription: 'Entangled phase-shift kernels detect impending hypersynchronous epileptiform recruitment within 120 seconds.',
      purity: '0.975',
      pauli: '0.932',
      ansatz: 'VQE-Ent',
      qecCodeDistance: '0.938',
      logicalErrorRate: '0.795',
      quantumAdvantage: '+18.4% Δ-ROC',
      quantumAuc: '95.5%',
      classicalAuc: '77.1%',
      coherenceTime: '99.1 μs',
      stateFidelity: '99.88%',
      shotCount: '16,384',
      circuitDepth: '56',
      enclaveHash: '#qdx-n105',
      operatingThreshold: 'Operating Threshold: 45.0% Severity Cutoff',
      confidenceMetricName: 'VQC Confidence Interval',
      confidenceStatus: 'HIGH CERTAINTY',
    },
    crispr: {
      targetGene: 'SCN1A',
      exon: 'Exon 26',
      targetTitle: 'SCN1A-Exon26 (Sodium Channel Nav1.1 Rescue)',
      pamSequence: 'NGG (Target at intron 25 junction)',
      grnaSequence: 'TACGGCATTGCAATGCCGTA',
      hdrEfficiency: '79.2% (TANGO ASO Target)',
      nhejDisruption: '3.4% (Off-target <0.01%)',
      therapeuticAction: 'Targeted splice-switching oligonucleotide / dCas9 activation to restore interneuron Nav1.1 haploinsufficiency.',
      repairDonutPct: 79,
      fidelity: '99.1%',
    },
  },
};

interface SpecialtyContextType {
  specialty: ClinicalSpecialty;
  setSpecialty: (specialty: ClinicalSpecialty) => void;
  config: SpecialtyConfig;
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

  const config = SPECIALTIES[specialty];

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
    document.documentElement.style.setProperty('--app-accent-color', config.theme.primaryHex);
    document.documentElement.style.setProperty('--app-ambient-glow', config.theme.ambientGlow);
  }, [specialty, config]);

  return (
    <SpecialtyContext.Provider
      value={{
        specialty,
        setSpecialty,
        config,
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
  return context;
}
