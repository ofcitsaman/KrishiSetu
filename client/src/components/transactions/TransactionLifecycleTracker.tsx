import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  Truck, 
  DollarSign, 
  ShieldAlert, 
  PackageCheck, 
  ArrowRight,
  Receipt,
  FileText,
  AlertTriangle
} from 'lucide-react';
import { Transaction, TransactionStatus } from '../../types/index.js';
import { useAuth } from '../../contexts/AuthContext.js';
import { DataSourceBadge } from '../common/DataSourceBadge.js';

interface TransactionLifecycleTrackerProps {
  transaction: Transaction;
  onTransactionUpdated: () => void;
  onOpenGrievanceModal: (txn: Transaction) => void;
}

const STAGES: Array<{ key: TransactionStatus; label: string; icon: any }> = [
  { key: 'ACCEPTED', label: 'Offer Accepted', icon: CheckCircle2 },
  { key: 'LOGISTICS_PENDING', label: 'Logistics Ready', icon: Truck },
  { key: 'DISPATCHED', label: 'Produce Dispatched', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered at Mandi/Hub', icon: PackageCheck },
  { key: 'PAYMENT_PENDING', label: 'Weighbridge & Invoice', icon: Receipt },
  { key: 'PAID', label: 'Payment Settled', icon: DollarSign },
  { key: 'COMPLETED', label: 'Deal Completed', icon: ShieldAlert },
];

export const TransactionLifecycleTracker: React.FC<TransactionLifecycleTrackerProps> = ({
  transaction,
  onTransactionUpdated,
  onOpenGrievanceModal
}) => {
  const { currentUser } = useAuth();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentRef, setPaymentRef] = useState('');
  const [updating, setUpdating] = useState(false);

  const getCurrentStepIndex = () => {
    const idx = STAGES.findIndex(s => s.key === transaction.status);
    if (transaction.status === 'PAID') return 5;
    if (transaction.status === 'COMPLETED') return 6;
    return idx !== -1 ? idx : 1;
  };

  const currentIdx = getCurrentStepIndex();

  const handleNextState = async (nextState: TransactionStatus) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/transactions/${transaction.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newStatus: nextState,
          actorId: currentUser?.id || 'usr_farmer_01',
          actorName: currentUser?.name || 'Authorized User',
          notes: `Status advanced to ${nextState}`
        })
      });
      const data = await res.json();
      if (data.success) {
        onTransactionUpdated();
      }
    } catch (err) {
      console.error('Error updating transaction status:', err);
    } finally {
      setUpdating(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const res = await fetch(`/api/transactions/${transaction.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentReference: paymentRef || `RTGS-MH-${Date.now().toString().slice(-8)}`,
          actorId: currentUser?.id || 'usr_buyer_01',
          actorName: currentUser?.name || 'Authorized Buyer',
          paymentStatus: 'PAID'
        })
      });
      const data = await res.json();
      if (data.success) {
        setShowPaymentModal(false);
        onTransactionUpdated();
      }
    } catch (err) {
      console.error('Error recording payment:', err);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-6">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-slate-900">{transaction.transaction_code}</span>
            <DataSourceBadge isDemo={transaction.is_demo === 1} />
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
              transaction.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
              transaction.status === 'DISPUTED' ? 'bg-rose-100 text-rose-800' : 'bg-agri-100 text-agri-900'
            }`}>
              {transaction.status}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            <strong>{transaction.commodity} ({transaction.variety})</strong> • {transaction.quantity_quintals} quintals @ ₹{transaction.agreed_price_per_quintal}/q
          </p>
        </div>

        <div className="text-right">
          <div className="text-xl font-extrabold text-agri-900">
            ₹{transaction.gross_amount.toLocaleString('en-IN')}
          </div>
          <span className="text-xs text-slate-500">
            Net Realisation: <strong>₹{transaction.net_realisation.toLocaleString('en-IN')}</strong>
          </span>
        </div>
      </div>

      {/* 11-Step Progress Stepper */}
      <div className="py-2">
        <div className="hidden sm:flex items-center justify-between relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-slate-100 -z-0" />
          <div 
            className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-agri-900 transition-all duration-300 -z-0" 
            style={{ width: `${(currentIdx / (STAGES.length - 1)) * 100}%` }}
          />

          {STAGES.map((s, idx) => {
            const isCompleted = idx <= currentIdx;
            const isCurrent = idx === currentIdx;
            return (
              <div key={s.key} className="flex flex-col items-center relative z-10 bg-white px-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  isCompleted 
                    ? 'bg-agri-900 text-white shadow-md shadow-agri-900/20' 
                    : 'bg-slate-100 text-slate-400 border border-slate-200'
                }`}>
                  {idx + 1}
                </div>
                <span className={`text-[10px] mt-1.5 font-semibold text-center max-w-[80px] leading-tight ${
                  isCurrent ? 'text-agri-950 font-bold' : isCompleted ? 'text-agri-800' : 'text-slate-400'
                }`}>
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transaction Control Buttons */}
      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-700">
          <span>Buyer: <strong>{transaction.buyer_company_name}</strong></span>
          <span className="mx-2">•</span>
          <span>Seller: <strong>{transaction.seller_name}</strong></span>
          {transaction.payment_reference && (
            <div className="text-[11px] text-emerald-700 font-semibold mt-1">
              Payment Reference: {transaction.payment_reference} ({transaction.payment_status})
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {transaction.status === 'ACCEPTED' && (
            <button
              onClick={() => handleNextState('LOGISTICS_PENDING')}
              disabled={updating}
              className="px-3 py-1.5 bg-agri-900 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-agri-800"
            >
              Confirm Logistics
            </button>
          )}

          {transaction.status === 'LOGISTICS_PENDING' && (
            <button
              onClick={() => handleNextState('DISPATCHED')}
              disabled={updating}
              className="px-3 py-1.5 bg-agri-900 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-agri-800"
            >
              Mark Dispatched
            </button>
          )}

          {transaction.status === 'DISPATCHED' && (
            <button
              onClick={() => handleNextState('DELIVERED')}
              disabled={updating}
              className="px-3 py-1.5 bg-agri-900 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-agri-800"
            >
              Confirm Delivery
            </button>
          )}

          {transaction.status === 'DELIVERED' && transaction.payment_status !== 'PAID' && (
            <button
              onClick={() => setShowPaymentModal(true)}
              className="px-3 py-1.5 bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-emerald-800 flex items-center gap-1"
            >
              <DollarSign className="w-3.5 h-3.5" />
              Record Payment
            </button>
          )}

          {transaction.payment_status === 'PAID' && transaction.status !== 'COMPLETED' && (
            <button
              onClick={() => handleNextState('COMPLETED')}
              disabled={updating}
              className="px-3 py-1.5 bg-agri-900 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-agri-800"
            >
              Complete Deal
            </button>
          )}

          <button
            onClick={() => onOpenGrievanceModal(transaction)}
            className="px-3 py-1.5 bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold rounded-xl flex items-center gap-1"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            Raise Grievance
          </button>
        </div>
      </div>

      {/* Immutable Event Audit Log */}
      <div>
        <h4 className="text-xs font-bold text-slate-900 mb-2 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          Immutable Audit Log Events
        </h4>
        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
          {transaction.events && transaction.events.length > 0 ? (
            transaction.events.map(ev => (
              <div key={ev.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-800">{ev.event_type}</span>
                  <span className="text-slate-500 text-[11px] ml-2">by {ev.actor_name}</span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {new Date(ev.timestamp).toLocaleString('en-IN')}
                </span>
              </div>
            ))
          ) : (
            <div className="text-xs text-slate-400 italic">No events recorded yet.</div>
          )}
        </div>
      </div>

      {/* Payment Recording Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Record Payment Settlement</h3>
            <p className="text-xs text-slate-600">
              Enter official bank / RTGS / e-NAM payment reference number for ₹{transaction.gross_amount.toLocaleString('en-IN')}.
            </p>
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <input
                type="text"
                value={paymentRef}
                onChange={e => setPaymentRef(e.target.value)}
                placeholder="e.g. RTGS-SBIN-20260823-9901"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono font-medium"
                required
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-4 py-1.5 text-xs font-bold bg-agri-900 text-white rounded-xl shadow-sm"
                >
                  {updating ? 'Saving...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
