import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Plus, 
  ShieldCheck, 
  Award, 
  Handshake, 
  CheckCircle2, 
  AlertTriangle, 
  FileText,
  Search,
  PackageCheck
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.js';
import { useDemo } from '../contexts/DemoContext.js';
import { useLanguage } from '../contexts/LanguageContext.js';
import { StatCard } from '../components/common/StatCard.js';
import { DataSourceBadge } from '../components/common/DataSourceBadge.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { CreateRequirementModal } from '../components/buyers/CreateRequirementModal.js';
import { MatchScoreModal } from '../components/buyers/MatchScoreModal.js';
import { BuyerRequirement, CropLot, MatchResult, Offer } from '../types/index.js';

export const BuyerPortal: React.FC = () => {
  const { currentUser } = useAuth();
  const { isDemoMode } = useDemo();
  const { t, language } = useLanguage();

  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [availableLots, setAvailableLots] = useState<CropLot[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);

  const [createReqOpen, setCreateReqOpen] = useState(false);
  const [makeOfferLot, setMakeOfferLot] = useState<CropLot | null>(null);
  const [offerPrice, setOfferPrice] = useState<number>(2800);
  const [offerQty, setOfferQty] = useState<number>(50);
  const [submittingOffer, setSubmittingOffer] = useState(false);

  const [showKYCModal, setShowKYCModal] = useState(false);
  const [gstin, setGstin] = useState(currentUser?.profile?.gstin || '');
  const [apmcLicense, setApmcLicense] = useState(currentUser?.profile?.apmc_license_no || '');
  const [companyName, setCompanyName] = useState(currentUser?.profile?.company_name || currentUser?.name || 'Demo Buyer One');

  const loadBuyerData = async () => {
    setLoading(true);
    try {
      const buyerId = currentUser?.id || 'usr_buyer_01';
      const reqRes = await fetch(`/api/buyers/requirements?buyerId=${buyerId}&includeDemo=${isDemoMode}`);
      const reqData = await reqRes.json();
      if (reqData.success) setRequirements(reqData.data);

      const lotsRes = await fetch(`/api/lots?status=AVAILABLE&includeDemo=${isDemoMode}`);
      const lotsData = await lotsRes.json();
      if (lotsData.success) {
        // Include both individual farmer lots and FPO aggregated bulk lots that are AVAILABLE
        setAvailableLots(lotsData.data.filter((l: CropLot) => l.status === 'AVAILABLE'));
      }

      const offersRes = await fetch(`/api/offers?userId=${buyerId}`);
      const offersData = await offersRes.json();
      if (offersData.success) setOffers(offersData.data);
    } catch (err) {
      console.error('Error fetching buyer data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuyerData();
  }, [currentUser?.id, isDemoMode]);

  const handleKYCSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/buyers/kyc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyerId: currentUser?.id || 'usr_buyer_01',
          companyName,
          gstin,
          apmcLicenseNo: apmcLicense,
          district: currentUser?.profile?.district || 'Nashik'
        })
      });
      const data = await res.json();
      if (data.success) {
        setShowKYCModal(false);
        loadBuyerData();
      }
    } catch (err) {
      console.error('Error submitting KYC:', err);
    }
  };

  const handleCreateOffer = async (lot: CropLot) => {
    setSubmittingOffer(true);
    try {
      const res = await fetch('/api/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lot_id: lot.id,
          buyer_id: currentUser?.id || 'usr_buyer_01',
          seller_id: lot.farmer_id,
          offered_price_per_quintal: offerPrice,
          quantity_quintals: offerQty,
          delivery_terms: 'Farmgate Pickup by Buyer',
          payment_terms: '100% RTGS within 24h of weighbridge slip',
          is_demo: isDemoMode
        })
      });
      const data = await res.json();
      if (data.success) {
        setMakeOfferLot(null);
        loadBuyerData();
      }
    } catch (err) {
      console.error('Error creating offer:', err);
    } finally {
      setSubmittingOffer(false);
    }
  };

  const isVerified = currentUser?.profile?.verification_status === 'VERIFIED';
  const kycStatus = currentUser?.profile?.verification_status || 'UNVERIFIED';
  const trustScore = currentUser?.profile?.trust_score;

  return (
    <div className="space-y-8 pb-12">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-soil-900 via-soil-800 to-soil-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-amber-300 text-xs font-bold uppercase tracking-wider">
                {t('buyer.title')}
              </span>
              <DataSourceBadge isDemo={isDemoMode} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
              {currentUser?.profile?.company_name || currentUser?.name || 'Verified Buyer'}
            </h1>
            <p className="text-xs sm:text-sm text-amber-200/80 mt-1">
              {currentUser?.profile?.district || 'Maharashtra'} • GSTIN: {currentUser?.profile?.gstin || 'Not registered'} • APMC Lic: {currentUser?.profile?.apmc_license_no || 'Pending'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setCreateReqOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-soil-950 text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{t('buyer.createRequirement')}</span>
            </button>
            <button
              onClick={() => setShowKYCModal(true)}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 backdrop-blur transition-all flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              <span>{t('buyer.updateKYC')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t('buyer.kycStatus')}
          value={kycStatus}
          subtitle={isVerified ? 'Fully verified APMC license' : 'Pending verification'}
          icon={<ShieldCheck className="w-5 h-5 text-soil-700" />}
          variant="soil"
        />

        <StatCard
          title={t('buyer.trustScore')}
          value={trustScore !== null && trustScore !== undefined ? `${trustScore}/100` : 'Unavailable'}
          subtitle={
            trustScore !== null && trustScore !== undefined 
              ? 'Derived strictly from completed order history' 
              : 'Requires min 3 completed transactions'
          }
          icon={<Award className="w-5 h-5 text-soil-700" />}
          variant="soil"
        />

        <StatCard
          title={t('buyer.activeReqs')}
          value={requirements.length}
          subtitle={`${requirements.filter(r => r.status === 'OPEN').length} open requirements`}
          icon={<FileText className="w-5 h-5 text-soil-700" />}
          variant="soil"
        />

        <StatCard
          title={t('buyer.issuedOffers')}
          value={offers.length}
          subtitle={`${offers.filter(o => o.status === 'ACCEPTED').length} accepted orders`}
          icon={<Handshake className="w-5 h-5 text-soil-700" />}
          variant="soil"
        />
      </div>

      {/* Section 1: Active Buying Requirements */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('buyer.requirements')}</h2>
            <p className="text-xs text-slate-500">{t('buyer.requirementsDesc')}</p>
          </div>
          <button
            onClick={() => setCreateReqOpen(true)}
            className="text-xs font-bold text-soil-700 hover:text-soil-900 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('buyer.createRequirement')}</span>
          </button>
        </div>

        {requirements.length === 0 ? (
          <EmptyState
            title={t('buyer.noReqsTitle')}
            description={t('buyer.noReqsDesc')}
            actionLabel={t('buyer.createRequirement')}
            onAction={() => setCreateReqOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {requirements.map(req => (
              <div key={req.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[11px] font-bold text-slate-400 font-mono">{req.requirement_code}</span>
                    <DataSourceBadge isDemo={req.is_demo === 1} />
                  </div>

                  <h3 className="text-base font-bold text-slate-900">{req.commodity}</h3>
                  <p className="text-xs text-slate-500 font-medium">{req.variety} • {req.grade_required}</p>

                  <div className="grid grid-cols-2 gap-2 mt-4 p-3 bg-slate-50 rounded-xl text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">{t('buyer.targetQty')}</span>
                      <span className="font-bold text-slate-800">{req.min_quantity} - {req.max_quantity} q</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">{t('buyer.priceCeiling')}</span>
                      <span className="font-extrabold text-soil-900">₹{req.max_price_per_quintal}/q</span>
                    </div>
                  </div>

                  <div className="mt-3 text-[11px] text-slate-600 space-y-1">
                    <div><strong>{t('buyer.delivery')}:</strong> {req.delivery_district} ({req.delivery_deadline})</div>
                    <div><strong>{t('buyer.logistics')}:</strong> {req.logistics_by === 'BUYER' ? t('buyer.buyerPickup') : t('buyer.sellerDeliver')}</div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    {req.status}
                  </span>
                  <span className="text-[11px] text-slate-500 truncate max-w-[150px]">
                    {req.payment_terms}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Compatible Farmer Produce Lots */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t('buyer.matchedLots')}</h2>
          <p className="text-xs text-slate-500">{t('buyer.matchedLotsDesc')}</p>
        </div>

        {availableLots.length === 0 ? (
          <EmptyState
            title={t('buyer.noLotsTitle')}
            description={t('buyer.noLotsDesc')}
            type="INFO"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableLots.map(lot => (
              <div key={lot.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-slate-400 font-mono">{lot.lot_number}</span>
                      {lot.is_aggregated === 1 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-900 border border-blue-200 flex items-center gap-1">
                          👥 {t('buyer.fpoBulkBadge')}
                        </span>
                      )}
                    </div>
                    <DataSourceBadge isDemo={lot.is_demo === 1} />
                  </div>

                  <h3 className="text-base font-bold text-slate-900">{lot.commodity}</h3>
                  <p className="text-xs text-slate-500">{lot.variety} • {lot.grade}</p>
                  <p className="text-xs text-slate-600 mt-1 font-medium">
                    {lot.is_aggregated === 1 ? `👥 ${t('buyer.pooledBy')} ${lot.farmer_name || 'FPO'}` : `${lot.farmer_name || 'Farmer'}`} ({lot.location_district})
                  </p>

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
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => {
                      setMakeOfferLot(lot);
                      setOfferPrice(lot.asking_price_per_quintal);
                      setOfferQty(lot.quantity_quintals);
                    }}
                    className="w-full py-2 rounded-xl bg-soil-800 hover:bg-soil-900 text-white text-xs font-bold shadow-sm transition-all text-center"
                  >
                    {t('buyer.makeOffer')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* KYC Profile Modal */}
      {showKYCModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Business KYC Verification</h3>
            <p className="text-xs text-slate-500">
              Submit your GSTIN and APMC trader license for admin review.
            </p>
            <form onSubmit={handleKYCSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Trade Name</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={e => setCompanyName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN Number</label>
                <input
                  type="text"
                  value={gstin}
                  onChange={e => setGstin(e.target.value.toUpperCase())}
                  placeholder="e.g. 27AAACM1234F1Z8"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono font-medium uppercase"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">APMC License Number</label>
                <input
                  type="text"
                  value={apmcLicense}
                  onChange={e => setApmcLicense(e.target.value)}
                  placeholder="e.g. MSAMB-LIC-NSK-2024-88"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono font-medium"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowKYCModal(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold bg-soil-800 text-white rounded-xl shadow-sm"
                >
                  Submit for Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Make Offer Modal */}
      {makeOfferLot && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">{t('buyer.makeProcurementOffer')}</h3>
            <p className="text-xs text-slate-500">
              Lot: {makeOfferLot.lot_number} ({makeOfferLot.commodity} - {makeOfferLot.variety})
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t('buyer.offeredPrice')}</label>
                <input
                  type="number"
                  value={offerPrice}
                  onChange={e => setOfferPrice(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-soil-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t('farmer.availableQty')} (quintals)</label>
                <input
                  type="number"
                  value={offerQty}
                  onChange={e => setOfferQty(parseFloat(e.target.value) || 1)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600">
                {t('buyer.totalValue')}: <strong>₹{(offerPrice * offerQty).toLocaleString('en-IN')}</strong>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMakeOfferLot(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 font-semibold"
                >
                  {t('buyer.cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => handleCreateOffer(makeOfferLot)}
                  disabled={submittingOffer}
                  className="px-4 py-1.5 text-xs font-bold bg-soil-800 text-white rounded-xl shadow-sm"
                >
                  {submittingOffer ? t('buyer.submitting') : t('buyer.sendOffer')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateRequirementModal
        isOpen={createReqOpen}
        onClose={() => setCreateReqOpen(false)}
        onRequirementCreated={loadBuyerData}
      />
    </div>
  );
};
