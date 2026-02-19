




import React, { useState, useEffect } from 'react';
import { Cookie, X, Shield, BarChart, Megaphone, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { CookieConfig } from '../types';

interface CookiePreferences {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
}

interface CookieBannerProps {
  config: CookieConfig;
  onOpenPrivacy: () => void;
}

const CookieBanner: React.FC<CookieBannerProps> = ({ config, onOpenPrivacy }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>({
    essential: true, // Siempre true
    analytics: false,
    marketing: false
  });
  
  // Estado para desplegar detalles de cookies esenciales
  const [showEssentialDetails, setShowEssentialDetails] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('nexa_cookie_prefs');
    if (!stored) {
      // Delay appearance for better UX
      const timer = setTimeout(() => setIsVisible(true), 1500);
      return () => clearTimeout(timer);
    } else {
        setPreferences(JSON.parse(stored));
    }
  }, []);

  const handleAcceptAll = () => {
    const allTrue = { essential: true, analytics: true, marketing: true };
    localStorage.setItem('nexa_cookie_prefs', JSON.stringify(allTrue));
    localStorage.setItem('nexa_cookies_accepted', 'true');
    setPreferences(allTrue);
    setIsVisible(false);
    setShowSettings(false);
  };

  const handleSavePreferences = () => {
    localStorage.setItem('nexa_cookie_prefs', JSON.stringify(preferences));
    localStorage.setItem('nexa_cookies_accepted', 'true');
    setIsVisible(false);
    setShowSettings(false);
  };

  const togglePreference = (key: keyof CookiePreferences) => {
    if (key === 'essential') return;
    setPreferences(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const stripHtml = (html: string) => {
      const tmp = document.createElement("DIV");
      tmp.innerHTML = html;
      return tmp.textContent || tmp.innerText || "";
  };

  // --- RENDERIZADO DEL MODAL DE CONFIGURACIÓN ---
  if (showSettings) {
      return (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white w-full max-w-2xl rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                
                {/* Header */}
                <div className="bg-black text-white p-6 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                        <Cookie className="text-news-red" />
                        <h3 className="font-serif font-black text-xl uppercase tracking-widest" dangerouslySetInnerHTML={{__html: config.title}}></h3>
                    </div>
                    <button onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto bg-gray-50 flex-grow space-y-4">
                    <div className="text-sm text-gray-600 mb-6" dangerouslySetInnerHTML={{__html: config.description}}></div>

                    {/* Essential */}
                    <div className="bg-white border border-gray-200 p-4 rounded-lg flex flex-col gap-4">
                        <div className="flex items-start gap-4">
                            <div className="p-2 bg-gray-100 rounded text-gray-500"><Shield size={20}/></div>
                            <div className="flex-grow">
                                <div className="flex items-center justify-between mb-1">
                                    <span className="font-bold text-sm uppercase tracking-wide" dangerouslySetInnerHTML={{__html: config.essentialTitle || "Estrictamente Necesarias"}}></span>
                                    <span className="text-[10px] font-bold uppercase text-green-600 bg-green-50 px-2 py-1 rounded border border-green-100">Siempre Activas</span>
                                </div>
                                <p className="text-xs text-gray-500 leading-relaxed mb-2" dangerouslySetInnerHTML={{__html: config.essentialDescription || "Necesarias para que la web funcione..."}}></p>
                                
                                <button 
                                    onClick={() => setShowEssentialDetails(!showEssentialDetails)}
                                    className="text-[10px] font-bold uppercase text-news-red hover:underline flex items-center gap-1"
                                >
                                    {showEssentialDetails ? 'Ocultar detalles' : '¿Qué cookies son estas?'}
                                    {showEssentialDetails ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                                </button>
                            </div>
                        </div>

                        {/* Detalles Desplegables */}
                        {showEssentialDetails && (
                            <div className="ml-12 mt-2 bg-gray-50 p-3 rounded border border-gray-100 animate-fade-in">
                                <p className="text-[10px] font-bold text-gray-500 mb-2 uppercase">Cookies Técnicas utilizadas:</p>
                                <div className="space-y-2 cookie-details-content" dangerouslySetInnerHTML={{__html: config.essentialDetails || ""}}>
                                    {/* Content rendered from config */}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Analytics */}
                    <div className="bg-white border border-gray-200 p-4 rounded-lg flex items-start gap-4">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded"><BarChart size={20}/></div>
                        <div className="flex-grow">
                            <div className="flex items-center justify-between mb-1">
                                <span className="font-bold text-sm uppercase tracking-wide">Analíticas y Rendimiento</span>
                                {/* Toggle Switch */}
                                <button 
                                    onClick={() => togglePreference('analytics')}
                                    className={`w-10 h-5 rounded-full relative transition-colors duration-300 ${preferences.analytics ? 'bg-news-red' : 'bg-gray-300'}`}
                                >
                                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all duration-300 ${preferences.analytics ? 'left-6' : 'left-1'}`}></div>
                                </button>
                            </div>
                            <p className="text-xs text-gray-500 leading-relaxed">Nos ayudan a entender cómo usas la web para mejorar el diseño y los artículos más leídos. Los datos son anónimos.</p>
                        </div>
                    </div>

                    {/* Marketing */}
                    <div className="bg-white border border-gray-200 p-4 rounded-lg flex items-start gap-4">
                        <div className="p-2 bg-purple-50 text-purple-600 rounded"><Megaphone size={20}/></div>
                        <div className="flex-grow">
                            <div className="flex items-center justify-between mb-1">
                                <span className="font-bold text-sm uppercase tracking-wide">Publicidad y Marketing</span>
                                {/* Toggle Switch */}
                                <button 
                                    onClick={() => togglePreference('marketing')}
                                    className={`w-10 h-5 rounded-full relative transition-colors duration-300 ${preferences.marketing ? 'bg-news-red' : 'bg-gray-300'}`}
                                >
                                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all duration-300 ${preferences.marketing ? 'left-6' : 'left-1'}`}></div>
                                </button>
                            </div>
                            <p className="text-xs text-gray-500 leading-relaxed">Permiten mostrarte publicidad relevante basada en tus intereses y navegación.</p>
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="p-4 bg-white border-t border-gray-200 flex flex-col md:flex-row gap-3 justify-end">
                    <button 
                        onClick={handleAcceptAll}
                        className="text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-black px-4 py-3 transition-colors"
                    >
                        Aceptar Todas
                    </button>
                    <button 
                        onClick={handleSavePreferences}
                        className="bg-black text-white px-6 py-3 rounded text-xs font-bold uppercase tracking-widest hover:bg-news-red transition-colors flex items-center justify-center gap-2"
                    >
                        <Check size={16} /> Guardar Preferencias
                    </button>
                </div>
            </div>
        </div>
      );
  }

  // --- RENDERIZADO DEL BANNER INFERIOR ---
  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 w-full z-[150] p-4 animate-fade-in">
      <div className="max-w-5xl mx-auto bg-black/95 backdrop-blur-md text-white p-6 rounded-lg shadow-2xl border border-gray-800 flex flex-col md:flex-row items-center gap-6 justify-between">
        <div className="flex items-start gap-4">
           <div className="bg-gray-800 p-3 rounded-full hidden md:block shrink-0">
              <Cookie size={24} className="text-news-red" />
           </div>
           <div>
              <h4 className="font-serif font-bold text-lg mb-1" dangerouslySetInnerHTML={{__html: config.title}}></h4>
              <p className="text-sm text-gray-300 font-sans leading-relaxed">
                 <span dangerouslySetInnerHTML={{__html: stripHtml(config.description).substring(0, 150) + "..."}}></span>{' '}
                 <button onClick={onOpenPrivacy} className="text-news-red underline decoration-1 underline-offset-2 hover:text-white transition-colors cursor-pointer" dangerouslySetInnerHTML={{__html: config.privacyLinkText}}></button>
              </p>
           </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 w-full md:w-auto mt-2 md:mt-0">
            <button 
              onClick={() => setShowSettings(true)}
              className="flex-1 md:flex-none py-3 px-6 rounded text-xs font-bold uppercase tracking-widest text-gray-300 hover:text-white border border-gray-700 hover:border-gray-500 transition-all bg-gray-900/50"
              dangerouslySetInnerHTML={{__html: config.settingsButtonText}}
            >
            </button>
            <button 
              onClick={handleAcceptAll}
              className="flex-1 md:flex-none bg-white text-black py-3 px-8 rounded text-xs font-bold uppercase tracking-widest hover:bg-news-red hover:text-white transition-colors shadow-lg border border-white"
              dangerouslySetInnerHTML={{__html: config.acceptButtonText}}
            >
            </button>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;