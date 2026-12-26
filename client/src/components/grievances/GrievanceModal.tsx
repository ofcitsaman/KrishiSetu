import React, { useState } from 'react';
import { X, AlertTriangle, FileText, Send } from 'lucide-react';
import { Transaction } from '../../types/index.js';
import { useAuth } from '../../contexts/AuthContext.js';

interface GrievanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  onGrievanceFiled: () => void;
}

export const GrievanceModal: React.FC<GrievanceModalProps> = ({
  isOpen,
  onClose,
  transaction,
  onGrievanceFiled
}) => {
  const { currentUser } = useAuth();
  const [disputeType, setDisputeType] = useState<string>('PAYMENT_DISPUTE');
  const [description, setDescription] = useState('');
  const [evidenceNotes, setEvidenceNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !transaction) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/grievances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transaction_id: transaction.id,
          raised_by_id: currentUser?.id || 'usr_farmer_01',
          raised_by_role: currentUser?.role || 'farmer',
          dispute_type: disputeType,
          description,
          evidence_notes: evidenceNotes,
          is_demo: transaction.is_demo === 1
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to file grievance');
      }

      onGrievanceFiled();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-150">
        <div className="px-6 py-4 bg-rose-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-300" />
            <h3 className="text-sm font-bold">Raise Grievance / Dispute</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-rose-300 hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium">
              {error}
            </div>
          )}

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700">
            <span className="font-semibold">Transaction:</span> {transaction.transaction_code} • {transaction.commodity} ({transaction.quantity_quintals} q)
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Dispute Category *</label>
            <select
              value={disputeType}
              onChange={e => setDisputeType(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
            >
              <option value="PAYMENT_DISPUTE">Payment Delay / Non-Payment</option>
              <option value="QUALITY_DISPUTE">Quality / Grade Discrepancy</option>
              <option value="QUANTITY_DISPUTE">Weighbridge / Quantity Discrepancy</option>
              <option value="DELAYED_DELIVERY">Delayed Delivery / Transit Issue</option>
              <option value="TRANSPORT_ISSUE">Transport / Logistics Dispute</option>
              <option value="OTHER">Other Dispute</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description of Issue *</label>
            <textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="State what went wrong with full factual detail..."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Evidence / Reference Notes</label>
            <textarea
              rows={2}
              value={evidenceNotes}
              onChange={e => setEvidenceNotes(e.target.value)}
              placeholder="Weighbridge slip no., dispatch challan, photo notes, etc."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold bg-rose-800 hover:bg-rose-900 text-white rounded-xl shadow-md shadow-rose-900/20"
            >
              {submitting ? 'Filing...' : 'Submit Grievance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
