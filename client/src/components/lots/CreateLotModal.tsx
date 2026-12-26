import React, { useState } from 'react';
import { X, Sprout, Check, ShieldCheck, Warehouse, DollarSign } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.js';
import { useDemo } from '../../contexts/DemoContext.js';
import { LocationSelect } from '../common/LocationSelect.js';

interface CreateLotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLotCreated: () => void;
}

export const CreateLotModal: React.FC<CreateLotModalProps> = ({ isOpen, onClose, onLotCreated }) => {
  const { currentUser } = useAuth();
  const { isDemoMode } = useDemo();

  const [commodity, setCommodity] = useState('Onion');
  const [variety, setVariety] = useState('Garwa (Red Onion)');
  const [quantityQuintals, setQuantityQuintals] = useState<number>(50);
  const [grade, setGrade] = useState('Grade A (FAQ)');
  const [moisturePct, setMoisturePct] = useState<number>(11.5);
  const [storageAvailable, setStorageAvailable] = useState(false);
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().split('T')[0]);
  const [availableFrom, setAvailableFrom] = useState(new Date().toISOString().split('T')[0]);
  const [askingPrice, setAskingPrice] = useState<number>(2750);
  const [qualityNotes, setQualityNotes] = useState('');
  const [district, setDistrict] = useState(currentUser?.profile?.district || 'Nashik');
  const [coords, setCoords] = useState<{ lat?: number; lon?: number }>({ lat: 19.9975, lon: 73.7898 });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/lots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmer_id: currentUser?.id || 'usr_farmer_01',
          commodity,
          variety,
          quantity_quintals: quantityQuintals,
          grade,
          moisture_pct: moisturePct,
          quality_notes: qualityNotes,
          storage_available: storageAvailable,
          harvest_date: harvestDate,
          available_from: availableFrom,
          asking_price_per_quintal: askingPrice,
          location_district: district,
          location_lat: coords.lat,
          location_lon: coords.lon,
          is_demo: isDemoMode
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create lot');
      }

      onLotCreated();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error creating lot');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-150">
        <div className="px-6 py-4 bg-agri-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sprout className="w-5 h-5 text-emerald-300" />
            <h3 className="text-base font-bold">Create New Crop Lot</h3>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Crop Commodity *</label>
              <select
                value={commodity}
                onChange={e => {
                  setCommodity(e.target.value);
                  if (e.target.value === 'Onion') setVariety('Garwa (Red Onion)');
                  else if (e.target.value === 'Tomato') setVariety('Abhinav / Hybrid Red');
                  else if (e.target.value === 'Soyabean') setVariety('JS-335 / Yellow');
                  else setVariety('FAQ Standard');
                }}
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
                <option value="Banana">Banana (केळी)</option>
                <option value="Maize">Maize (मका)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Variety / Subtype *</label>
              <input
                type="text"
                value={variety}
                onChange={e => setVariety(e.target.value)}
                placeholder="e.g. Garwa, Phule Samarth, etc."
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity (quintals) *</label>
              <input
                type="number"
                value={quantityQuintals}
                onChange={e => setQuantityQuintals(Math.max(1, parseFloat(e.target.value) || 1))}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Grade / Quality *</label>
              <select
                value={grade}
                onChange={e => setGrade(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="Grade A (FAQ)">Grade A (FAQ)</option>
                <option value="Grade A+ (Export Quality)">Grade A+ (Export)</option>
                <option value="Grade B (Medium)">Grade B (Medium)</option>
                <option value="Local FAQ">Local FAQ</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Moisture (%)</label>
              <input
                type="number"
                step="0.1"
                value={moisturePct}
                onChange={e => setMoisturePct(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Asking Price (₹ / quintal) *</label>
              <input
                type="number"
                value={askingPrice}
                onChange={e => setAskingPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-agri-900"
                required
              />
            </div>

            <LocationSelect
              label="Farm / Mandi District *"
              value={district}
              onChange={(newDist, lat, lon) => {
                setDistrict(newDist);
                setCoords({ lat, lon });
              }}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Harvest Date</label>
              <input
                type="date"
                value={harvestDate}
                onChange={e => setHarvestDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Available For Dispatch From</label>
              <input
                type="date"
                value={availableFrom}
                onChange={e => setAvailableFrom(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Quality Details / Crop Condition</label>
            <textarea
              rows={2}
              value={qualityNotes}
              onChange={e => setQualityNotes(e.target.value)}
              placeholder="e.g. Well-cured in solar shed, uniform bulb size, sorted and dry skin..."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
            />
          </div>

          <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <input
              type="checkbox"
              id="storageCheckbox"
              checked={storageAvailable}
              onChange={e => setStorageAvailable(e.target.checked)}
              className="w-4 h-4 text-agri-900 rounded border-slate-300 focus:ring-agri-600"
            />
            <label htmlFor="storageCheckbox" className="text-xs text-slate-700 font-medium cursor-pointer">
              I have on-farm or warehouse storage available if delayed sale provides higher net realization.
            </label>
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
              {submitting ? 'Creating Lot...' : 'Publish Lot & Find Opportunities'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
