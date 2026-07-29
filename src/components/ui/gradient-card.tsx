import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const cardVariants = cva(
  "relative flex flex-col justify-between h-full w-full overflow-hidden rounded-2xl p-6 md:p-8 shadow-sm transition-shadow duration-300 hover:shadow-lg border border-slate-700/30",
  {
    variants: {
      gradient: {
        orange: "bg-gradient-to-br from-amber-500/10 via-orange-500/10 to-amber-900/20 text-slate-100",
        gray: "bg-gradient-to-br from-slate-800/80 via-slate-900/90 to-slate-950 text-slate-100",
        purple: "bg-gradient-to-br from-purple-900/20 via-indigo-900/30 to-slate-950 text-slate-100",
        green: "bg-gradient-to-br from-emerald-900/20 via-teal-900/30 to-slate-950 text-slate-100",
      },
    },
    defaultVariants: {
      gradient: "gray",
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
  imageUrl: string;
  icon?: React.ReactNode;
}

const GradientCard = React.forwardRef<HTMLDivElement, GradientCardProps>(
  ({ className, gradient, badgeText, badgeColor, title, description, ctaText, ctaHref, imageUrl, icon, onClick, ...props }, ref) => {
    
    const cardAnimation = {
      rest: { scale: 1, y: 0 },
      hover: { scale: 1.02, y: -4 },
    };

    const imageAnimation = {
      rest: { scale: 1, rotate: 0 },
      hover: { scale: 1.08, rotate: 3 },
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
          {/* Background graphic */}
          <motion.img
            src={imageUrl}
            alt={`${title} background graphic`}
            variants={imageAnimation}
            transition={{ type: "spring", stiffness: 400, damping: 15 }}
            className="absolute -right-1/6 -bottom-1/6 w-2/3 opacity-30 pointer-events-none"
          />

          {/* Card Content */}
          <div className="z-10 flex flex-col h-full">
            {/* Badge */}
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold text-slate-200 border border-slate-700/60 backdrop-blur-md w-fit shadow-sm">
              <span 
                className="h-2 w-2 rounded-full animate-pulse" 
                style={{ backgroundColor: badgeColor }}
              />
              {badgeText}
            </div>

            {/* Title and Description */}
            <div className="flex-grow">
              <div className="flex items-center gap-3 mb-2">
                {icon && <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700/60 text-sky-400">{icon}</div>}
                <h3 className="text-xl font-bold text-slate-100">{title}</h3>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm">{description}</p>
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
              className="group mt-6 inline-flex items-center gap-2 text-xs font-bold text-sky-400 hover:text-sky-300 transition-colors"
            >
              {ctaText}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      </motion.div>
    );
  }
);
GradientCard.displayName = "GradientCard";

export { GradientCard, cardVariants };
