import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Package, 
  Layers, 
  CheckSquare, 
  Square,
  Building2,
  DollarSign,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  TrendingUp,
  X
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.js';
import { useDemo } from '../contexts/DemoContext.js';
import { useLanguage } from '../contexts/LanguageContext.js';
import { StatCard } from '../components/common/StatCard.js';
import { DataSourceBadge } from '../components/common/DataSourceBadge.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { CropLot, Offer, Transaction } from '../types/index.js';

export const FPODashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const { isDemoMode } = useDemo();
  const { t, language } = useLanguage();

  const [memberLots, setMemberLots] = useState<CropLot[]>([]);
  const [aggregatedLots, setAggregatedLots] = useState<CropLot[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedLotIds, setSelectedLotIds] = useState<string[]>([]);
  const [askingPrice, setAskingPrice] = useState<number>(2800);
  const [aggregating, setAggregating] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modal / Payout state
  const [viewPayoutLotId, setViewPayoutLotId] = useState<string | null>(null);
  const [memberAllocations, setMemberAllocations] = useState<any[]>([]);
  const [loadingAllocations, setLoadingAllocations] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  const loadFPOData = async () => {
    setLoading(true);
    const fpoId = currentUser?.id || 'usr_fpo_01';
    try {
      // 1. Fetch available lots for pooling and aggregated lots
      const lotsRes = await fetch(`/api/lots?includeDemo=${isDemoMode}`);
      const lotsData = await lotsRes.json();
      if (lotsData.success) {
        const individual = lotsData.data.filter((l: CropLot) => l.is_aggregated === 0 && l.status === 'AVAILABLE');
        const agg = lotsData.data.filter((l: CropLot) => l.is_aggregated === 1);
        setMemberLots(individual);
        setAggregatedLots(agg);
      }

      // 2. Fetch buyer offers on FPO lots
      const offersRes = await fetch(`/api/offers?userId=${fpoId}`);
      const offersData = await offersRes.json();
      if (offersData.success) {
        setOffers(offersData.data);
      }

      // 3. Fetch executed bulk transactions
      const txnsRes = await fetch(`/api/transactions?userId=${fpoId}`);
      const txnsData = await txnsRes.json();
      if (txnsData.success) {
        setTransactions(txnsData.data);
      }
    } catch (err) {
      console.error('Error fetching FPO data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFPOData();
  }, [currentUser?.id, isDemoMode]);

  const toggleSelectLot = (id: string) => {
    setSelectedLotIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectedLots = memberLots.filter(l => selectedLotIds.includes(l.id));
  const totalAggregatedQuantity = selectedLots.reduce((sum, l) => sum + l.quantity_quintals, 0);

  const handleAggregate = async () => {
    if (selectedLotIds.length === 0) return;
    setAggregating(true);
    try {
      const first = selectedLots[0];
      const res = await fetch('/api/lots/aggregate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fpo_id: currentUser?.id || 'usr_fpo_01',
          commodity: first?.commodity || 'Onion',
          variety: first?.variety || 'Garwa (Red Onion)',
          grade: 'Grade A (FAQ Bulk)',
          location_district: currentUser?.profile?.district || 'Nashik',
          asking_price_per_quintal: askingPrice,
          member_lot_ids: selectedLotIds,
          is_demo: isDemoMode
        })
      });
      const data = await res.json();
      if (data.success) {
        setSelectedLotIds([]);
        setActionSuccessMessage(
          language === 'mr' 
            ? 'शेतकरी लॉट्स यशस्वीरित्या संकलित करून मोठ्या खरेदीदारांसाठी विक्रीसाठी उपलब्ध केले गेले आहेत!' 
            : language === 'hi'
            ? 'किसान लॉट्स सफलतापूर्वक एकत्रित कर थोक खरीदारों हेतु बिक्री के लिए उपलब्ध कर दिए गए हैं!'
            : 'Member lots successfully pooled into an institutional bulk lot ready for buyer procurement!'
        );
        loadFPOData();
      }
    } catch (err) {
      console.error('Error aggregating lots:', err);
    } finally {
      setAggregating(false);
    }
  };

  const handleAcceptOffer = async (offer: Offer) => {
    try {
      const res = await fetch(`/api/offers/${offer.id}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actor_id: currentUser?.id || 'usr_fpo_01',
          actor_name: currentUser?.name || 'FPO Manager',
          actor_role: 'fpo'
        })
      });
      const data = await res.json();
      if (data.success) {
        setActionSuccessMessage(
          language === 'mr'
            ? `खरेदीदार ऑफर यशस्वीरित्या स्वीकारली गेली! लॉट विक्री पूर्ण झाली व अधिकृत करार निर्माण केला गेला.`
            : language === 'hi'
            ? `खरीदार प्रस्ताव सफलतापूर्वक स्वीकार किया गया! लॉट बिक्री संपन्न हुई और आधिकारिक अनुबंध तैयार हुआ।`
            : `Procurement offer accepted! Bulk lot marked as SOLD and trade contract generated.`
        );
        // Load allocations for member payout sheet
        handleViewPayoutSheet(offer.lot_id);
        loadFPOData();
      }
    } catch (err) {
      console.error('Error accepting offer:', err);
    }
  };

  const handleViewPayoutSheet = async (lotId: string) => {
    setViewPayoutLotId(lotId);
    setLoadingAllocations(true);
    try {
      const res = await fetch(`/api/lots/members/${lotId}`);
      const data = await res.json();
      if (data.success) {
        setMemberAllocations(data.data);
      }
    } catch (err) {
      console.error('Error fetching member allocations:', err);
    } finally {
      setLoadingAllocations(false);
    }
  };

  const totalAggregatedVolume = aggregatedLots.reduce((sum, l) => sum + l.quantity_quintals, 0);
  const totalSoldVolume = aggregatedLots.filter(l => l.status === 'SOLD').reduce((sum, l) => sum + l.quantity_quintals, 0);

  return (
    <div className="space-y-8 pb-12">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-agri-950 via-emerald-900 to-agri-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-emerald-300 text-xs font-bold uppercase tracking-wider">
                {t('fpo.title')}
              </span>
              <DataSourceBadge isDemo={isDemoMode} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
              {currentUser?.profile?.fpo_name || 'Demo Farmer Producer Organization'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Reg No: {currentUser?.profile?.registration_number || 'FPO-MH-NSK-2023-4902'} • {currentUser?.profile?.member_count || '450'} {t('fpo.totalMembers')} ({currentUser?.profile?.district || 'Nashik'})
            </p>
          </div>
        </div>
      </div>

      {/* Success Notification Alert */}
      {actionSuccessMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-center justify-between shadow-xs animate-in fade-in duration-150">
          <div className="flex items-center gap-2.5 text-xs font-bold">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0" />
            <span>{actionSuccessMessage}</span>
          </div>
          <button
            onClick={() => setActionSuccessMessage(null)}
            className="p-1 rounded-lg text-emerald-800 hover:bg-emerald-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard
          title={t('fpo.readyForAggregation')}
          value={`${memberLots.length} Lots`}
          subtitle={`${memberLots.reduce((sum, l) => sum + l.quantity_quintals, 0)} q available to pool`}
          icon={<Package className="w-5 h-5 text-agri-700" />}
        />
        <StatCard
          title={t('fpo.totalBulkLots')}
          value={`${aggregatedLots.length} Bulk Lots`}
          subtitle={`${totalAggregatedVolume} q total pooled volume`}
          icon={<Layers className="w-5 h-5 text-agri-700" />}
        />
        <StatCard
          title={t('fpo.buyerOffers')}
          value={`${offers.filter(o => o.status === 'PENDING').length} Offers`}
          subtitle={t('fpo.buyerOffersSubtitle')}
          icon={<Building2 className="w-5 h-5 text-agri-700" />}
        />
        <StatCard
          title={t('fpo.bulkLotsSold')}
          value={`${totalSoldVolume} q Sold`}
          subtitle={`${aggregatedLots.filter(l => l.status === 'SOLD').length} ${t('fpo.bulkLotsSoldSubtitle')}`}
          icon={<DollarSign className="w-5 h-5 text-agri-700" />}
        />
      </div>

      {/* Section 1: Member Farmer Produce Available to Pool */}
      <section className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">{t('fpo.memberLotsTitle')}</h2>
            <p className="text-xs text-slate-500 font-medium">{t('fpo.memberLotsDesc')}</p>
          </div>

          <div className="flex items-center gap-3">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('fpo.collectiveRate')}</span>
              <input
                type="number"
                value={askingPrice}
                onChange={e => setAskingPrice(parseFloat(e.target.value) || 0)}
                className="w-28 px-2.5 py-1 text-xs font-bold border border-slate-200 rounded-lg text-agri-950 bg-slate-50"
              />
            </div>

            <button
              onClick={handleAggregate}
              disabled={selectedLotIds.length === 0 || aggregating}
              className="px-4 py-2 rounded-xl bg-agri-900 hover:bg-agri-800 text-white text-xs font-bold transition-all shadow-sm disabled:opacity-40 disabled:pointer-events-none mt-3.5"
            >
              {aggregating ? t('fpo.pooling') : `${t('fpo.aggregateButton')} (${totalAggregatedQuantity} q)`}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="px-4 py-3 w-10">{t('fpo.tableSelect')}</th>
                <th className="px-4 py-3">{t('fpo.tableLotCode')}</th>
                <th className="px-4 py-3">{t('fpo.tableFarmer')}</th>
                <th className="px-4 py-3">{t('fpo.tableCommodity')}</th>
                <th className="px-4 py-3 text-right">{t('fpo.tableQuantity')}</th>
                <th className="px-4 py-3 text-right">{t('fpo.tableRate')}</th>
                <th className="px-4 py-3">{t('fpo.tableLocation')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {memberLots.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {t('fpo.noMemberLots')}
                  </td>
                </tr>
              ) : (
                memberLots.map(lot => {
                  const isSelected = selectedLotIds.includes(lot.id);
                  return (
                    <tr 
                      key={lot.id} 
                      onClick={() => toggleSelectLot(lot.id)}
                      className={`cursor-pointer transition-colors ${isSelected ? 'bg-agri-50/70 font-semibold' : 'hover:bg-slate-50'}`}
                    >
                      <td className="px-4 py-3">
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-agri-900" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300" />
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-700">{lot.lot_number}</td>
                      <td className="px-4 py-3 text-slate-800">{lot.farmer_name || 'Member Farmer'}</td>
                      <td className="px-4 py-3 text-slate-800">{lot.commodity} ({lot.variety})</td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">{lot.quantity_quintals} q</td>
                      <td className="px-4 py-3 text-right font-semibold text-agri-900">₹{lot.asking_price_per_quintal}/q</td>
                      <td className="px-4 py-3 text-slate-500">{lot.location_district}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Incoming Buyer Procurement Offers on FPO Bulk Lots (Selling Feature) */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {t('fpo.activeOffersTitle')}
          </h2>
          <p className="text-xs text-slate-500">
            {t('fpo.activeOffersDesc')}
          </p>
        </div>

        {offers.length === 0 ? (
          <div className="p-6 bg-white rounded-3xl border border-slate-200 text-center space-y-2">
            <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">
              {t('fpo.noOffersTitle')}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {t('fpo.noOffersDesc')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offers.map(off => {
              const isAccepted = off.status === 'ACCEPTED';
              const isPending = off.status === 'PENDING';
              return (
                <div key={off.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{off.commodity}</span>
                        <span className="text-[11px] font-mono text-slate-400">({off.offer_code})</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Buyer: <strong>{off.buyer_company_name || 'Verified Buyer'}</strong>
                      </p>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isAccepted ? 'bg-purple-100 text-purple-900 border border-purple-200' :
                      off.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {isAccepted ? 'SOLD & ACCEPTED' : off.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-2xl text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Offered Rate</span>
                      <span className="font-extrabold text-soil-900 text-sm">₹{off.offered_price_per_quintal}/q</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Quantity</span>
                      <span className="font-bold text-slate-800">{off.quantity_quintals} quintals</span>
                    </div>
                    <div className="col-span-2 pt-1 border-t border-slate-200/60 flex justify-between items-center text-[11px]">
                      <span className="text-slate-500">Gross Deal Value:</span>
                      <strong className="text-agri-950 text-xs">₹{(off.offered_price_per_quintal * off.quantity_quintals).toLocaleString('en-IN')}</strong>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 space-y-0.5">
                    <div><strong>Payment:</strong> {off.payment_terms}</div>
                    <div><strong>Logistics:</strong> {off.delivery_terms}</div>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    {isPending ? (
                      <div className="flex items-center gap-2 w-full">
                        <button
                          onClick={() => handleAcceptOffer(off)}
                          className="flex-1 py-2 rounded-xl bg-agri-900 hover:bg-agri-800 text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                          <span>{t('fpo.acceptAndSell')}</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleViewPayoutSheet(off.lot_id)}
                        className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                      >
                        <DollarSign className="w-3.5 h-3.5 text-emerald-700" />
                        <span>{t('fpo.viewPayoutSheet')}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Aggregated Bulk Lots Directory */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t('fpo.aggregatedLots')}</h2>
          <p className="text-xs text-slate-500">{t('fpo.aggregatedLotsDesc')}</p>
        </div>

        {aggregatedLots.length === 0 ? (
          <EmptyState
            title={t('fpo.noAggregatedTitle')}
            description={t('fpo.noAggregatedDesc')}
            type="INFO"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aggregatedLots.map(agg => {
              const isSold = agg.status === 'SOLD';
              return (
                <div key={agg.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{agg.commodity} ({agg.variety})</span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">{agg.lot_number}</div>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isSold 
                        ? 'bg-purple-100 text-purple-900 border border-purple-200' 
                        : 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                    }`}>
                      {isSold ? 'SOLD TO BUYER' : 'AVAILABLE FOR SALE'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-2xl text-xs flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('fpo.totalVolume')}</span>
                      <span className="font-extrabold text-slate-900">{agg.quantity_quintals} q ({(agg.quantity_quintals / 10).toFixed(1)} Tonnes)</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('farmer.askingRate')}</span>
                      <span className="font-extrabold text-agri-900">₹{agg.asking_price_per_quintal}/q</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500 font-medium">
                      Location: <strong>{agg.location_district}</strong>
                    </span>
                    <button
                      onClick={() => handleViewPayoutSheet(agg.id)}
                      className="text-xs font-bold text-agri-800 hover:text-agri-950 flex items-center gap-1"
                    >
                      <span>Member Shares</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Member Payout Sheet Modal */}
      {viewPayoutLotId && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-4 border border-slate-100">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Automated Member Payout Sheet</h3>
                <p className="text-xs text-slate-500">
                  Exact volume allocation & bank payout distribution across pooled farmers
                </p>
              </div>
              <button
                onClick={() => setViewPayoutLotId(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingAllocations ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading member allocations...</div>
            ) : memberAllocations.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No member allocations recorded for this lot.</div>
            ) : (
              <div className="space-y-3">
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden max-h-60 overflow-y-auto">
                  {memberAllocations.map(alloc => (
                    <div key={alloc.id} className="p-3.5 flex items-center justify-between text-xs bg-slate-50/50">
                      <div>
                        <div className="font-bold text-slate-900">{alloc.farmer_name}</div>
                        <div className="text-[10px] text-slate-500">{alloc.farmer_phone}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-agri-900">{alloc.allocated_quantity_quintals} q ({alloc.payout_share_pct}%)</div>
                        <div className="text-[10px] text-emerald-700 font-semibold">Direct RTGS Disbursal Ready</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-950 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                  <span>
                    Disbursement algorithm ensures zero middleman cuts: 100% of buyer payment transfers directly to farmers based on certified weighbridge slips.
                  </span>
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setViewPayoutLotId(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
