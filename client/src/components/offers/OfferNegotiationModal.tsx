import React, { useState } from 'react';
import { X, Handshake, ArrowRight, Check, Ban, Clock, MessageSquare } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.js';
import { Offer } from '../../types/index.js';

interface OfferNegotiationModalProps {
  isOpen: boolean;
  onClose: () => void;
  offer: Offer | null;
  onOfferUpdated: () => void;
}

export const OfferNegotiationModal: React.FC<OfferNegotiationModalProps> = ({
  isOpen,
  onClose,
  offer,
  onOfferUpdated
}) => {
  const { currentUser } = useAuth();
  const [showCounterInput, setShowCounterInput] = useState(false);
  const [counterPrice, setCounterPrice] = useState<number>(offer?.offered_price_per_quintal || 2800);
  const [counterNotes, setCounterNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !offer) return null;

  const isMyTurn = offer.last_counter_by !== currentUser?.id && offer.status !== 'ACCEPTED' && offer.status !== 'REJECTED';
  const isSeller = currentUser?.id === offer.seller_id;

  const handleCounter = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/offers/${offer.id}/counter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actor_id: currentUser?.id || 'usr_farmer_01',
          actor_name: currentUser?.name || 'Party',
          actor_role: currentUser?.role || 'farmer',
          proposed_price: counterPrice,
          notes: counterNotes
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to submit counter-offer');
      onOfferUpdated();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccept = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/offers/${offer.id}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actor_id: currentUser?.id || 'usr_farmer_01',
          actor_name: currentUser?.name || 'Party',
          actor_role: currentUser?.role || 'farmer'
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to accept offer');
      onOfferUpdated();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/offers/${offer.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actor_id: currentUser?.id || 'usr_farmer_01',
          actor_name: currentUser?.name || 'Party',
          actor_role: currentUser?.role || 'farmer',
          reason: 'Offer terms declined by counterparty'
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to reject offer');
      onOfferUpdated();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-150">
        <div className="px-6 py-4 bg-agri-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Handshake className="w-5 h-5 text-emerald-300" />
            <div>
              <h3 className="text-sm font-bold">Offer Negotiation ({offer.offer_code})</h3>
              <p className="text-[11px] text-slate-300">{offer.commodity} • {offer.quantity_quintals} quintals</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium">
              {error}
            </div>
          )}

          {/* Current Terms */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs text-slate-500 font-semibold uppercase">Current Offered Price</span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                offer.status === 'ACCEPTED' ? 'bg-emerald-100 text-emerald-800' :
                offer.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {offer.status}
              </span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900">
              ₹{offer.offered_price_per_quintal.toLocaleString('en-IN')}{' '}
              <span className="text-xs font-normal text-slate-500">/ quintal</span>
            </div>
            <div className="text-xs text-slate-600 font-medium mt-1">
              Total Deal Value: ₹{(offer.offered_price_per_quintal * offer.quantity_quintals).toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-200">
              <span className="font-semibold text-slate-700">Payment Terms:</span> {offer.payment_terms}
            </div>
          </div>

          {/* Negotiation Timeline */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 mb-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Negotiation Audit History
            </h4>
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {offer.history && offer.history.length > 0 ? (
                offer.history.map(h => (
                  <div key={h.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                    <div className="flex justify-between items-center text-slate-700 font-medium">
                      <span><strong>{h.actor_name}</strong> ({h.actor_role})</span>
                      <span className="text-slate-900 font-bold">₹{h.proposed_price}/q</span>
                    </div>
                    {h.notes && <p className="text-[11px] text-slate-500 mt-1 italic">"{h.notes}"</p>}
                    <span className="text-[10px] text-slate-400 block mt-1">
                      {new Date(h.created_at).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400 italic">No previous counter-offers</div>
              )}
            </div>
          </div>

          {/* Counter Offer Input Box */}
          {showCounterInput && (
            <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-3">
              <label className="block text-xs font-bold text-emerald-950">Your Counter-Price (₹ / quintal)</label>
              <input
                type="number"
                value={counterPrice}
                onChange={e => setCounterPrice(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs font-bold bg-white border border-emerald-300 rounded-xl"
              />
              <textarea
                rows={2}
                value={counterNotes}
                onChange={e => setCounterNotes(e.target.value)}
                placeholder="Add optional negotiation notes..."
                className="w-full px-3 py-2 text-xs bg-white border border-emerald-300 rounded-xl"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCounterInput(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCounter}
                  disabled={submitting}
                  className="px-4 py-1.5 text-xs font-bold bg-emerald-800 text-white rounded-xl shadow-sm"
                >
                  {submitting ? 'Sending...' : 'Submit Counter-Offer'}
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {!showCounterInput && offer.status !== 'ACCEPTED' && offer.status !== 'REJECTED' && (
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleReject}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold transition-all"
              >
                Reject Offer
              </button>
              <button
                type="button"
                onClick={() => setShowCounterInput(true)}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl border border-agri-200 text-agri-900 hover:bg-agri-50 text-xs font-bold transition-all"
              >
                Counter-Offer
              </button>
              <button
                type="button"
                onClick={handleAccept}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-agri-900 text-white hover:bg-agri-800 text-xs font-bold shadow-md shadow-agri-900/20 transition-all"
              >
                Accept & Finalize
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
