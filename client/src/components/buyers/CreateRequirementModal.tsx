import React, { useState } from 'react';
import { X, Building2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.js';
import { useDemo } from '../../contexts/DemoContext.js';
import { LocationSelect } from '../common/LocationSelect.js';

interface CreateRequirementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRequirementCreated: () => void;
}

export const CreateRequirementModal: React.FC<CreateRequirementModalProps> = ({
  isOpen,
  onClose,
  onRequirementCreated
}) => {
  const { currentUser } = useAuth();
  const { isDemoMode } = useDemo();

  const [commodity, setCommodity] = useState('Onion');
  const [variety, setVariety] = useState('Garwa (Red Onion)');
  const [minQuantity, setMinQuantity] = useState<number>(30);
  const [maxQuantity, setMaxQuantity] = useState<number>(150);
  const [gradeRequired, setGradeRequired] = useState('Grade A (FAQ)');
  const [maxPrice, setMaxPrice] = useState<number>(2850);
  const [deliveryDistrict, setDeliveryDistrict] = useState(currentUser?.profile?.district || 'Nashik');
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [paymentTerms, setPaymentTerms] = useState('100% RTGS within 24 hours of weighbridge receipt');
  const [logisticsBy, setLogisticsBy] = useState<'BUYER' | 'SELLER'>('BUYER');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/buyers/requirements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyer_id: currentUser?.id || 'usr_buyer_01',
          commodity,
          variety,
          min_quantity: minQuantity,
          max_quantity: maxQuantity,
          grade_required: gradeRequired,
          max_price_per_quintal: maxPrice,
          delivery_district: deliveryDistrict,
          delivery_deadline: deadline,
          payment_terms: paymentTerms,
          logistics_by: logisticsBy,
          is_demo: isDemoMode
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create requirement');
      }

      onRequirementCreated();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error posting requirement');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-150">
        <div className="px-6 py-4 bg-agri-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-300" />
            <h3 className="text-base font-bold">Post Verified Buying Requirement</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Commodity *</label>
              <select
                value={commodity}
                onChange={e => setCommodity(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="Onion">Onion (कांदा)</option>
                <option value="Tomato">Tomato (टोमॅटो)</option>
                <option value="Soyabean">Soyabean (सोयाबीन)</option>
                <option value="Cotton">Cotton (कापूस)</option>
                <option value="Wheat">Wheat (गहू)</option>
                <option value="Pomegranate">Pomegranate (डाळिंब)</option>
                <option value="Grapes">Grapes (द्राक्षे)</option>
                <option value="Gram">Gram (हरभरा)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Required Variety *</label>
              <input
                type="text"
                value={variety}
                onChange={e => setVariety(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Min Qty (q) *</label>
              <input
                type="number"
                value={minQuantity}
                onChange={e => setMinQuantity(Math.max(1, parseFloat(e.target.value) || 1))}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Max Qty (q) *</label>
              <input
                type="number"
                value={maxQuantity}
                onChange={e => setMaxQuantity(Math.max(minQuantity, parseFloat(e.target.value) || minQuantity))}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Grade Required *</label>
              <select
                value={gradeRequired}
                onChange={e => setGradeRequired(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="Grade A (FAQ)">Grade A (FAQ)</option>
                <option value="Grade A+ (Export Quality)">Grade A+ (Export)</option>
                <option value="Grade B (Medium)">Grade B (Medium)</option>
                <option value="Any Standard FAQ">Any Standard FAQ</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Max Target Price (₹ / quintal) *</label>
              <input
                type="number"
                value={maxPrice}
                onChange={e => setMaxPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-agri-900"
                required
              />
            </div>

            <LocationSelect
              label="Delivery District *"
              value={deliveryDistrict}
              onChange={(newDist) => setDeliveryDistrict(newDist)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Deadline *</label>
              <input
                type="date"
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Logistics Responsibility *</label>
              <select
                value={logisticsBy}
                onChange={e => setLogisticsBy(e.target.value as 'BUYER' | 'SELLER')}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="BUYER">Buyer Arranges Pickup (Farmgate)</option>
                <option value="SELLER">Seller Delivers to Warehouse</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Settlement Terms *</label>
            <input
              type="text"
              value={paymentTerms}
              onChange={e => setPaymentTerms(e.target.value)}
              placeholder="e.g. 100% RTGS within 24h of weighbridge slip"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-agri-900 hover:bg-agri-800 text-white shadow-md shadow-agri-900/20 transition-all disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Post Requirement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
