import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Search, 
  RefreshCw, 
  MapPin,
  AlertCircle
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { DataSourceBadge } from '../components/common/DataSourceBadge.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { LocationSelect } from '../components/common/LocationSelect.js';
import { MarketPrice } from '../types/index.js';
import { useDemo } from '../contexts/DemoContext.js';
import { useLanguage } from '../contexts/LanguageContext.js';

export const MarketIntelligenceView: React.FC = () => {
  const { isDemoMode } = useDemo();
  const { t, language } = useLanguage();

  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [selectedCommodity, setSelectedCommodity] = useState<string>('All');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const loadPrices = async () => {
    setLoading(true);
    try {
      let url = `/api/market/prices?includeDemo=${isDemoMode}`;
      if (selectedCommodity !== 'All') url += `&commodity=${encodeURIComponent(selectedCommodity)}`;
      if (selectedDistrict !== 'All') url += `&district=${encodeURIComponent(selectedDistrict)}`;

      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setPrices(data.data);
      }
    } catch (err) {
      console.error('Error fetching market prices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrices();
  }, [selectedCommodity, selectedDistrict, isDemoMode]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/market/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: 'Maharashtra', commodity: selectedCommodity !== 'All' ? selectedCommodity : undefined })
      });
      const data = await res.json();
      await loadPrices();
    } catch (err) {
      console.error('Error syncing prices:', err);
    } finally {
      setSyncing(false);
    }
  };

  const filteredPrices = prices.filter(p => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return p.market_name.toLowerCase().includes(q) ||
           p.commodity.toLowerCase().includes(q) ||
           p.district.toLowerCase().includes(q) ||
           p.variety.toLowerCase().includes(q);
  });

  const chartData = filteredPrices.slice(0, 10).map(p => ({
    market: p.market_name.replace(' APMC', '').slice(0, 14),
    modal: p.modal_price,
    min: p.min_price,
    max: p.max_price
  }));

  const districts = ['All', 'Nashik', 'Pune', 'Ahmednagar', 'Solapur', 'Kolhapur', 'Nagpur', 'Jalgaon', 'Amravati', 'Sangli', 'Latur'];
  const commodities = ['All', 'Onion', 'Tomato', 'Soyabean', 'Cotton', 'Wheat', 'Gram', 'Banana', 'Grapes', 'Pomegranate'];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Sync Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-agri-800" />
            <h1 className="text-xl font-bold text-slate-900">{t('market.title')}</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t('market.subtitle')}
          </p>
        </div>

        <button
          onClick={handleSync}
          disabled={syncing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-agri-900 hover:bg-agri-800 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? t('market.syncing') : t('market.syncNow')}</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={t('market.searchPlaceholder')}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-agri-600"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            value={selectedCommodity}
            onChange={e => setSelectedCommodity(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
          >
            {commodities.map(c => (
              <option key={c} value={c}>{c === 'All' ? t('market.allCommodities') : c}</option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-4">
          <LocationSelect
            value={selectedDistrict}
            onChange={(newDist) => setSelectedDistrict(newDist)}
            includeAllOption={true}
            allOptionLabel={t('market.allDistricts')}
          />
        </div>
      </div>

      {/* Recharts Price Comparison Chart */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{t('market.chartTitle')}</h2>
              <p className="text-[11px] text-slate-500">{t('market.chartSubtitle')}</p>
            </div>
            <DataSourceBadge isCalculated={false} status="LIVE" />
          </div>

          <div className="h-64 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="market" tick={{ fontSize: 10, fill: '#64748b' }} angle={-15} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip 
                  formatter={(value: any) => [`₹${value}/quintal`, t('market.modalPrice')]}
                  contentStyle={{ backgroundColor: '#1b4332', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                  itemStyle={{ color: '#6ee7b7' }}
                />
                <Bar dataKey="modal" fill="#1b4332" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Main Prices Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            {t('market.verifiedRecords')} ({filteredPrices.length})
          </span>
          <span className="text-[11px] text-slate-400">{t('market.unitLabel')}</span>
        </div>

        {filteredPrices.length === 0 ? (
          <EmptyState
            title={t('market.noRecordsTitle')}
            description={
              loading
                ? t('market.syncing')
                : t('market.noRecordsDesc')
            }
            type="UNAVAILABLE"
            actionLabel={t('market.syncNow')}
            onAction={handleSync}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">{t('market.marketApmc')}</th>
                  <th className="px-4 py-3">{t('market.commodityVariety')}</th>
                  <th className="px-4 py-3">{t('market.grade')}</th>
                  <th className="px-4 py-3 text-right">{t('market.minMaxPrice')}</th>
                  <th className="px-4 py-3 text-right">{t('market.modalPrice')}</th>
                  <th className="px-4 py-3">{t('market.arrivalDate')}</th>
                  <th className="px-5 py-3">{t('market.source')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPrices.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-900">{p.market_name}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{p.district}, {p.state}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-800">{p.commodity}</div>
                      <div className="text-[11px] text-slate-500">{p.variety}</div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                        {p.grade}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right font-medium text-slate-600">
                      ₹{p.min_price} - ₹{p.max_price}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <span className="text-sm font-extrabold text-agri-950">
                        ₹{p.modal_price.toLocaleString('en-IN')}
                      </span>
                      <span className="text-[10px] text-slate-400 block">/ quintal</span>
                    </td>

                    <td className="px-4 py-3.5 font-medium text-slate-700">
                      {p.arrival_date}
                    </td>

                    <td className="px-5 py-3.5">
                      <DataSourceBadge
                        status={p.freshness_status}
                        sourceName={p.source_name}
                        sourceUrl={p.source_url}
                        arrivalDate={p.arrival_date}
                        retrievedAt={p.retrieved_at}
                        isDemo={p.is_demo === 1}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
