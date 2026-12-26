import React, { useEffect, useState } from 'react';
import { 
  Sprout, 
  TrendingUp, 
  Compass, 
  Building2, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2, 
  Truck, 
  Warehouse, 
  Scale, 
  Database,
  ExternalLink
} from 'lucide-react';
import { DataSourceBadge } from '../components/common/DataSourceBadge.js';
import { MarketPrice } from '../types/index.js';
import { useLanguage } from '../contexts/LanguageContext.js';
import { useDemo } from '../contexts/DemoContext.js';

interface LandingPageProps {
  onNavigate: (view: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const { t, language } = useLanguage();
  const { isDemoMode } = useDemo();
  const [tickerPrices, setTickerPrices] = useState<MarketPrice[]>([]);

  useEffect(() => {
    fetch(`/api/market/prices?includeDemo=${isDemoMode}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setTickerPrices(data.data.slice(0, 6));
        }
      })
      .catch(err => console.error(err));
  }, [isDemoMode]);

  return (
    <div className="space-y-12 py-4 sm:py-8">
      {/* Hero Section */}
      <section className="text-center max-w-4xl mx-auto px-4 space-y-5">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-agri-100/80 border border-agri-200 text-agri-950 text-xs font-bold shadow-xs">
          <ShieldCheck className="w-4 h-4 text-agri-700" />
          <span>{t('landing.heroTag')}</span>
        </div>

        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-agri-950 tracking-tight leading-tight">
          {t('landing.heroTitle')}
        </h1>

        <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
          {t('landing.heroSubtitle')}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onNavigate('farmer')}
            className="px-5 py-3 rounded-xl bg-agri-900 hover:bg-agri-800 text-white font-bold text-xs sm:text-sm shadow-md shadow-agri-900/20 transition-all flex items-center gap-2"
          >
            <span>{t('landing.farmerCTA')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('market')}
            className="px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm border border-slate-300 shadow-xs transition-all"
          >
            {t('landing.mandiCTA')}
          </button>
          <button
            onClick={() => onNavigate('buyer')}
            className="px-5 py-3 rounded-xl bg-soil-100 hover:bg-soil-200 text-soil-950 font-bold text-xs sm:text-sm border border-soil-300 shadow-xs transition-all"
          >
            {t('landing.buyerCTA')}
          </button>
        </div>
      </section>

      {/* Live Market Price Ticker Preview */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-agri-700" />
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                {t('landing.liveTickerTitle')}
              </h2>
            </div>
            <DataSourceBadge status="LIVE" sourceName="data.gov.in (Agmarknet)" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {tickerPrices.map(p => (
              <div key={p.id} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 hover:border-agri-300 transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">{p.commodity}</h3>
                    <p className="text-[11px] text-slate-500">{p.market_name}</p>
                  </div>
                  <span className="text-xs font-extrabold text-agri-950">
                    ₹{p.modal_price.toLocaleString('en-IN')}/q
                  </span>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex items-center justify-between text-[10px] text-slate-500">
                  <span>{t('market.minMaxPrice')}: ₹{p.min_price} - ₹{p.max_price}</span>
                  <span className="font-semibold text-emerald-800">{p.arrival_date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* The 4-Step Farmer Journey */}
      <section className="max-w-6xl mx-auto px-4 space-y-6">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-xl sm:text-2xl font-bold text-agri-950 tracking-tight">
            {t('landing.howItWorksTitle')}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {t('landing.howItWorksSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <div className="w-8 h-8 rounded-lg bg-agri-100 text-agri-900 font-bold flex items-center justify-center text-xs">
              1
            </div>
            <h3 className="text-sm font-bold text-slate-900">{t('landing.step1Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t('landing.step1Desc')}
            </p>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <div className="w-8 h-8 rounded-lg bg-agri-100 text-agri-900 font-bold flex items-center justify-center text-xs">
              2
            </div>
            <h3 className="text-sm font-bold text-slate-900">{t('landing.step2Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t('landing.step2Desc')}
            </p>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <div className="w-8 h-8 rounded-lg bg-agri-100 text-agri-900 font-bold flex items-center justify-center text-xs">
              3
            </div>
            <h3 className="text-sm font-bold text-slate-900">{t('landing.step3Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t('landing.step3Desc')}
            </p>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <div className="w-8 h-8 rounded-lg bg-agri-100 text-agri-900 font-bold flex items-center justify-center text-xs">
              4
            </div>
            <h3 className="text-sm font-bold text-slate-900">{t('landing.step4Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t('landing.step4Desc')}
            </p>
          </div>
        </div>
      </section>

      {/* Zero Fake Data Guarantee */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="p-6 bg-gradient-to-br from-agri-950 to-agri-900 text-white rounded-3xl shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="text-base font-bold">{t('landing.provenanceTitle')}</h3>
              <p className="text-xs text-emerald-300 mt-0.5">
                {t('landing.provenanceSubtitle')}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-400/30 self-start sm:self-auto">
              {t('landing.provenanceBadge')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <div className="font-bold text-emerald-300">data.gov.in (Agmarknet)</div>
              <p className="text-[11px] text-slate-300">Live REST integration with official APMC daily mandi prices.</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <div className="font-bold text-emerald-300">MSAMB & e-NAM Adapters</div>
              <p className="text-[11px] text-slate-300">Official adapter interface tracking Maharashtra State Marketing Board.</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <div className="font-bold text-emerald-300">OSRM & Open-Meteo</div>
              <p className="text-[11px] text-slate-300">Real driving road distances and live weather forecasts.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
