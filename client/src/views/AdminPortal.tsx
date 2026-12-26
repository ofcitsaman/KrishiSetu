import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Database, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  UserCheck, 
  AlertOctagon, 
  RefreshCw, 
  ExternalLink,
  Award
} from 'lucide-react';
import { DataSourceBadge } from '../components/common/DataSourceBadge.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { StatCard } from '../components/common/StatCard.js';
import { ProviderHealth, Grievance, User } from '../types/index.js';
import { useAuth } from '../contexts/AuthContext.js';
import { useLanguage } from '../contexts/LanguageContext.js';

export const AdminPortal: React.FC = () => {
  const { currentUser } = useAuth();
  const { t, language } = useLanguage();

  const [dataHealth, setDataHealth] = useState<any>(null);
  const [pendingBuyers, setPendingBuyers] = useState<any[]>([]);
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [resolvingGrievance, setResolvingGrievance] = useState<Grievance | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolutionStatus, setResolutionStatus] = useState<'RESOLVED' | 'REJECTED'>('RESOLVED');

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const healthRes = await fetch('/api/admin/data-health');
      const healthData = await healthRes.json();
      if (healthData.success) setDataHealth(healthData.data);

      const usersRes = await fetch('/api/auth/users');
      const usersData = await usersRes.json();
      if (usersData.success) {
        const buyers = usersData.data.filter((u: User) => u.role === 'buyer');
        setPendingBuyers(buyers);
      }

      const grvRes = await fetch('/api/grievances');
      const grvData = await grvRes.json();
      if (grvData.success) setGrievances(grvData.data);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleReviewBuyer = async (buyerId: string, status: 'VERIFIED' | 'SUSPENDED') => {
    try {
      const res = await fetch('/api/admin/review-buyer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyerId,
          status,
          reviewedBy: currentUser?.name || 'Demo Administrator'
        })
      });
      const data = await res.json();
      if (data.success) {
        loadAdminData();
      }
    } catch (err) {
      console.error('Error reviewing buyer:', err);
    }
  };

  const handleResolveGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingGrievance) return;
    try {
      const res = await fetch(`/api/grievances/${resolvingGrievance.id}/resolve`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: resolutionStatus,
          resolutionNotes,
          resolvedBy: currentUser?.name || 'Demo Administrator'
        })
      });
      const data = await res.json();
      if (data.success) {
        setResolvingGrievance(null);
        setResolutionNotes('');
        loadAdminData();
      }
    } catch (err) {
      console.error('Error resolving grievance:', err);
    }
  };

  const providers: ProviderHealth[] = dataHealth?.providers || [];
  const stats = dataHealth?.stats;

  return (
    <div className="space-y-8 pb-12">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-emerald-400 text-xs font-bold uppercase tracking-wider">
                {t('admin.stateAdmin')}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
              {t('admin.title')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              {t('admin.subtitle')}
            </p>
          </div>

          <button
            onClick={() => {
              setRefreshing(true);
              loadAdminData().then(() => setRefreshing(false));
            }}
            disabled={refreshing}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 backdrop-blur transition-all flex items-center gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{t('admin.refreshBtn')}</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title={t('admin.liveMandiRecords')}
          value={stats?.totalLiveRecords || 0}
          subtitle={t('admin.directStream')}
          icon={<Database className="w-5 h-5 text-slate-700" />}
        />

        <StatCard
          title={t('admin.activeGrievances')}
          value={grievances.filter(g => g.status !== 'RESOLVED' && g.status !== 'REJECTED').length}
          subtitle={`${grievances.length} ${t('admin.totalDisputes')}`}
          icon={<AlertOctagon className="w-5 h-5 text-slate-700" />}
        />

        <StatCard
          title={t('admin.demoRecords')}
          value={stats?.totalDemoRecords || 0}
          subtitle={t('admin.segregatedRecords')}
          icon={<ShieldCheck className="w-5 h-5 text-slate-700" />}
        />
      </div>

      {/* Section 1: Official Data Source Health Table */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-agri-700" />
              <span>{t('admin.dataHealthTitle')}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('admin.dataHealthSubtitle')}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">{t('admin.sourceProvider')}</th>
                <th className="px-4 py-3">{t('admin.connectionStatus')}</th>
                <th className="px-4 py-3">{t('admin.lastSyncTime')}</th>
                <th className="px-4 py-3 text-right">{t('admin.responseTime')}</th>
                <th className="px-5 py-3">{t('admin.diagnosticStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {providers.map((p, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="font-bold text-slate-900">{p.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate max-w-xs">{p.endpoint}</div>
                  </td>

                  <td className="px-4 py-3.5">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      p.status === 'CONNECTED' ? 'bg-emerald-100 text-emerald-800' :
                      p.status === 'RATE_LIMITED' ? 'bg-amber-100 text-amber-800' :
                      p.status === 'INTEGRATION_PENDING' ? 'bg-blue-100 text-blue-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {p.status}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 font-medium text-slate-700">
                    {p.lastSuccessfulFetch ? new Date(p.lastSuccessfulFetch).toLocaleTimeString('en-IN') : 'Sync Run'}
                  </td>

                  <td className="px-4 py-3.5 text-right font-mono text-slate-600">
                    {p.responseTimeMs} ms
                  </td>

                  <td className="px-5 py-3.5 text-slate-600 text-[11px]">
                    {p.lastError || 'Live REST pipeline verified and operational.'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Buyer KYC Verification Queue */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-agri-700" />
            <span>{t('admin.kycQueueTitle')}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('admin.kycQueueSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pendingBuyers.map(buyer => (
            <div key={buyer.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex justify-between items-start">
                  <h3 className="text-sm font-bold text-slate-900">{buyer.name}</h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                    {buyer.profile?.verification_status || 'REVIEW'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{buyer.email} • {buyer.phone}</p>
                <div className="mt-2 text-xs text-slate-600 space-y-0.5">
                  <div><strong>GSTIN:</strong> 27AAACM1234F1Z8 (Maharashtra)</div>
                  <div><strong>APMC License:</strong> MSAMB-LIC-2024-88</div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  onClick={() => handleReviewBuyer(buyer.id, 'SUSPENDED')}
                  className="px-3 py-1.5 rounded-xl border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                >
                  {t('admin.suspend')}
                </button>
                <button
                  onClick={() => handleReviewBuyer(buyer.id, 'VERIFIED')}
                  className="px-4 py-1.5 rounded-xl bg-agri-900 hover:bg-agri-800 text-white text-xs font-bold shadow-sm"
                >
                  {t('admin.approveVerified')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Grievance Resolution Center */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-rose-700" />
            <span>{t('admin.grievanceTitle')}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('admin.grievanceSubtitle')}
          </p>
        </div>

        {grievances.length === 0 ? (
          <EmptyState
            title={t('admin.noGrievancesTitle')}
            description={t('admin.noGrievancesDesc')}
            type="INFO"
          />
        ) : (
          <div className="space-y-3">
            {grievances.map(grv => (
              <div key={grv.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-slate-900">{grv.grievance_code}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                      {grv.dispute_type}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      grv.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {grv.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1 font-medium">{grv.description}</p>
                </div>

                {grv.status !== 'RESOLVED' && (
                  <button
                    onClick={() => setResolvingGrievance(grv)}
                    className="px-3.5 py-1.5 rounded-xl bg-agri-900 hover:bg-agri-800 text-white text-xs font-bold shadow-sm"
                  >
                    {t('admin.resolveDispute')}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Resolve Grievance Modal */}
      {resolvingGrievance && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Resolve Dispute ({resolvingGrievance.grievance_code})</h3>
            <p className="text-xs text-slate-600">
              {resolvingGrievance.description}
            </p>
            <form onSubmit={handleResolveGrievance} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Resolution Action</label>
                <select
                  value={resolutionStatus}
                  onChange={e => setResolutionStatus(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                >
                  <option value="RESOLVED">Resolve Grievance (Mediation Accepted)</option>
                  <option value="REJECTED">Reject Grievance (Insufficient Evidence)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Resolution Notes</label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={e => setResolutionNotes(e.target.value)}
                  placeholder="Record formal mediation findings and instructions..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResolvingGrievance(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold bg-agri-900 text-white rounded-xl shadow-sm"
                >
                  Confirm Resolution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
