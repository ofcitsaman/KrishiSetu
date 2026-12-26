import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext.js';
import { useLanguage } from '../../contexts/LanguageContext.js';
import { useDemo } from '../../contexts/DemoContext.js';
import { 
  Sprout, 
  TrendingUp, 
  Compass, 
  Package, 
  Building2, 
  Users, 
  ShieldCheck, 
  Bot, 
  LogOut,
  LogIn,
  Menu, 
  X,
  AlertCircle,
  ChevronDown
} from 'lucide-react';
import { LoginModal } from '../auth/LoginModal.js';

interface NavbarProps {
  currentView: string;
  onSelectView: (view: string) => void;
  onOpenAssistant: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, onSelectView, onOpenAssistant }) => {
  const { currentUser, isAuthenticated, logout, loginModalOpen, setLoginModalOpen } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { isDemoMode, toggleDemoMode } = useDemo();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Filter navigation items strictly based on the logged-in user's role
  let navItems: Array<{ id: string; label: string; icon: any }> = [];

  if (!isAuthenticated || !currentUser) {
    navItems = [
      { id: 'landing', label: t('nav.home'), icon: Sprout },
      { id: 'market', label: t('nav.marketIntelligence'), icon: TrendingUp },
    ];
  } else if (currentUser.role === 'farmer') {
    navItems = [
      { id: 'farmer', label: t('nav.farmerDashboard'), icon: Sprout },
      { id: 'market', label: t('nav.marketIntelligence'), icon: TrendingUp },
      { id: 'opportunities', label: t('nav.bestOpportunities'), icon: Compass },
      { id: 'lots', label: t('nav.cropLots'), icon: Package },
    ];
  } else if (currentUser.role === 'buyer') {
    navItems = [
      { id: 'buyer', label: t('nav.buyerPortal'), icon: Building2 },
      { id: 'market', label: t('nav.marketIntelligence'), icon: TrendingUp },
    ];
  } else if (currentUser.role === 'fpo') {
    navItems = [
      { id: 'fpo', label: t('nav.fpoDashboard'), icon: Users },
      { id: 'market', label: t('nav.marketIntelligence'), icon: TrendingUp },
    ];
  } else if (currentUser.role === 'admin') {
    navItems = [
      { id: 'admin', label: t('nav.adminPortal'), icon: ShieldCheck },
      { id: 'market', label: t('nav.marketIntelligence'), icon: TrendingUp },
    ];
  }

  const handleLoginSuccess = (role: string) => {
    if (role === 'farmer') onSelectView('farmer');
    else if (role === 'buyer') onSelectView('buyer');
    else if (role === 'fpo') onSelectView('fpo');
    else if (role === 'admin') onSelectView('admin');
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
        {/* Isolated Demo Mode Indicator if enabled */}
        {isDemoMode && (
          <div className="bg-amber-500 text-amber-950 px-4 py-1 text-xs font-semibold flex items-center justify-between shadow-inner">
            <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
              <AlertCircle className="w-4 h-4 text-amber-950 flex-shrink-0" />
              <span>
                <strong>{t('badges.demo')}:</strong> {language === 'mr' ? 'चाचणी व मूल्यमापनासाठी वेगळा डेमो डेटा सक्रिय आहे.' : language === 'hi' ? 'परीक्षण व मूल्यांकन के लिए अलग डेमो डेटा सक्रिय है।' : 'Isolated sandbox data enabled.'}
              </span>
              <button 
                onClick={toggleDemoMode}
                className="ml-auto underline text-xs hover:text-white cursor-pointer font-bold"
              >
                {t('nav.disableDemo')}
              </button>
            </div>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-2">
            {/* Brand Logo & Wordmark */}
            <div 
              onClick={() => onSelectView(isAuthenticated && currentUser ? (currentUser.role === 'farmer' ? 'farmer' : currentUser.role === 'buyer' ? 'buyer' : currentUser.role === 'fpo' ? 'fpo' : 'admin') : 'landing')} 
              className="flex items-center gap-2.5 cursor-pointer group select-none flex-shrink-0"
            >
              <div className="w-10 h-10 rounded-xl bg-agri-900 flex items-center justify-center text-white shadow-md shadow-agri-900/20 group-hover:bg-agri-800 transition-colors">
                <Sprout className="w-6 h-6 text-emerald-300" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xl font-bold text-agri-900 tracking-tight">KrishiSetu</span>
                  <span className="text-xs font-bold text-agri-700 bg-agri-50 border border-agri-200 px-1.5 py-0.5 rounded font-devanagari">
                    {t('brand.marathiName')}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium hidden sm:block">
                  {t('brand.tagline')}
                </p>
              </div>
            </div>

            {/* Desktop Navigation Links (Role-Gated) */}
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectView(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-agri-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-agri-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-300' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right Action Controls: 3-Language Selector, AI Assistant, Single-Role Auth */}
            <div className="flex items-center gap-2">
              {/* Direct 3-Language Selector Button Group */}
              <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 shadow-xs">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    language === 'en'
                      ? 'bg-white text-agri-950 shadow-sm border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Switch to English"
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('mr')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all font-devanagari ${
                    language === 'mr'
                      ? 'bg-agri-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="मराठीमध्ये बदला (Switch to Marathi)"
                >
                  मराठी
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('hi')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all font-devanagari ${
                    language === 'hi'
                      ? 'bg-agri-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="हिन्दी में बदलें (Switch to Hindi)"
                >
                  हिन्दी
                </button>
              </div>

              {/* AI Assistant Button */}
              <button
                onClick={onOpenAssistant}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-950 border border-emerald-300 hover:bg-emerald-100 text-xs font-bold transition-all shadow-xs"
                title="Open Grounded Agricultural Market Assistant"
              >
                <Bot className="w-4 h-4 text-emerald-700" />
                <span className="hidden sm:inline">{t('nav.aiAssistant')}</span>
              </button>

              {/* Single-Role Login / User Profile Control */}
              {isAuthenticated && currentUser ? (
                <div className="relative">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-agri-50 border border-agri-200 text-agri-900 hover:bg-agri-100 text-xs font-semibold transition-all shadow-xs"
                  >
                    <span className="hidden md:inline font-bold">{currentUser.name.split(' ')[0]}</span>
                    <span className="uppercase text-[10px] bg-agri-900 text-white font-bold px-1.5 py-0.5 rounded">
                      {currentUser.role}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 text-xs animate-in fade-in zoom-in duration-100">
                      <div className="p-2 border-b border-slate-100">
                        <div className="font-bold text-slate-900">{currentUser.name}</div>
                        <div className="text-[11px] text-slate-500">{currentUser.phone}</div>
                        <div className="text-[10px] text-emerald-700 font-semibold uppercase mt-0.5">
                          Active Role: {currentUser.role}
                        </div>
                      </div>

                      <div className="mt-1 space-y-1">
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            setLoginModalOpen(true);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-50 font-medium flex items-center justify-between"
                        >
                          <span>{t('nav.switchRoleAccount')}</span>
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                        </button>

                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            logout();
                            onSelectView('landing');
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 font-bold flex items-center justify-between transition-colors"
                        >
                          <span>{t('nav.logOut')}</span>
                          <LogOut className="w-3.5 h-3.5 text-red-500" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => setLoginModalOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-agri-900 text-white hover:bg-agri-800 text-xs font-bold transition-all shadow-md shadow-agri-950/20 cursor-pointer"
                >
                  <LogIn className="w-4 h-4 text-emerald-300" />
                  <span>{t('nav.logIn')}</span>
                </button>
              )}

              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-4 space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                    isActive ? 'bg-agri-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Single-Role Login Modal */}
      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </>
  );
};
