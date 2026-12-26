import React, { useState, useEffect } from 'react';
import { 
  Sprout, 
  TrendingUp, 
  Compass, 
  Package, 
  Handshake, 
  Receipt, 
  CloudSun, 
  Plus, 
  ArrowRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.js';
import { useLanguage } from '../contexts/LanguageContext.js';
import { useDemo } from '../contexts/DemoContext.js';
import { StatCard } from '../components/common/StatCard.js';
import { DataSourceBadge } from '../components/common/DataSourceBadge.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { CreateLotModal } from '../components/lots/CreateLotModal.js';
import { OfferNegotiationModal } from '../components/offers/OfferNegotiationModal.js';
import { TransactionLifecycleTracker } from '../components/transactions/TransactionLifecycleTracker.js';
import { GrievanceModal } from '../components/grievances/GrievanceModal.js';
import { CropLot, Offer, Transaction, WeatherData, MarketPrice } from '../types/index.js';

interface FarmerDashboardProps {
  onNavigate: (view: string, extra?: any) => void;
}

export const FarmerDashboard: React.FC<FarmerDashboardProps> = ({ onNavigate }) => {
  const { currentUser } = useAuth();
  const { t, language } = useLanguage();
  const { isDemoMode } = useDemo();

  const [lots, setLots] = useState<CropLot[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [topPrice, setTopPrice] = useState<MarketPrice | null>(null);
  const [loading, setLoading] = useState(true);

  const [createLotOpen, setCreateLotOpen] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [selectedTxnForGrievance, setSelectedTxnForGrievance] = useState<Transaction | null>(null);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const farmerId = currentUser?.id || 'usr_farmer_01';
      // 1. Fetch Farmer Lots
      const lotsRes = await fetch(`/api/lots?farmerId=${farmerId}&includeDemo=${isDemoMode}`);
      const lotsData = await lotsRes.json();
      if (lotsData.success) setLots(lotsData.data);

      // 2. Fetch Active Offers
      const offersRes = await fetch(`/api/offers?userId=${farmerId}`);
      const offersData = await offersRes.json();
      if (offersData.success) setOffers(offersData.data);

      // 3. Fetch Transactions
      const txnsRes = await fetch(`/api/transactions?userId=${farmerId}`);
      const txnsData = await txnsRes.json();
      if (txnsData.success) setTransactions(txnsData.data);

      // 4. Fetch Weather for farmer district
      const lat = currentUser?.profile?.latitude || 20.1685;
      const lon = currentUser?.profile?.longitude || 73.9856;
      const district = currentUser?.profile?.district || 'Nashik';
      const weatherRes = await fetch(`/api/market/weather?lat=${lat}&lon=${lon}&district=${district}`);
      const weatherData = await weatherRes.json();
      if (weatherData.success) setWeather(weatherData.data);

      // 5. Fetch Top Market Price for farmer primary crop
      const pricesRes = await fetch(`/api/market/prices?commodity=Onion&includeDemo=${isDemoMode}`);
      const pricesData = await pricesRes.json();
      if (pricesData.success && pricesData.data.length > 0) {
        setTopPrice(pricesData.data[0]);
      }
    } catch (err) {
      console.error('Error loading farmer dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [currentUser?.id, isDemoMode]);

  const totalLotQuantity = lots.reduce((sum, l) => sum + l.quantity_quintals, 0);

  return (
    <div className="space-y-8 pb-12">
      {/* Top Banner Greeting */}
      <div className="bg-gradient-to-r from-agri-950 via-agri-900 to-agri-950 text-white rounded-3xl p-6 sm:p-8 shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-emerald-300 text-xs font-bold uppercase tracking-wider">
                {t('farmer.commandCenter')}
              </span>
              <DataSourceBadge isDemo={isDemoMode} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
              {t('farmer.greeting')}, {currentUser?.name || 'Farmer'} 🌾
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              {currentUser?.profile?.village || 'Pimpalgaon'}, {currentUser?.profile?.taluka || 'Niphad'}, {currentUser?.profile?.district || 'Nashik'} • {currentUser?.profile?.land_size_acres || '8.5'} {t('farmer.acres')} ({currentUser?.profile?.irrigation_type || 'Drip'})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setCreateLotOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-agri-950 text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{t('farmer.createLot')}</span>
            </button>
            <button
              onClick={() => onNavigate('opportunities')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 backdrop-blur transition-all flex items-center gap-1.5"
            >
              <Compass className="w-4 h-4 text-emerald-300" />
              <span>{t('farmer.findOpportunity')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t('farmer.activeLotsCount')}
          value={`${totalLotQuantity} q`}
          subtitle={`${lots.length} ${t('farmer.lotsListed')}`}
          icon={<Package className="w-5 h-5 text-agri-800" />}
        />

        <StatCard
          title={t('farmer.todayMarket')}
          value={topPrice ? `₹${topPrice.modal_price.toLocaleString('en-IN')}/q` : 'Sync Pending'}
          subtitle={topPrice ? `${topPrice.market_name} (${topPrice.commodity})` : 'Live API sync running'}
          icon={<TrendingUp className="w-5 h-5 text-agri-800" />}
        />

        <StatCard
          title={t('farmer.buyerOffersCount')}
          value={offers.length}
          subtitle={`${offers.filter(o => o.status === 'PENDING' || o.status === 'COUNTERED').length} ${t('farmer.activeNegotiations')}`}
          icon={<Handshake className="w-5 h-5 text-agri-800" />}
        />

        <StatCard
          title={t('farmer.ongoingOrdersCount')}
          value={transactions.length}
          subtitle={`${transactions.filter(t => t.status !== 'COMPLETED').length} ${t('farmer.activeOrdersSubtitle')}`}
          icon={<Receipt className="w-5 h-5 text-agri-800" />}
        />
      </div>

      {/* Weather Advisory Card */}
      {weather && (
        <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 rounded-2xl border border-emerald-200 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white shadow-xs flex items-center justify-center text-amber-500 flex-shrink-0">
              <CloudSun className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                  {t('farmer.weatherAlert')} ({weather.district})
                </span>
                <span className="text-[10px] text-slate-500 font-mono">Open-Meteo</span>
              </div>
              <p className="text-sm font-bold text-slate-900 mt-0.5">
                {weather.temperatureC}°C • {weather.conditionDescription} • Wind {weather.windSpeedKmH} km/h
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                {t('farmer.weatherDesc')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {weather.forecast.slice(0, 3).map((f, idx) => (
              <div key={idx} className="bg-white/80 border border-emerald-100 rounded-xl px-3 py-1.5 text-center min-w-[70px]">
                <div className="text-[10px] font-bold text-slate-500">{f.date.slice(5)}</div>
                <div className="text-xs font-bold text-slate-800">{f.maxTempC}°C</div>
                <div className={`text-[9px] font-bold uppercase ${f.rainRisk === 'HIGH' ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {f.rainRisk}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Section 1: Farmer's Crop Lots */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('farmer.myCrops')}</h2>
            <p className="text-xs text-slate-500">{t('farmer.myCropsDesc')}</p>
          </div>
          <button
            onClick={() => setCreateLotOpen(true)}
            className="text-xs font-bold text-agri-800 hover:text-agri-950 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('farmer.addAnotherLot')}</span>
          </button>
        </div>

        {lots.length === 0 ? (
          <EmptyState
            title={t('farmer.noLotsTitle')}
            description={t('farmer.noLotsDesc')}
            actionLabel={t('farmer.createFirstLot')}
            onAction={() => setCreateLotOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lots.map(lot => (
              <div key={lot.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-all">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-slate-400 font-mono">{lot.lot_number}</span>
                    <DataSourceBadge isDemo={lot.is_demo === 1} />
                  </div>

                  <h3 className="text-base font-bold text-slate-900">{lot.commodity}</h3>
                  <p className="text-xs text-slate-500 font-medium">{lot.variety} • {lot.grade}</p>

                  <div className="grid grid-cols-2 gap-2 mt-4 p-3 bg-slate-50 rounded-xl text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">{t('farmer.availableQty')}</span>
                      <span className="font-bold text-slate-800">{lot.quantity_quintals} q</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">{t('farmer.askingRate')}</span>
                      <span className="font-extrabold text-agri-900">₹{lot.asking_price_per_quintal}/q</span>
                    </div>
                  </div>

                  {lot.quality_notes && (
                    <p className="text-xs text-slate-600 mt-3 italic line-clamp-2">
                      "{lot.quality_notes}"
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    lot.status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-800' :
                    lot.status === 'SOLD' ? 'bg-purple-100 text-purple-900 border border-purple-200' :
                    lot.status === 'AGGREGATED' ? 'bg-blue-100 text-blue-900 border border-blue-200' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {lot.status === 'SOLD' ? t('farmer.statusSold') :
                     lot.status === 'AGGREGATED' ? t('farmer.statusAggregated') :
                     t('farmer.statusAvailable')}
                  </span>

                  {lot.status === 'AVAILABLE' ? (
                    <button
                      onClick={() => onNavigate('opportunities', { commodity: lot.commodity, quantity: lot.quantity_quintals, askingPrice: lot.asking_price_per_quintal })}
                      className="inline-flex items-center gap-1 text-xs font-bold text-agri-800 hover:text-agri-950 bg-agri-50 hover:bg-agri-100 px-3 py-1.5 rounded-xl transition-all"
                    >
                      <span>{t('farmer.bestOpportunitiesBtn')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-400 italic">
                      {lot.status === 'SOLD' ? t('farmer.dealExecuted') : t('farmer.pooledInFpo')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Active Offers & Negotiations */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t('farmer.activeOffers')}</h2>
          <p className="text-xs text-slate-500">{t('farmer.activeOffersDesc')}</p>
        </div>

        {offers.length === 0 ? (
          <EmptyState
            title={t('farmer.noOffersTitle')}
            description={t('farmer.noOffersDesc')}
            type="INFO"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offers.map(off => (
              <div key={off.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="text-xs font-bold text-slate-900">{off.commodity}</span>
                      <span className="text-xs text-slate-500 ml-2 font-mono">({off.offer_code})</span>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      off.status === 'ACCEPTED' ? 'bg-emerald-100 text-emerald-800' :
                      off.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {off.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 mt-1">
                    {t('farmer.buyer')}: <strong>{off.buyer_company_name}</strong>
                  </div>

                  <div className="my-3 p-3 bg-agri-50/60 rounded-xl border border-agri-100 flex items-baseline justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('farmer.offeredRate')}</span>
                      <span className="text-lg font-extrabold text-agri-950">₹{off.offered_price_per_quintal}/q</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('farmer.availableQty')}</span>
                      <span className="text-sm font-bold text-slate-800">{off.quantity_quintals} q</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    <strong>{t('farmer.paymentTerms')}:</strong> {off.payment_terms}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
                  <button
                    onClick={() => setSelectedOffer(off)}
                    className="px-4 py-1.5 rounded-xl bg-agri-900 hover:bg-agri-800 text-white text-xs font-bold shadow-sm"
                  >
                    {t('farmer.viewNegotiation')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Ongoing Transactions & Orders */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t('farmer.activeTransactions')}</h2>
          <p className="text-xs text-slate-500">{t('farmer.activeTransactionsDesc')}</p>
        </div>

        {transactions.length === 0 ? (
          <EmptyState
            title={t('farmer.noOrdersTitle')}
            description={t('farmer.noOrdersDesc')}
            type="INFO"
          />
        ) : (
          <div className="space-y-4">
            {transactions.map(txn => (
              <TransactionLifecycleTracker
                key={txn.id}
                transaction={txn}
                onTransactionUpdated={loadDashboardData}
                onOpenGrievanceModal={txnObj => setSelectedTxnForGrievance(txnObj)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Modals */}
      <CreateLotModal
        isOpen={createLotOpen}
        onClose={() => setCreateLotOpen(false)}
        onLotCreated={loadDashboardData}
      />

      <OfferNegotiationModal
        isOpen={!!selectedOffer}
        onClose={() => setSelectedOffer(null)}
        offer={selectedOffer}
        onOfferUpdated={loadDashboardData}
      />

      <GrievanceModal
        isOpen={!!selectedTxnForGrievance}
        onClose={() => setSelectedTxnForGrievance(null)}
        transaction={selectedTxnForGrievance}
        onGrievanceFiled={loadDashboardData}
      />
    </div>
  );
};
