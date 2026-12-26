import React, { useState } from 'react';
import { 
  Bot, 
  X, 
  Send, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  ExternalLink,
  MessageSquare
} from 'lucide-react';
import { DataSourceBadge } from '../common/DataSourceBadge.js';
import { useLanguage } from '../../contexts/LanguageContext.js';

interface GroundedAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  citations?: Array<{
    market: string;
    commodity: string;
    modalPrice: number;
    arrivalDate: string;
    source: string;
    url: string;
  }>;
  retrievalSuccess?: boolean;
}

export const GroundedAssistantDrawer: React.FC<GroundedAssistantDrawerProps> = ({ isOpen, onClose }) => {
  const { language, t } = useLanguage();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: language === 'mr' 
        ? 'नमस्कार! मी कृषीसेतू सहाय्यक आहे. मी थेट अधिकृत बाजार डेटाबेसमधून अचूक बाजारभाव आणि माहिती देऊ शकतो. तुम्हाला कोणत्या पिकाचा किंवा बाजाराचा भाव हवा आहे?'
        : language === 'hi'
        ? 'नमस्कार! मैं कृषिसेतु सहायक हूँ। मैं सीधे आधिकारिक मंडी डेटाबेस से सत्यापित भाव व जानकारी दे सकता हूँ। आप किस फसल या मंडी का भाव जानना चाहते हैं?'
        : 'Namaskar! I am your KrishiSetu Market Assistant. I can look up live modal prices and official APMC records across Maharashtra. What crop or market price are you looking for today?',
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || loading) return;

    const userMsg: Message = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!queryText) setInputQuery('');
    setLoading(true);

    try {
      const res = await fetch('/api/assistant/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: textToSend,
          query: textToSend,
          language
        })
      });

      const data = await res.json();
      if (data.success && data.data) {
        const assistantMsg: Message = {
          id: `ast_${Date.now()}`,
          sender: 'assistant',
          text: data.data.answer,
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          citations: data.data.citations?.map((c: any) => ({
            market: c.market || c.marketName,
            commodity: c.commodity,
            modalPrice: c.modalPrice,
            arrivalDate: c.arrivalDate,
            source: c.source || c.sourceName,
            url: c.url || c.sourceUrl
          })),
          retrievalSuccess: data.data.retrievalSuccess
        };
        setMessages(prev => [...prev, assistantMsg]);
      } else {
        throw new Error(data.error || 'Failed to query assistant');
      }
    } catch (err: any) {
      const errorMsg: Message = {
        id: `err_${Date.now()}`,
        sender: 'assistant',
        text: 'Live data unavailable from connected source. Please verify connection and try again.',
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        retrievalSuccess: false
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    t('assistant.quickPrompt1'),
    t('assistant.quickPrompt2'),
    t('assistant.quickPrompt3'),
    t('assistant.quickPrompt4')
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between border-l border-slate-200 animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-agri-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-emerald-300">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">{t('assistant.title')}</h2>
              <p className="text-[10px] text-emerald-200/90">{t('assistant.subtitle')}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Zero-Hallucination Policy Footnote */}
        <div className="bg-emerald-50 px-4 py-2 text-[11px] text-emerald-950 border-b border-emerald-100 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
          <span>{t('assistant.policyBadge')}</span>
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-3.5 ${
                  msg.sender === 'user'
                    ? 'bg-agri-900 text-white rounded-br-none'
                    : 'bg-slate-100 text-slate-900 border border-slate-200/60 rounded-bl-none'
                }`}
              >
                <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                {/* Grounding Source Citations */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200 text-[10px] space-y-1.5">
                    <span className="font-bold text-slate-700 block uppercase tracking-wide">
                      {t('assistant.sourcesTitle')}:
                    </span>
                    {msg.citations.map((c, i) => (
                      <div key={i} className="p-2 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900">{c.market} ({c.commodity})</div>
                          <div className="text-slate-500">₹{c.modalPrice}/q • {c.arrivalDate}</div>
                        </div>
                        <a
                          href={c.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-agri-800 hover:underline flex items-center gap-0.5 font-bold"
                        >
                          <span>{c.source}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-[9px] text-slate-400 mt-1 px-1">{msg.timestamp}</span>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-slate-400 italic text-[11px] p-2 bg-slate-50 rounded-xl">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
              <span>{t('assistant.querying')}</span>
            </div>
          )}
        </div>

        {/* Quick Suggestions & Input Area */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 space-y-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(qp)}
                className="whitespace-nowrap px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-agri-400 text-slate-700 text-[10px] font-semibold transition-all shadow-xs"
              >
                {qp}
              </button>
            ))}
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={e => setInputQuery(e.target.value)}
              placeholder={t('assistant.inputPlaceholder')}
              className="flex-1 px-3.5 py-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-agri-700 shadow-xs"
            />
            <button
              type="submit"
              disabled={!inputQuery.trim() || loading}
              className="p-2.5 rounded-xl bg-agri-900 hover:bg-agri-800 text-white disabled:opacity-40 transition-all shadow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
