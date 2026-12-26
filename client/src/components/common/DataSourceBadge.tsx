import React, { useState } from 'react';
import { ExternalLink, Info, CheckCircle2, AlertTriangle, HelpCircle, Database } from 'lucide-react';

interface DataSourceBadgeProps {
  status?: 'LIVE' | 'STALE' | 'UNAVAILABLE' | string;
  sourceName?: string;
  sourceUrl?: string;
  arrivalDate?: string;
  retrievedAt?: string;
  isDemo?: boolean | number;
  isCalculated?: boolean;
  className?: string;
}

export const DataSourceBadge: React.FC<DataSourceBadgeProps> = ({
  status = 'LIVE',
  sourceName = 'data.gov.in (Agmarknet)',
  sourceUrl = 'https://data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070',
  arrivalDate,
  retrievedAt,
  isDemo = false,
  isCalculated = false,
  className = ''
}) => {
  const [showInfo, setShowInfo] = useState(false);

  if (isDemo) {
    return (
      <div className="relative inline-block">
        <span 
          onClick={() => setShowInfo(!showInfo)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300 cursor-pointer shadow-sm ${className}`}
          title="This is an isolated demo record for platform evaluation"
        >
          <AlertTriangle className="w-3 h-3 text-amber-700" />
          <span>DEMO DATA</span>
          <Info className="w-2.5 h-2.5 opacity-70" />
        </span>
        {showInfo && (
          <div className="absolute z-50 left-0 mt-1.5 w-64 p-3 bg-white rounded-lg shadow-xl border border-amber-200 text-xs text-slate-700">
            <p className="font-semibold text-amber-900 mb-1">Demo Mode Record</p>
            <p className="text-slate-600">This record is tagged with <code className="bg-amber-50 px-1 py-0.5 rounded text-amber-800">is_demo = 1</code> and isolated from live official production datasets.</p>
          </div>
        )}
      </div>
    );
  }

  if (isCalculated) {
    return (
      <div className="relative inline-block">
        <span 
          onClick={() => setShowInfo(!showInfo)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-900 border border-emerald-300 cursor-pointer shadow-sm ${className}`}
        >
          <Database className="w-3 h-3 text-emerald-700" />
          <span>CALCULATED ESTIMATE</span>
          <Info className="w-2.5 h-2.5 opacity-70" />
        </span>
        {showInfo && (
          <div className="absolute z-50 left-0 mt-1.5 w-72 p-3 bg-white rounded-lg shadow-xl border border-emerald-200 text-xs text-slate-700">
            <p className="font-semibold text-emerald-900 mb-1">Calculated Estimate</p>
            <p className="text-slate-600 mb-2">Derived transparently from official market quotes minus road logistics, storage, and handling costs.</p>
            <p className="text-[11px] text-slate-500 italic">Not an official guaranteed selling price.</p>
          </div>
        )}
      </div>
    );
  }

  if (status === 'UNAVAILABLE') {
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-800 border border-rose-200 ${className}`}>
        <AlertTriangle className="w-3 h-3 text-rose-600" />
        <span>DATA UNAVAILABLE</span>
      </span>
    );
  }

  const isStale = status === 'STALE';

  return (
    <div className="relative inline-block">
      <button 
        type="button"
        onClick={() => setShowInfo(!showInfo)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer shadow-sm transition-all ${
          isStale 
            ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100' 
            : 'bg-emerald-50 text-emerald-900 border border-emerald-300 hover:bg-emerald-100'
        } ${className}`}
      >
        {isStale ? (
          <AlertTriangle className="w-3 h-3 text-amber-600" />
        ) : (
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
        )}
        <span>{isStale ? 'STALE DATA' : 'LIVE OFFICIAL'}</span>
        <span className="text-[10px] text-slate-500 font-normal">({sourceName.split(' ')[0]})</span>
        <Info className="w-2.5 h-2.5 text-slate-400" />
      </button>

      {showInfo && (
        <div className="absolute z-50 left-0 mt-1.5 w-80 p-3.5 bg-white rounded-xl shadow-2xl border border-slate-200 text-xs text-slate-700">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
            <span className="font-semibold text-slate-900">Data Provenance Details</span>
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${isStale ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
              {status}
            </span>
          </div>

          <div className="space-y-1.5">
            <div>
              <span className="text-slate-500 font-medium">Source:</span>{' '}
              <span className="font-semibold text-slate-800">{sourceName}</span>
            </div>
            {arrivalDate && (
              <div>
                <span className="text-slate-500 font-medium">Official Date:</span>{' '}
                <span className="text-slate-800">{arrivalDate}</span>
              </div>
            )}
            {retrievedAt && (
              <div>
                <span className="text-slate-500 font-medium">Retrieved at:</span>{' '}
                <span className="text-slate-800">{new Date(retrievedAt).toLocaleString('en-IN')}</span>
              </div>
            )}
          </div>

          {sourceUrl && (
            <div className="mt-3 pt-2 border-t border-slate-100">
              <a 
                href={sourceUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-medium hover:underline"
              >
                <span>View Official Source Portal</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
