'use me';
'use client';

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const cardVariants = cva(
  "relative flex flex-col justify-between h-full w-full overflow-hidden rounded-2xl p-6 md:p-7 shadow-lg transition-all duration-300 border backdrop-blur-xl group",
  {
    variants: {
      gradient: {
        orange: "bg-gradient-to-br from-amber-950/40 via-slate-900/90 to-slate-950 border-amber-500/30 hover:border-amber-400/60 hover:shadow-amber-500/10",
        gray: "bg-gradient-to-br from-slate-900/90 via-slate-900/80 to-slate-950 border-slate-700/50 hover:border-slate-500/80 hover:shadow-slate-500/10",
        purple: "bg-gradient-to-br from-purple-950/40 via-slate-900/90 to-slate-950 border-purple-500/30 hover:border-purple-400/60 hover:shadow-purple-500/10",
        green: "bg-gradient-to-br from-emerald-950/40 via-slate-900/90 to-slate-950 border-emerald-500/30 hover:border-emerald-400/60 hover:shadow-emerald-500/10",
        cyan: "bg-gradient-to-br from-sky-950/40 via-slate-900/90 to-slate-950 border-sky-500/30 hover:border-sky-400/60 hover:shadow-sky-500/10",
        rose: "bg-gradient-to-br from-rose-950/40 via-slate-900/90 to-slate-950 border-rose-500/30 hover:border-rose-400/60 hover:shadow-rose-500/10",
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
          {...props}
        >
          {/* Ambient Glowing Mesh Background Circle */}
          <div 
            className="absolute -top-10 -right-10 w-36 h-36 rounded-full blur-2xl opacity-30 pointer-events-none transition-opacity duration-300 group-hover:opacity-60"
            style={{ backgroundColor: badgeColor }}
          />

          {/* Card Content */}
          <div className="z-10 flex flex-col h-full justify-between">
            <div>
              {/* Badge */}
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-slate-900/90 px-3 py-1 text-[11px] font-bold text-slate-200 border border-slate-700/60 backdrop-blur-md w-fit shadow-sm">
                <span 
                  className="h-2 w-2 rounded-full animate-pulse" 
                  style={{ backgroundColor: badgeColor }}
                />
                {badgeText}
              </div>

              {/* Icon & Title */}
              <div className="flex items-center gap-3 mb-3">
                {icon && (
                  <div 
                    className="p-2.5 rounded-xl border backdrop-blur-md transition-transform duration-300 group-hover:scale-110"
                    style={{
                      backgroundColor: `${badgeColor}15`,
                      borderColor: `${badgeColor}40`,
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
              className="mt-6 inline-flex items-center gap-2 text-xs font-bold transition-colors"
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
