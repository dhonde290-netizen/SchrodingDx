'use client';

import React, { useState } from 'react';
import { FaqAccordion } from "@/components/ui/faq-chat-accordion";
import { MessageSquare, X, Bot, Sparkles } from "lucide-react";

const crisprFaqData = [
  {
    answer: "The MIT Specificity Score (Hsu et al. 2013) measures the uniqueness of a 20bp guide in the genome from 0-100. Scores >= 70 indicate high specificity with minimal off-target risks.",
    icon: "🧬",
    iconPosition: "right" as const,
    id: 1,
    question: "How is the MIT Specificity Score calculated?",
  },
  {
    answer: "SpCas9 requires a 5'-NGG PAM motif adjacent to your 20bp protospacer. SaCas9 uses 5'-NNGRRT, and Cas12a (Cpf1) uses a 5'-TTTV motif.",
    icon: "⚡",
    iconPosition: "left" as const,
    id: 2,
    question: "Which PAM motif should I select?",
  },
  {
    answer: "Click the 'Primers' button next to any guide in the candidate table to generate forward and reverse BbsI/BsmBI cloning oligos for vector insertion (PX459 / lentiCRISPRv2) as well as PCR screening primers.",
    id: 3,
    question: "How do I generate PCR & vector cloning primers?",
  },
  {
    answer: "WebGPU leverages native GPU pipelines (such as Snapdragon X Elite hardware acceleration) for 3D biomolecular structure rendering, automatically falling back to WebGL 2.0 on other devices.",
    icon: "💻",
    iconPosition: "right" as const,
    id: 4,
    question: "What is WebGPU 3D acceleration?",
  },
  {
    answer: "You can click 'Export XLS / FASTA' at the top header to download complete guide rankings, off-target alignment hits, and primer pairs in Excel or FASTA format.",
    id: 5,
    question: "Can I export my guide RNA results to Excel?",
  },
];

export function FloatingChatAccordion() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Floating Chat Panel */}
      {isOpen && (
        <div className="mb-4 w-[380px] max-w-[calc(100vw-32px)] glass-panel overflow-hidden shadow-2xl border border-cyan-500/30 rounded-2xl bg-slate-900/95 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div className="flex items-center justify-between px-4 py-3 border-b border-cyan-500/20 bg-slate-950/80">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/30 text-cyan-400">
                <Bot className="size-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                  CRISPR AI Assistant <Sparkles className="size-3.5 text-cyan-400" />
                </h3>
                <p className="text-[11px] text-slate-400">Live Assistant & FAQ System</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Accordion FAQ content */}
          <div className="max-h-[420px] overflow-y-auto p-2">
            <FaqAccordion
              data={crisprFaqData}
              timestamp="CRISPR Assistant • Online 24/7"
              questionClassName="bg-slate-800/80 hover:bg-cyan-950/40 text-slate-100 text-xs border border-slate-700/50"
              answerClassName="bg-cyan-950/90 text-cyan-200 border border-cyan-500/30 text-xs shadow-lg"
            />
          </div>
        </div>
      )}

      {/* Bottom Right Floating Chat Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-bold shadow-lg shadow-cyan-500/30 hover:scale-105 active:scale-95 transition-all duration-200"
      >
        {isOpen ? (
          <>
            <X className="size-5" />
            <span>Close FAQ Chat</span>
          </>
        ) : (
          <>
            <MessageSquare className="size-5" />
            <span>CRISPR FAQ Chat</span>
          </>
        )}
      </button>
    </div>
  );
}

export default FloatingChatAccordion;
