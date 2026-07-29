'use client';

import { Hero } from "@/components/ui/animated-hero";

interface HeroDemoProps {
  onLaunch3D?: () => void;
  onAnalyze?: () => void;
}

function HeroDemo({ onLaunch3D, onAnalyze }: HeroDemoProps) {
  return (
    <div className="block">
      <Hero onLaunch3D={onLaunch3D} onAnalyze={onAnalyze} />
    </div>
  );
}

export { HeroDemo };
