


import React, { useState, useEffect } from 'react';
import { Mail, ArrowRight, CheckCircle, Instagram, Youtube, ChevronLeft, ChevronRight, Star, Lock } from 'lucide-react';
import { NewsletterConfig, Subscriber } from '../types';

interface NewsletterProps {
  config: NewsletterConfig;
}

// Custom TikTok Icon Component
const TikTokIcon = ({ size = 24, className = "" }: { size?: number, className?: string }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
  </svg>
);

const Newsletter: React.FC<NewsletterProps> = ({ config }) => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);

  const slides = config.carouselItems || [];

  // Auto-rotate carousel
  useEffect(() => {
      if (status === 'success' && slides.length > 0) {
          const interval = setInterval(() => {
              setCurrentSlide((prev) => (prev + 1) % slides.length);
          }, 4000);
          return () => clearInterval(interval);
      }
  }, [status, slides.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) return;

    setStatus('loading');
    
    // GUARDAR SUSCRIPTOR REALMENTE
    setTimeout(() => {
      try {
        const stored = localStorage.getItem('nexa_subscribers');
        const subscribers: Subscriber[] = stored ? JSON.parse(stored) : [];
        
        if (!subscribers.some(s => s.email === email)) {
            const newSubscriber: Subscriber = {
                email: email,
                date: new Date().toISOString()
            };
            localStorage.setItem('nexa_subscribers', JSON.stringify([...subscribers, newSubscriber]));
        }
        
        setStatus('success');
        setEmail('');
        
        // Show temporary success overlay
        setShowSuccessOverlay(true);
        setTimeout(() => setShowSuccessOverlay(false), 3000);

      } catch (error) {
        console.error("Error saving subscriber", error);
        setStatus('success');
      }
    }, 1000);
  };

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  const stripHtml = (html: string) => {
    const tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  };

  // --- VISTA DE ÉXITO (CARRUSEL) ---
  if (status === 'success') {
    return (
      <div className="bg-black py-16 md:py-24 px-4 text-center text-white animate-fade-in border-t border-gray-900 relative overflow-hidden min-h-[600px] flex flex-col justify-center">
        
        {/* Decorative BG */}
        <div className="absolute top-0 left-0 w-full h-full opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>

        {/* Temporary Success Notification */}
        <div className={`absolute top-8 left-1/2 -translate-x-1/2 z-50 transition-all duration-700 ${showSuccessOverlay ? 'translate-y-0 opacity-100' : '-translate-y-10 opacity-0 pointer-events-none'}`}>
            <div className="bg-green-500 text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 font-bold uppercase tracking-widest text-xs">
                <CheckCircle size={18} className="animate-bounce" /> Suscripción Confirmada
            </div>
        </div>

        <div className="max-w-4xl mx-auto w-full relative z-10">
            <div className="mb-8">
                <h3 className="font-serif font-black text-2xl md:text-4xl uppercase tracking-tighter italic mb-2" dangerouslySetInnerHTML={{__html: config.successTitle || "Bienvenido al Club Insider"}}></h3>
                <p className="text-gray-400 text-sm font-sans tracking-widest uppercase" dangerouslySetInnerHTML={{__html: config.successMessage || "Esto es lo que recibirás pronto en tu correo"}}></p>
            </div>

            {/* CAROUSEL */}
            <div className="relative w-full aspect-[16/9] md:aspect-[21/9] bg-gray-900 rounded-lg overflow-hidden shadow-2xl border border-gray-800 group">
                
                {slides.length > 0 ? (
                    <>
                        {/* Slides */}
                        {slides.map((slide, index) => (
                            <div 
                                key={slide.id}
                                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
                            >
                                <img src={slide.image} alt="" className="w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-[3s]" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent"></div>
                                
                                <div className="absolute bottom-0 left-0 w-full p-6 md:p-10 text-left">
                                    <span className="inline-flex items-center gap-2 bg-news-red text-white text-[10px] font-black px-3 py-1 uppercase tracking-widest mb-3 rounded-sm">
                                        <Lock size={10} /> {slide.tag}
                                    </span>
                                    <h4 className="text-2xl md:text-4xl font-serif font-black leading-none tracking-tight" dangerouslySetInnerHTML={{ __html: slide.headline }}></h4>
                                </div>
                            </div>
                        ))}

                        {/* Controls */}
                        <button onClick={prevSlide} className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-2 bg-black/50 hover:bg-news-red text-white rounded-full backdrop-blur-sm transition-colors opacity-0 group-hover:opacity-100"><ChevronLeft size={24}/></button>
                        <button onClick={nextSlide} className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-2 bg-black/50 hover:bg-news-red text-white rounded-full backdrop-blur-sm transition-colors opacity-0 group-hover:opacity-100"><ChevronRight size={24}/></button>
                        
                        {/* Indicators */}
                        <div className="absolute bottom-4 right-4 z-20 flex gap-2">
                            {slides.map((_, idx) => (
                                <div key={idx} className={`h-1 rounded-full transition-all duration-300 ${idx === currentSlide ? 'w-8 bg-news-red' : 'w-2 bg-gray-600'}`}></div>
                            ))}
                        </div>
                    </>
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-500">
                        No hay contenido destacado disponible.
                    </div>
                )}
            </div>

            {/* Social Links */}
            <div className="mt-12 flex justify-center gap-8 md:gap-16 opacity-0 animate-[fade-in_1s_ease-out_0.5s_forwards]">
                  {config.socialLinks?.tiktok && (
                      <a href={config.socialLinks.tiktok} target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2 hover:-translate-y-1 transition-transform cursor-pointer">
                          <div className="p-4 bg-white/5 border border-white/10 rounded-full group-hover:bg-black group-hover:border-news-red group-hover:text-white text-gray-400 transition-all">
                            <TikTokIcon size={20} />
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 group-hover:text-white transition-colors">TikTok</span>
                      </a>
                  )}
                  {config.socialLinks?.instagram && (
                      <a href={config.socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2 hover:-translate-y-1 transition-transform cursor-pointer">
                          <div className="p-4 bg-white/5 border border-white/10 rounded-full group-hover:bg-black group-hover:border-news-red group-hover:text-white text-gray-400 transition-all">
                            <Instagram size={20} />
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 group-hover:text-white transition-colors">Instagram</span>
                      </a>
                  )}
                  {config.socialLinks?.youtube && (
                      <a href={config.socialLinks.youtube} target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2 hover:-translate-y-1 transition-transform cursor-pointer">
                          <div className="p-4 bg-white/5 border border-white/10 rounded-full group-hover:bg-black group-hover:border-news-red group-hover:text-white text-gray-400 transition-all">
                            <Youtube size={20} />
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 group-hover:text-white transition-colors">YouTube</span>
                      </a>
                  )}
            </div>
        </div>
      </div>
    );
  }

  // --- VISTA NORMAL (Formulario) ---
  return (
    <div className="bg-black text-white py-16 md:py-24 px-4 relative overflow-hidden border-t border-gray-800">
      {/* Decorative background elements */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-news-red opacity-10 blur-[100px] rounded-full pointer-events-none"></div>
      
      <div className="max-w-4xl mx-auto text-center relative z-10">
        <div className="inline-flex items-center gap-2 bg-gray-900 border border-gray-800 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-6">
           <Mail size={12} /> Newsletter
        </div>
        
        <h2 className="font-serif font-black italic text-4xl md:text-6xl uppercase tracking-tighter mb-6 leading-tight">
          <span dangerouslySetInnerHTML={{__html: config.title}}></span><br/>
          <span className="text-news-red" dangerouslySetInnerHTML={{__html: config.subtitle}}></span>
        </h2>
        
        <div 
            className="font-sans text-gray-400 text-lg md:text-xl mb-10 max-w-2xl mx-auto"
            dangerouslySetInnerHTML={{ __html: config.description }}
        />

        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4 max-w-md mx-auto">
          <input 
            type="email" 
            placeholder={stripHtml(config.placeholder)}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-grow bg-white/10 border border-white/20 text-white placeholder-gray-500 px-6 py-4 focus:outline-none focus:border-news-red focus:bg-white/5 transition-all font-sans"
            disabled={status === 'loading'}
          />
          <button 
            type="submit" 
            disabled={status === 'loading'}
            className="bg-news-red hover:bg-red-600 text-white font-bold uppercase tracking-widest px-8 py-4 flex items-center justify-center gap-2 transition-all hover:translate-x-1"
          >
            {status === 'loading' ? 'Procesando...' : <><span dangerouslySetInnerHTML={{__html: config.buttonText}}></span> <ArrowRight size={16} /></>}
          </button>
        </form>
        
        <p className="mt-6 text-[10px] text-gray-600 uppercase tracking-widest">
          Sin Spam. Solo deporte puro. Cancela cuando quieras.
        </p>
      </div>
    </div>
  );
};

export default Newsletter;