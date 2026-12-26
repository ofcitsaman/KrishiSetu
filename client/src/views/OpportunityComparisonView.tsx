import React, { useState, useEffect } from 'react';
import { 
  Compass, 
  Search, 
  ArrowRight, 
  Truck, 
  Warehouse, 
  Building2, 
  Award, 
  ShieldCheck, 
  Calculator, 
  Info,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Navigation,
  Map
} from 'lucide-react';
import { DataSourceBadge } from '../components/common/DataSourceBadge.js';
import { NetRealisationCalculator } from '../components/calculator/NetRealisationCalculator.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { LocationSelect } from '../components/common/LocationSelect.js';
import { RouteMap } from '../components/common/RouteMap.js';
import { getDistrictCoordinates } from '../data/maharashtraLocations.js';
import { useAuth } from '../contexts/AuthContext.js';
import { useDemo } from '../contexts/DemoContext.js';
import { useLanguage } from '../contexts/LanguageContext.js';
import { OpportunityOption } from '../types/index.js';

interface OpportunityComparisonViewProps {
  initialCommodity?: string;
  initialQuantity?: number;
  initialAskingPrice?: number;
}

export const OpportunityComparisonView: React.FC<OpportunityComparisonViewProps> = ({
  initialCommodity = 'Onion',
  initialQuantity = 50,
  initialAskingPrice = 2750
}) => {
  const { currentUser } = useAuth();
  const { isDemoMode } = useDemo();
  const { t, language } = useLanguage();

  const [commodity, setCommodity] = useState(initialCommodity);
  const [variety, setVariety] = useState('Garwa (Red Onion)');
  const [quantity, setQuantity] = useState<number>(initialQuantity);
  const [district, setDistrict] = useState(currentUser?.profile?.district || 'Nashik');
  const [originCoords, setOriginCoords] = useState<{ lat: number; lon: number }>(() => {
    const coords = getDistrictCoordinates(currentUser?.profile?.district || 'Nashik');
    return { lat: coords.latitude, lon: coords.longitude };
  });
  const [askingPrice, setAskingPrice] = useState<number>(initialAskingPrice);
  const [storageDays, setStorageDays] = useState<number>(0);
  const [expandedMapOppId, setExpandedMapOppId] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [opportunities, setOpportunities] = useState<OpportunityOption[]>([]);
  const [bestOpportunity, setBestOpportunity] = useState<OpportunityOption | null>(null);
  const [storageEconomics, setStorageEconomics] = useState<any>(null);
  const [calculationDisclaimer, setCalculationDisclaimer] = useState<string>('');

  const fetchOpportunities = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/recommendations/opportunity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commodity,
          variety,
          quantityQuintals: quantity,
          originDistrict: district,
          originLat: originCoords.lat,
          originLon: originCoords.lon,
          askingPricePerQuintal: askingPrice,
          storageDays,
          includeDemo: isDemoMode
        })
      });

      const data = await res.json();
      if (data.success) {
        setOpportunities(data.data.opportunities || []);
        setBestOpportunity(data.data.bestOpportunity || null);
        setStorageEconomics(data.data.storageEconomics || null);
        setCalculationDisclaimer(data.data.calculationDisclaimer || '');
        if (data.data.opportunities && data.data.opportunities.length > 0) {
          // Open the map for the best opportunity by default
          setExpandedMapOppId(data.data.opportunities[0].opportunityId);
        }
      }
    } catch (err) {
      console.error('Error fetching best opportunities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser?.profile?.district) {
      setDistrict(currentUser.profile.district);
      const coords = getDistrictCoordinates(currentUser.profile.district);
      setOriginCoords({ lat: coords.latitude, lon: coords.longitude });
    }
  }, [currentUser?.profile?.district]);

  useEffect(() => {
    fetchOpportunities();
  }, [commodity, quantity, district, originCoords.lat, originCoords.lon, storageDays, isDemoMode]);

  const handleLocationChange = (newDistrict: string, lat: number, lon: number) => {
    setDistrict(newDistrict);
    setOriginCoords({ lat, lon });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-agri-700 uppercase tracking-wider mb-1">
            <Compass className="w-4 h-4" />
            <span>{t('opportunity.title')}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {t('opportunity.heading')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            {t('opportunity.subtitle')}
          </p>
        </div>

        <button
          onClick={fetchOpportunities}
          disabled={loading}
          className="self-start md:self-auto px-4 py-2 bg-agri-900 text-white rounded-xl text-xs font-bold hover:bg-agri-800 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
        >
          {loading ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
          <span>{t('opportunity.recalculateBtn')}</span>
        </button>
      </div>

      {/* Lot Parameters Control Panel (Standardized Dropdowns, No Manual Typing) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-agri-700" />
            <span>{t('opportunity.lotParametersTitle')}</span>
          </h2>
          <span className="text-[11px] font-semibold text-slate-500">
            {t('opportunity.osrmDeductionNotice')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t('opportunity.commodityLabel')}</label>
            <select
              value={commodity}
              onChange={e => setCommodity(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-agri-600"
            >
              <option value="Onion">Onion (कांदा)</option>
              <option value="Tomato">Tomato (टोमॅटो)</option>
              <option value="Soyabean">Soyabean (सोयाबीन)</option>
              <option value="Cotton">Cotton (कापूस)</option>
              <option value="Wheat">Wheat (गहू)</option>
              <option value="Gram">Gram / Chana (हरभरा)</option>
              <option value="Pomegranate">Pomegranate (डाळिंब)</option>
              <option value="Grapes">Grapes (द्राक्षे)</option>
              <option value="Banana">Banana (केळी)</option>
              <option value="Turmeric">Turmeric (हळद)</option>
              <option value="Maize">Maize (मका)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t('opportunity.quantityLabel')}</label>
            <input
              type="number"
              value={quantity}
              onChange={e => setQuantity(Math.max(1, parseFloat(e.target.value) || 1))}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-agri-600"
            />
          </div>

          {/* Standardized Maharashtra District Location Dropdown (No Manual Typing) */}
          <LocationSelect
            label={t('opportunity.districtLabel')}
            value={district}
            onChange={handleLocationChange}
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t('opportunity.storageStrategyLabel')}</label>
            <select
              value={storageDays}
              onChange={e => setStorageDays(parseInt(e.target.value, 10))}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-agri-600"
            >
              <option value={0}>{t('opportunity.immediateSale')}</option>
              <option value={15}>{t('opportunity.store15')}</option>
              <option value={30}>{t('opportunity.store30')}</option>
              <option value={60}>{t('opportunity.store60')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Storage Economics Card if storage days > 0 */}
      {storageEconomics && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 flex items-start gap-3.5">
          <Warehouse className="w-6 h-6 text-amber-700 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
              {t('opportunity.storageEconomicsTitle')}
            </h3>
            <p className="text-xs text-amber-900 font-medium leading-relaxed">
              {storageEconomics.recommendationNote}
            </p>
            <div className="text-[11px] text-amber-800 pt-1 flex items-center gap-4">
              <span>{t('opportunity.storageDeduction')}: <strong>₹{storageEconomics.totalStorageCost.toLocaleString('en-IN')}</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* Ranked Opportunities List */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {t('opportunity.rankedTitle')} ({opportunities.length})
          </h2>
          <p className="text-xs text-slate-500">
            {t('opportunity.rankedSubtitle')}
          </p>
        </div>

        {opportunities.length === 0 ? (
          <EmptyState
            title={t('opportunity.noOpportunitiesTitle')}
            description={t('opportunity.noOpportunitiesDesc')}
            type="UNAVAILABLE"
          />
        ) : (
          <div className="space-y-4">
            {opportunities.map((opp, idx) => {
              const isBest = idx === 0;
              const isBuyer = opp.type === 'DIRECT_BUYER';
              const isMapExpanded = expandedMapOppId === opp.opportunityId;
              
              // Resolve destination coordinates for the interactive map
              const destCoords = getDistrictCoordinates(opp.location.split(',')[0]);

              return (
                <div
                  key={opp.opportunityId}
                  className={`bg-white rounded-3xl border transition-all p-6 ${
                    isBest 
                      ? 'border-agri-600 ring-2 ring-agri-600/20 shadow-md' 
                      : 'border-slate-200 shadow-xs hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        {isBest && (
                          <span className="px-2.5 py-0.5 rounded-full bg-agri-900 text-emerald-300 text-[10px] font-extrabold tracking-wide uppercase flex items-center gap-1">
                            <Award className="w-3 h-3" />
                            {t('opportunity.topRank')}
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isBuyer ? 'bg-soil-100 text-soil-900 border border-soil-200' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {isBuyer ? t('opportunity.directBuyerBadge') : t('opportunity.apmcMandiBadge')}
                        </span>
                        <DataSourceBadge
                          status={opp.provenance.freshnessStatus}
                          sourceName={opp.provenance.sourceName}
                          sourceUrl={opp.provenance.sourceUrl}
                          isDemo={opp.isDemo}
                        />
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1.5">{opp.name}</h3>
                      <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{opp.location} • {opp.distanceKm} km ({opp.travelTimeHours} {t('opportunity.transitHours')})</span>
                      </p>
                    </div>

                    <div className="flex items-end lg:flex-col lg:items-end justify-between gap-2">
                      <div className="text-left lg:text-right">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          {t('opportunity.netRealisation')}
                        </span>
                        <div className="text-2xl font-extrabold text-agri-900 tracking-tight">
                          ₹{opp.netRealisationTotal.toLocaleString('en-IN')}
                        </div>
                        <span className="text-xs font-bold text-emerald-700">
                          ₹{opp.netRealisationPerQuintal.toLocaleString('en-IN')} {t('opportunity.netPerQuintal')}
                        </span>
                      </div>

                      {/* Map Toggle Button */}
                      <button
                        onClick={() => setExpandedMapOppId(isMapExpanded ? null : opp.opportunityId)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-agri-600 bg-slate-50 hover:bg-agri-50 text-slate-700 hover:text-agri-900 text-xs font-bold transition-all"
                      >
                        <Map className="w-3.5 h-3.5 text-agri-700" />
                        <span>{isMapExpanded ? t('opportunity.hideMap') : t('opportunity.viewMap')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Deduction Math Breakdown Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 py-4 text-xs">
                    <div className="p-2.5 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('opportunity.grossValue')}</span>
                      <span className="font-bold text-slate-900">₹{opp.quotedPricePerQuintal}/q</span>
                      <span className="text-[10px] text-slate-500 block">₹{opp.grossAmount.toLocaleString('en-IN')}</span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('opportunity.transportDeduction')}</span>
                      <span className="font-bold text-rose-700">-₹{opp.deductions.transportCost.toLocaleString('en-IN')}</span>
                      <span className="text-[10px] text-slate-500 block truncate" title={opp.deductions.transportSource}>
                        {opp.deductions.transportSource}
                      </span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('opportunity.loadingDeduction')}</span>
                      <span className="font-bold text-rose-700">-₹{opp.deductions.loadingUnloadingCost.toLocaleString('en-IN')}</span>
                      <span className="text-[10px] text-slate-500 block">₹15 / q</span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('opportunity.mandiCessDeduction')}</span>
                      <span className="font-bold text-rose-700">-₹{opp.deductions.mandiCessCost.toLocaleString('en-IN')}</span>
                      <span className="text-[10px] text-slate-500 block">{isBuyer ? '₹0 Direct Deal' : '1% APMC Cess'}</span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('opportunity.storageDeduction')}</span>
                      <span className="font-bold text-rose-700">-₹{opp.deductions.storageCost.toLocaleString('en-IN')}</span>
                      <span className="text-[10px] text-slate-500 block">{storageDays} {t('opportunity.daysStorage')}</span>
                    </div>
                  </div>

                  {/* Interactive Route Map between Farmgate and Destination Mandi/Buyer */}
                  {isMapExpanded && (
                    <div className="mt-2 pt-4 border-t border-slate-100 space-y-2 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between text-xs text-slate-600 font-semibold px-1">
                        <div className="flex items-center gap-1.5">
                          <Navigation className="w-3.5 h-3.5 text-agri-700" />
                          <span>{t('opportunity.routeMapTitle')}</span>
                        </div>
                        <span className="text-slate-500 font-normal">
                          {district} ➔ {opp.name} ({opp.distanceKm} km)
                        </span>
                      </div>

                      <RouteMap
                        originName={`${district} (Farmgate)`}
                        originLat={originCoords.lat}
                        originLon={originCoords.lon}
                        destName={opp.name}
                        destLat={destCoords.latitude}
                        destLon={destCoords.longitude}
                        distanceKm={opp.distanceKm}
                        travelTimeHours={opp.travelTimeHours}
                        commodity={commodity}
                        className="h-80 w-full rounded-2xl overflow-hidden border border-slate-200"
                      />
                    </div>
                  )}

                  {/* Trust Badge & Settlement Terms */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500 font-medium">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <span>{opp.verificationBadge}</span>
                      {opp.trustScore && (
                        <span className="font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                          {t('opportunity.trustScore')}: {opp.trustScore}/100
                        </span>
                      )}
                    </div>
                    <div>
                      <span>{t('opportunity.settlement')}: <strong className="text-slate-700">{opp.paymentTerms}</strong></span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Embedded Realisation Calculator */}
      <NetRealisationCalculator />
    </div>
  );
};
