'use me';
'use client';

import React from 'react';
import { GradientCard } from "@/components/ui/gradient-card";
import { Dna, Target, Cpu, FileText, Activity, Database } from "lucide-react";

interface GradientCardDemoProps {
  onLaunch3D?: () => void;
  onAnalyze?: () => void;
}

export const cardData = [
  {
    badgeText: "SpCas9 / SaCas9 / Cas12a",
    badgeColor: "#38BDF8", // Soft Cyan
    title: "gRNA Design Engine",
    description: "High-throughput protospacer selection with live GC% content, Pol III TT-motif warnings, and PAM site mapping.",
    ctaText: "Configure Sequence Parameters",
    ctaHref: "#paramForm",
    gradient: "cyan" as const,
    icon: <Dna className="w-5 h-5" />,
    targetId: "paramForm"
  },
  {
    badgeText: "MIT & CFD Scoring",
    badgeColor: "#34D399", // Emerald Green
    title: "Off-Target Predictor",
    description: "Genome-wide off-target mismatch matrices using MIT, CFD, Doench '16 (Azimuth), and Moreno-Mateos algorithms.",
    ctaText: "View Off-Target Rankings",
    ctaHref: "#guide-table",
    gradient: "green" as const,
    icon: <Target className="w-5 h-5" />,
    targetId: "guide-table"
  },
  {
    badgeText: "Snapdragon X Elite Accelerated",
    badgeColor: "#A78BFA", // Lavender Violet
    title: "3D Double Helix Viewer",
    description: "Real-time 3D rendering of Cas9-gRNA-DNA cleavage complexes using WebGPU & WebGL fallback.",
    ctaText: "Launch 3D Visualizer",
    ctaHref: "#visualizer-section",
    gradient: "purple" as const,
    icon: <Cpu className="w-5 h-5" />,
    targetId: "visualizer-section"
  },
  {
    badgeText: "PX459 & lentiCRISPRv2",
    badgeColor: "#F59E0B", // Amber Gold
    title: "Vector & PCR Primers",
    description: "Automatic generation of 5'-CACC overhang cloning oligos and PCR screening primers for target loci validation.",
    ctaText: "Generate Oligo Primers",
    ctaHref: "#primers",
    gradient: "orange" as const,
    icon: <FileText className="w-5 h-5" />,
    targetId: "guide-table"
  },
  {
    badgeText: "Lindel Frameshift Algorithm",
    badgeColor: "#F87171", // Soft Rose
    title: "Frameshift Repair Analytics",
    description: "Predict micro-homology indels and out-of-frame deletion frequencies after double-strand breaks to maximize knock-out efficiency.",
    ctaText: "Explore Indel Scores",
    ctaHref: "#guide-table",
    gradient: "rose" as const,
    icon: <Activity className="w-5 h-5" />,
    targetId: "guide-table"
  },
  {
    badgeText: "1000 Genomes & ClinVar",
    badgeColor: "#818CF8", // Indigo Sapphire
    title: "Genomic Variant Overlay",
    description: "Cross-reference target loci against human population SNPs, ClinVar pathogenic mutations, and allele frequency data.",
    ctaText: "Overlay Variant DB",
    ctaHref: "#paramForm",
    gradient: "cyan" as const,
    icon: <Database className="w-5 h-5" />,
    targetId: "paramForm"
  },
];

const GradientCardDemo: React.FC<GradientCardDemoProps> = ({ onLaunch3D, onAnalyze }) => {
  const handleCardClick = (targetId: string, href: string) => {
    if (targetId === 'visualizer-section' && onLaunch3D) {
      onLaunch3D();
      return;
    }
    if (targetId === 'paramForm' && onAnalyze) {
      onAnalyze();
      return;
    }
    const element = document.getElementById(targetId) || document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full my-4">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            🧬 Integrated Bioinformatics Suite
          </h2>
          <p className="text-xs text-slate-400">Select any platform module to analyze target sequence coordinates</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {cardData.map((card, index) => (
          <GradientCard
            key={index}
            badgeText={card.badgeText}
            badgeColor={card.badgeColor}
            title={card.title}
            description={card.description}
            ctaText={card.ctaText}
            ctaHref={card.ctaHref}
            gradient={card.gradient}
            icon={card.icon}
            onClick={() => handleCardClick(card.targetId, card.ctaHref)}
          />
        ))}
      </div>
    </div>
  );
};

export default GradientCardDemo;
