import React from 'react';
import { X, CheckCircle2, AlertCircle, Award } from 'lucide-react';
import { MatchResult } from '../../types/index.js';

interface MatchScoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  match: MatchResult | null;
}

export const MatchScoreModal: React.FC<MatchScoreModalProps> = ({ isOpen, onClose, match }) => {
  if (!isOpen || !match) return null;

  const subScores = match.subScores;

  const factors = [
    { name: 'Crop Compatibility', weight: '30%', score: subScores.cropScorePct, desc: 'Exact crop match' },
    { name: 'Variety Match', weight: '15%', score: subScores.varietyScorePct, desc: 'Subtype / Variety conformity' },
    { name: 'Grade & Quality', weight: '20%', score: subScores.gradeScorePct, desc: 'Grade A / FAQ specifications' },
    { name: 'Quantity Fit', weight: '15%', score: subScores.quantityScorePct, desc: 'Within buyer min-max range' },
    { name: 'Geographic Distance', weight: '10%', score: subScores.distanceScorePct, desc: `${match.distanceKm} km road distance` },
    { name: 'Price Alignment', weight: '10%', score: subScores.priceScorePct, desc: 'Asking price vs buyer ceiling' }
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-150">
        <div className="px-5 py-4 bg-agri-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-300" />
            <h3 className="text-sm font-bold">Deterministic Match Breakdown</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-4 bg-agri-50 rounded-2xl border border-agri-200 flex items-center justify-between">
            <div>
              <span className="text-xs text-agri-800 font-semibold uppercase">Total Compatibility</span>
              <div className="text-2xl font-extrabold text-agri-950 mt-0.5">{match.matchScorePct}%</div>
            </div>
            <span className="px-3 py-1 bg-agri-900 text-white text-xs font-bold rounded-full">
              {match.matchScorePct >= 80 ? 'High Compatibility' : 'Moderate Match'}
            </span>
          </div>

          <div className="space-y-2.5">
            <span className="text-xs font-bold text-slate-900">Score Weight Breakdown</span>
            {factors.map((f, i) => (
              <div key={i} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    {f.name} <span className="text-[10px] text-slate-400 font-normal">({f.weight})</span>
                  </div>
                  <div className="text-[11px] text-slate-500">{f.desc}</div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-agri-900">{f.score}%</span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-slate-100 rounded-xl text-[11px] text-slate-600 border border-slate-200">
            <p className="font-semibold text-slate-800 mb-0.5">Mathematical Proof</p>
            <p className="font-mono text-[10px] text-slate-500 leading-relaxed">{match.formulaExplanation}</p>
          </div>

          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-agri-900 text-white text-xs font-bold shadow-sm hover:bg-agri-800"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
};
