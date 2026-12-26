import React, { useState } from 'react';
import { 
  Sprout, 
  Building2, 
  Users, 
  ShieldCheck, 
  X, 
  ArrowRight, 
  CheckCircle2, 
  LogIn,
  MapPin,
  Phone,
  Award
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.js';
import { useLanguage } from '../../contexts/LanguageContext.js';
import { User } from '../../types/index.js';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess?: (role: string) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const { availableUsers, login } = useAuth();
  const { language, t } = useLanguage();
  const [selectedRole, setSelectedRole] = useState<'farmer' | 'buyer' | 'fpo' | 'admin'>('farmer');
  const [signingInId, setSigningInId] = useState<string | null>(null);

  if (!isOpen) return null;

  const roles = [
    { id: 'farmer', label: t('auth.roles.farmer'), icon: Sprout, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    { id: 'buyer', label: t('auth.roles.buyer'), icon: Building2, color: 'text-soil-700 bg-soil-50 border-soil-200' },
    { id: 'fpo', label: t('auth.roles.fpo'), icon: Users, color: 'text-agri-800 bg-agri-50 border-agri-200' },
    { id: 'admin', label: t('auth.roles.admin'), icon: ShieldCheck, color: 'text-slate-800 bg-slate-100 border-slate-200' }
  ];

  const filteredUsers = availableUsers.filter(u => u.role === selectedRole);

  const handleSelectUser = async (user: User) => {
    setSigningInId(user.id);
    try {
      const loggedUser = await login(user.id);
      if (onLoginSuccess && loggedUser) {
        onLoginSuccess(loggedUser.role);
      }
      onClose();
    } catch (err) {
      console.error('Login error:', err);
    } finally {
      setSigningInId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-8 space-y-6 border border-slate-100 animate-in fade-in zoom-in duration-150">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-agri-900 text-white flex items-center justify-center shadow-md shadow-agri-950/20">
              <Sprout className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {t('auth.loginTitle')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('auth.loginSubtitle')}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Single-Role Selection Tabs */}
        <div className="grid grid-cols-4 gap-2 p-1 bg-slate-100 rounded-2xl border border-slate-200">
          {roles.map(r => {
            const Icon = r.icon;
            const isSelected = selectedRole === r.id;
            return (
              <button
                key={r.id}
                onClick={() => setSelectedRole(r.id as any)}
                className={`py-2 px-1 rounded-xl text-xs font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 ${
                  isSelected
                    ? 'bg-white text-agri-950 shadow-sm border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${isSelected ? 'text-agri-800' : 'text-slate-400'}`} />
                <span>{r.label}</span>
              </button>
            );
          })}
        </div>

        {/* Available Accounts for Selected Role */}
        <div className="space-y-3">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            {t('auth.selectAccount')}
          </span>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {filteredUsers.map(user => {
              const isSigningIn = signingInId === user.id;
              return (
                <div
                  key={user.id}
                  onClick={() => handleSelectUser(user)}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-agri-500 hover:shadow-md bg-slate-50 hover:bg-agri-50/40 transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-agri-950">
                        {user.name}
                      </h3>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                        {user.role}
                      </span>
                    </div>

                    {user.profile && (
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        {user.profile.district && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {user.profile.district}
                          </span>
                        )}
                        {user.profile.land_size_acres && (
                          <span>{user.profile.land_size_acres} Acres</span>
                        )}
                        {user.profile.crops_grown && (
                          <span>Crops: {user.profile.crops_grown}</span>
                        )}
                        {user.profile.company_name && (
                          <span className="font-semibold text-soil-800">{user.profile.company_name}</span>
                        )}
                        {user.profile.member_count && (
                          <span>{user.profile.member_count} Members</span>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    disabled={isSigningIn}
                    className="p-2 rounded-xl bg-white border border-slate-200 group-hover:bg-agri-900 group-hover:text-white group-hover:border-agri-900 text-slate-600 transition-all shadow-xs"
                  >
                    {isSigningIn ? (
                      <div className="w-4 h-4 border-2 border-agri-700 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Security / Single-Role Notice */}
        <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-[11px] text-emerald-950 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
          <span>
            {t('auth.singleRoleNotice')}
          </span>
        </div>
      </div>
    </div>
  );
};
