import React from 'react';
import { AlertCircle, HelpCircle, Inbox, RefreshCw } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  type?: 'UNAVAILABLE' | 'EMPTY' | 'INFO';
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  type = 'EMPTY',
  actionLabel,
  onAction,
  icon
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-slate-200 shadow-sm max-w-lg mx-auto my-6">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3.5 ${
        type === 'UNAVAILABLE' ? 'bg-amber-50 text-amber-600' : 'bg-agri-50 text-agri-700'
      }`}>
        {icon ? icon : type === 'UNAVAILABLE' ? <AlertCircle className="w-6 h-6" /> : <Inbox className="w-6 h-6" />}
      </div>
      <h3 className="text-base font-bold text-slate-900 mb-1">{title}</h3>
      <p className="text-xs text-slate-600 max-w-md leading-relaxed mb-4">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-agri-900 hover:bg-agri-800 text-white text-xs font-semibold shadow-sm transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
};
