import React from 'react';
import { Info } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  provenanceNote?: string;
  icon?: React.ReactNode;
  trend?: string;
  variant?: 'default' | 'primary' | 'amber' | 'soil';
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  provenanceNote,
  icon,
  trend,
  variant = 'default',
  className = ''
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return 'bg-gradient-to-br from-agri-900 to-agri-950 text-white border-agri-800 shadow-md shadow-agri-950/10';
      case 'amber':
        return 'bg-gradient-to-br from-amber-50 to-amber-100/50 text-slate-900 border-amber-200';
      case 'soil':
        return 'bg-gradient-to-br from-soil-50 to-soil-100/50 text-slate-900 border-soil-200';
      default:
        return 'bg-white text-slate-900 border-slate-200 shadow-sm';
    }
  };

  const isPrimary = variant === 'primary';

  return (
    <div className={`p-4 sm:p-5 rounded-2xl border transition-all ${getVariantStyles()} ${className}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-xs font-semibold uppercase tracking-wider ${isPrimary ? 'text-emerald-300' : 'text-slate-500'}`}>
            {title}
          </p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-xl sm:text-2xl font-bold tracking-tight">{value}</span>
            {trend && (
              <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                {trend}
              </span>
            )}
          </div>
          {subtitle && (
            <p className={`text-xs mt-1 font-medium ${isPrimary ? 'text-slate-300' : 'text-slate-600'}`}>
              {subtitle}
            </p>
          )}
        </div>
        {icon && (
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
            isPrimary ? 'bg-white/10 text-emerald-300' : 'bg-agri-50 text-agri-800'
          }`}>
            {icon}
          </div>
        )}
      </div>

      {provenanceNote && (
        <div className={`mt-3 pt-2 border-t flex items-center gap-1.5 text-[10px] ${
          isPrimary ? 'border-white/10 text-slate-400' : 'border-slate-100 text-slate-400'
        }`}>
          <Info className="w-3 h-3 flex-shrink-0" />
          <span className="truncate">{provenanceNote}</span>
        </div>
      )}
    </div>
  );
};
