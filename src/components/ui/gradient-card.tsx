'use me';
'use client';

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const cardVariants = cva(
  "relative flex flex-col justify-between h-full w-full overflow-hidden rounded-2xl p-6 md:p-7 shadow-xl transition-all duration-300 border backdrop-blur-2xl group",
  {
    variants: {
      gradient: {
        orange: "bg-gradient-to-br from-amber-950/40 via-slate-900/80 to-slate-950/90 border-amber-500/30 hover:border-amber-400/60 hover:shadow-[0_15px_40px_rgba(245,158,11,0.15)]",
        gray: "bg-gradient-to-br from-slate-900/90 via-slate-900/80 to-slate-950/90 border-slate-700/50 hover:border-slate-400/60 hover:shadow-[0_15px_40px_rgba(148,163,184,0.15)]",
        purple: "bg-gradient-to-br from-purple-950/40 via-slate-900/80 to-slate-950/90 border-purple-500/30 hover:border-purple-400/60 hover:shadow-[0_15px_40px_rgba(168,85,247,0.15)]",
        green: "bg-gradient-to-br from-emerald-950/40 via-slate-900/80 to-slate-950/90 border-emerald-500/30 hover:border-emerald-400/60 hover:shadow-[0_15px_40px_rgba(52,211,153,0.15)]",
        cyan: "bg-gradient-to-br from-sky-950/40 via-slate-900/80 to-slate-950/90 border-sky-500/30 hover:border-sky-400/60 hover:shadow-[0_15px_40px_rgba(56,189,248,0.15)]",
        rose: "bg-gradient-to-br from-rose-950/40 via-slate-900/80 to-slate-950/90 border-rose-500/30 hover:border-rose-400/60 hover:shadow-[0_15px_40px_rgba(251,113,133,0.15)]",
      },
    },
    defaultVariants: {
      gradient: "cyan",
    },
  }
);

export interface GradientCardProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {
  badgeText: string;
  badgeColor: string;
  title: string;
  description: string;
  ctaText: string;
  ctaHref: string;
  imageUrl?: string;
  icon?: React.ReactNode;
}

const GradientCard = React.forwardRef<HTMLDivElement, GradientCardProps>(
  ({ className, gradient = "cyan", badgeText, badgeColor, title, description, ctaText, ctaHref, icon, onClick, ...props }, ref) => {
    
    const cardAnimation = {
      rest: { scale: 1, y: 0 },
      hover: { scale: 1.025, y: -4 },
    };

    return (
      <motion.div
        variants={cardAnimation}
        initial="rest"
        whileHover="hover"
        animate="rest"
        className="h-full cursor-pointer"
        onClick={onClick}
        ref={ref}
      >
        <div
          className={cn(cardVariants({ gradient }), className)}
          style={{
            boxShadow: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.12)'
          }}
          {...props}
        >
          {/* Ambient Glowing Mesh Background Circle */}
          <div 
            className="absolute -top-12 -right-12 w-44 h-44 rounded-full blur-3xl opacity-25 pointer-events-none transition-opacity duration-300 group-hover:opacity-60"
            style={{ backgroundColor: badgeColor }}
          />

          {/* Card Content */}
          <div className="z-10 flex flex-col h-full justify-between">
            <div>
              {/* Glassmorphic Badge */}
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-slate-950/80 px-3 py-1 text-[11px] font-extrabold text-slate-200 border border-slate-700/60 backdrop-blur-xl w-fit shadow-md">
                <span 
                  className="h-2 w-2 rounded-full animate-pulse" 
                  style={{ backgroundColor: badgeColor, boxShadow: `0 0 8px ${badgeColor}` }}
                />
                {badgeText}
              </div>

              {/* Icon & Title */}
              <div className="flex items-center gap-3 mb-3">
                {icon && (
                  <div 
                    className="p-3 rounded-xl border backdrop-blur-xl shadow-inner transition-transform duration-300 group-hover:scale-110"
                    style={{
                      backgroundColor: `${badgeColor}18`,
                      borderColor: `${badgeColor}50`,
                      color: badgeColor
                    }}
                  >
                    {icon}
                  </div>
                )}
                <h3 className="text-lg font-bold text-slate-100 group-hover:text-white transition-colors">{title}</h3>
              </div>

              {/* Description */}
              <p className="text-xs text-slate-300 leading-relaxed font-normal">{description}</p>
            </div>
            
            {/* Call to Action Link */}
            <a
              href={ctaHref}
              onClick={(e) => {
                if (onClick) {
                  e.preventDefault();
                  onClick(e as any);
                }
              }}
              className="mt-6 inline-flex items-center gap-2 text-xs font-extrabold transition-colors"
              style={{ color: badgeColor }}
            >
              <span>{ctaText}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1.5" />
            </a>
          </div>
        </div>
      </motion.div>
    );
  }
);
GradientCard.displayName = "GradientCard";

export { GradientCard, cardVariants };
