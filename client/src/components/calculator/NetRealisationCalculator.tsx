import React, { useState } from 'react';
import { 
  Calculator, 
  Truck, 
  Warehouse, 
  Percent, 
  ArrowDownRight, 
  CheckCircle2, 
  HelpCircle,
  TrendingDown
} from 'lucide-react';
import { DataSourceBadge } from '../common/DataSourceBadge.js';
import { useLanguage } from '../../contexts/LanguageContext.js';

interface NetRealisationCalculatorProps {
  initialPrice?: number;
  initialQuantity?: number;
  initialDistanceKm?: number;
  commodityName?: string;
}

export const NetRealisationCalculator: React.FC<NetRealisationCalculatorProps> = ({
  initialPrice = 2800,
  initialQuantity = 50,
  initialDistanceKm = 35,
  commodityName = 'Nashik Red Onion'
}) => {
  const { t, language } = useLanguage();

  const [pricePerQuintal, setPricePerQuintal] = useState<number>(initialPrice);
  const [quantityQuintals, setQuantityQuintals] = useState<number>(initialQuantity);
  const [distanceKm, setDistanceKm] = useState<number>(initialDistanceKm);
  const [isBuyerTransport, setIsBuyerTransport] = useState<boolean>(false);
  const [customTransportQuote, setCustomTransportQuote] = useState<number | ''>('');
  const [loadingRatePerQ, setLoadingRatePerQ] = useState<number>(15);
  const [isAPMC, setIsAPMC] = useState<boolean>(true);
  const [storageDays, setStorageDays] = useState<number>(0);
  const [storageRatePerQPerDay, setStorageRatePerQPerDay] = useState<number>(2.5);

  // Calculations
  const grossAmount = pricePerQuintal * quantityQuintals;

  // Transport calculation
  let calculatedTransportCost = 0;
  if (!isBuyerTransport) {
    if (customTransportQuote !== '' && customTransportQuote > 0) {
      calculatedTransportCost = Number(customTransportQuote);
    } else {
      let baseFreight = 500;
      let perKm = 16;
      if (quantityQuintals > 20 && quantityQuintals <= 70) {
        baseFreight = 1200;
        perKm = 24;
      } else if (quantityQuintals > 70) {
        baseFreight = 2500;
        perKm = 34;
      }
      calculatedTransportCost = Math.round(baseFreight + distanceKm * perKm);
    }
  }

  const loadingCost = Math.round(loadingRatePerQ * quantityQuintals);
  const cessCost = isAPMC ? Math.round(grossAmount * 0.01) : 0;
  const storageCost = Math.round(storageDays * storageRatePerQPerDay * quantityQuintals);

  const totalDeductions = calculatedTransportCost + loadingCost + cessCost + storageCost;
  const netRealisation = Math.max(0, grossAmount - totalDeductions);
  const netPerQuintal = quantityQuintals > 0 ? Math.round((netRealisation / quantityQuintals) * 10) / 10 : 0;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-agri-800" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {t('calculator.title')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('calculator.subtitle')}
          </p>
        </div>
        <DataSourceBadge isCalculated={true} />
      </div>

      {/* Inputs Form Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">{t('calculator.salePriceLabel')}</label>
          <input
            type="number"
            value={pricePerQuintal}
            onChange={e => setPricePerQuintal(Math.max(0, parseFloat(e.target.value) || 0))}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-agri-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">{t('calculator.quantityLabel')}</label>
          <input
            type="number"
            value={quantityQuintals}
            onChange={e => setQuantityQuintals(Math.max(1, parseFloat(e.target.value) || 1))}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-agri-600 focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <div className="flex items-center justify-between mb-1">
            <label className="font-semibold text-slate-700">{t('calculator.transportTitle')}</label>
            <label className="flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer">
              <input
                type="checkbox"
                checked={isBuyerTransport}
                onChange={e => setIsBuyerTransport(e.target.checked)}
                className="rounded border-slate-300 text-agri-800 focus:ring-agri-700"
              />
              <span>Buyer Covers Freight</span>
            </label>
          </div>

          {!isBuyerTransport ? (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <input
                  type="number"
                  placeholder="Distance km"
                  value={distanceKm}
                  onChange={e => {
                    setDistanceKm(parseFloat(e.target.value) || 0);
                    setCustomTransportQuote('');
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <input
                  type="number"
                  placeholder="User quote (₹)"
                  value={customTransportQuote}
                  onChange={e => setCustomTransportQuote(parseFloat(e.target.value) || '')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          ) : (
            <div className="px-3 py-2 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-xl text-[11px] font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>₹0 Transport Deduction (Buyer Farmgate Pickup)</span>
            </div>
          )}
        </div>
      </div>

      {/* Deduction Options Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">{t('calculator.loadingLabel')}</label>
          <input
            type="number"
            value={loadingRatePerQ}
            onChange={e => setLoadingRatePerQ(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">{t('calculator.cessLabel')}</label>
          <div className="flex items-center gap-3 pt-1">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="cessMode"
                checked={isAPMC}
                onChange={() => setIsAPMC(true)}
                className="text-agri-800"
              />
              <span>1.0% APMC Yard</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="cessMode"
                checked={!isAPMC}
                onChange={() => setIsAPMC(false)}
                className="text-agri-800"
              />
              <span>0% Direct</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">{t('calculator.storageLabel')}</label>
          <input
            type="number"
            value={storageDays}
            onChange={e => setStorageDays(parseInt(e.target.value, 10) || 0)}
            className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl"
          />
        </div>
      </div>

      {/* Results Breakdown Banner */}
      <div className="bg-gradient-to-br from-agri-950 via-agri-900 to-agri-950 text-white rounded-3xl p-6 sm:p-7 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            {t('calculator.transparentMath')}
          </span>
          <div className="text-xs text-slate-300 space-y-1 font-mono">
            <div>Gross Value: ₹{pricePerQuintal} × {quantityQuintals}q = <strong>₹{grossAmount.toLocaleString('en-IN')}</strong></div>
            <div className="text-rose-300">
              {t('calculator.deductionsLabel')}: -₹{calculatedTransportCost} (freight) -₹{loadingCost} (loading) -₹{cessCost} (cess) -₹{storageCost} (storage) = <strong>-₹{totalDeductions.toLocaleString('en-IN')}</strong>
            </div>
          </div>
        </div>

        <div className="text-left md:text-right border-t md:border-t-0 md:border-l border-white/15 pt-4 md:pt-0 md:pl-6">
          <span className="text-[10px] uppercase font-bold text-slate-300 tracking-wider block">
            {t('calculator.estimatedNet')}
          </span>
          <div className="text-3xl sm:text-4xl font-extrabold text-emerald-400 tracking-tight">
            ₹{netRealisation.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-bold text-slate-200 mt-0.5">
            ₹{netPerQuintal.toLocaleString('en-IN')} / quintal {t('calculator.inAccount')}
          </div>
        </div>
      </div>
    </div>
  );
};
