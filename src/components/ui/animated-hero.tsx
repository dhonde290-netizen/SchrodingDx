'use me';
'use client';

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MoveRight, Dna, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeroProps {
  onLaunch3D?: () => void;
  onAnalyze?: () => void;
}

function Hero({ onLaunch3D, onAnalyze }: HeroProps) {
  const [titleNumber, setTitleNumber] = useState(0);
  const titles = useMemo(
    () => ["precise", "intelligent", "predictive", "targeted", "scalable"],
    []
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (titleNumber === titles.length - 1) {
        setTitleNumber(0);
      } else {
        setTitleNumber(titleNumber + 1);
      }
    }, 2000);
    return () => clearTimeout(timeoutId);
  }, [titleNumber, titles]);

  return (
    <div className="w-full">
      <div className="container mx-auto">
        <div className="flex gap-8 py-14 lg:py-20 items-center justify-center flex-col">
          <div>
            <Button variant="secondary" size="sm" className="gap-2 bg-cyan-950/40 border border-cyan-400/40 text-cyan-300 hover:bg-cyan-900/40">
              <Sparkles className="w-4 h-4 text-cyan-400" /> Explore CRISPR v2.0 Platform <MoveRight className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex gap-4 flex-col">
            <h1 className="text-4xl md:text-6xl max-w-3xl tracking-tighter text-center font-bold">
              <span className="text-[var(--text-main)]">Next-Gen Gene Editing is</span>
              <span className="relative flex w-full justify-center overflow-hidden text-center md:pb-4 md:pt-1">
                &nbsp;
                {titles.map((title, index) => (
                  <motion.span
                    key={index}
                    className="absolute font-extrabold bg-gradient-to-r from-cyan-400 via-emerald-400 to-purple-400 bg-clip-text text-transparent"
                    initial={{ opacity: 0, y: "-100" }}
                    transition={{ type: "spring", stiffness: 50 }}
                    animate={
                      titleNumber === index
                        ? {
                            y: 0,
                            opacity: 1,
                          }
                        : {
                            y: titleNumber > index ? -150 : 150,
                            opacity: 0,
                          }
                    }
                  >
                    {title}
                  </motion.span>
                ))}
              </span>
            </h1>

            <p className="text-base md:text-lg leading-relaxed tracking-tight text-[var(--text-muted)] max-w-2xl text-center">
              Accelerate gRNA design, off-target cleavage scoring, and micro-homology repair predictions. Powered by PyTorch models, LangGraph AI agents, and WebGPU 3D biomolecular acceleration.
            </p>
          </div>
          <div className="flex flex-row gap-3">
            <Button
              onClick={onLaunch3D}
              size="lg"
              className="gap-2 border-cyan-500/40 text-cyan-400 hover:bg-cyan-950/40 cursor-pointer"
              variant="outline"
            >
              <Dna className="w-4 h-4 text-cyan-400" /> Launch 3D Visualizer
            </Button>
            <Button
              onClick={onAnalyze}
              size="lg"
              className="gap-2 bg-cyan-400 text-slate-950 font-bold hover:bg-cyan-300 cursor-pointer"
            >
              Analyze Target Sequence <MoveRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export { Hero };
