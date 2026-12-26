import React, { useState, useEffect } from 'react';
import { Navbar } from './components/common/Navbar.js';
import { LandingPage } from './views/LandingPage.js';
import { FarmerDashboard } from './views/FarmerDashboard.js';
import { MarketIntelligenceView } from './views/MarketIntelligenceView.js';
import { OpportunityComparisonView } from './views/OpportunityComparisonView.js';
import { BuyerPortal } from './views/BuyerPortal.js';
import { FPODashboard } from './views/FPODashboard.js';
import { AdminPortal } from './views/AdminPortal.js';
import { GroundedAssistantDrawer } from './components/ai/GroundedAssistantDrawer.js';
import { useAuth } from './contexts/AuthContext.js';
import { useLanguage } from './contexts/LanguageContext.js';
import { Sprout, Bot, ShieldCheck } from 'lucide-react';

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<string>('landing');
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [viewParams, setViewParams] = useState<any>(null);
  const { currentUser, isAuthenticated, setLoginModalOpen } = useAuth();
  const { t } = useLanguage();

  // Role guard: Ensure users only see authorized views for their active role
  const handleNavigate = (view: string, extraParams?: any) => {
    // Public views
    if (view === 'landing' || view === 'market') {
      setCurrentView(view);
      setViewParams(extraParams || null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Auth required views
    if (!isAuthenticated || !currentUser) {
      setLoginModalOpen(true);
      return;
    }

    // Validate role permissions
    const userRole = currentUser.role;
    if (userRole === 'farmer' && (view === 'buyer' || view === 'fpo' || view === 'admin')) {
      setCurrentView('farmer');
      return;
    }
    if (userRole === 'buyer' && (view === 'farmer' || view === 'lots' || view === 'opportunities' || view === 'fpo' || view === 'admin')) {
      setCurrentView('buyer');
      return;
    }
    if (userRole === 'fpo' && (view === 'farmer' || view === 'lots' || view === 'opportunities' || view === 'buyer' || view === 'admin')) {
      setCurrentView('fpo');
      return;
    }
    if (userRole === 'admin' && (view === 'farmer' || view === 'lots' || view === 'opportunities' || view === 'buyer' || view === 'fpo')) {
      setCurrentView('admin');
      return;
    }

    setCurrentView(view);
    setViewParams(extraParams || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Sync initial landing or role dashboard when user changes
  useEffect(() => {
    if (isAuthenticated && currentUser) {
      if (currentUser.role === 'farmer' && currentView === 'landing') {
        setCurrentView('farmer');
      } else if (currentUser.role === 'buyer' && currentView === 'landing') {
        setCurrentView('buyer');
      } else if (currentUser.role === 'fpo' && currentView === 'landing') {
        setCurrentView('fpo');
      } else if (currentUser.role === 'admin' && currentView === 'landing') {
        setCurrentView('admin');
      }
    }
  }, [currentUser?.id, isAuthenticated]);

  const renderView = () => {
    switch (currentView) {
      case 'landing':
        return <LandingPage onNavigate={handleNavigate} />;
      case 'farmer':
      case 'lots':
        return <FarmerDashboard onNavigate={handleNavigate} />;
      case 'market':
        return <MarketIntelligenceView />;
      case 'opportunities':
        return (
          <OpportunityComparisonView
            initialCommodity={viewParams?.commodity || 'Onion'}
            initialQuantity={viewParams?.quantity || 50}
            initialAskingPrice={viewParams?.askingPrice || 2750}
          />
        );
      case 'buyer':
        return <BuyerPortal />;
      case 'fpo':
        return <FPODashboard />;
      case 'admin':
        return <AdminPortal />;
      default:
        return <LandingPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fbfbfa] text-slate-900 font-sans">
      <Navbar
        currentView={currentView}
        onSelectView={handleNavigate}
        onOpenAssistant={() => setAssistantOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
        {renderView()}
      </main>

      {/* Grounded Assistant Drawer */}
      <GroundedAssistantDrawer
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />

      {/* Floating Action Button for Mobile / Instant AI Assistant */}
      <button
        onClick={() => setAssistantOpen(true)}
        className="fixed bottom-6 right-6 z-30 p-3.5 rounded-2xl bg-agri-900 hover:bg-agri-800 text-white shadow-xl shadow-agri-950/30 flex items-center gap-2 font-bold text-xs transition-all transform hover:scale-105 active:scale-95"
      >
        <Bot className="w-5 h-5 text-emerald-300" />
        <span className="hidden sm:inline">Ask Market AI</span>
      </button>

      {/* Clean Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-agri-900 flex items-center justify-center text-white text-xs font-bold">
              K
            </div>
            <span className="font-bold text-slate-800">KrishiSetu (कृषीसेतू)</span>
            <span>• Government of Maharashtra MSIS Problem Statement ID 26132</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            {isAuthenticated && currentUser?.role === 'admin' && (
              <button onClick={() => handleNavigate('admin')} className="hover:underline text-agri-900 font-semibold">
                Data Health Monitor
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
