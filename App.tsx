import React, { useState, useEffect, useRef } from 'react';
import { Bell, Menu, Search, X, User as UserIcon, LogOut, ChevronDown, Download, Shield, Facebook, Twitter, Instagram, ChevronRight, Home, ChevronUp } from 'lucide-react';
import { NewsArticle, SiteConfig, NavItem, User, StaticPage, SideBlock } from './types';
import { dbService } from './services/dbService';
import { authService } from './services/authService';
import { DEFAULT_SITE_CONFIG } from './services/constants';
import ArticleCard from './components/ArticleCard';
import AdminDashboard from './components/AdminDashboard';
import AdminPublisher from './components/AdminPublisher';
import Newsletter from './components/Newsletter';
import CookieBanner from './components/CookieBanner';
import CommentsSection from './components/CommentsSection';
import HomepageRenderer from './components/HomepageRenderer';
import AuthModal from './components/AuthModal';
import UserProfileModal from './components/UserProfileModal';
import NotificationSystem from './components/NotificationSystem';
import ArticlePromoter from './components/ArticlePromoter';

// --- SIDE BLOCK RENDERER COMPONENTS ---
const SideBlockItem: React.FC<{ block: SideBlock }> = ({ block }) => {
  const layout = block.layout || 'square';

  // --- VERTICAL LAYOUT (Skyscraper) ---
  if (layout === 'vertical') {
      return (
        <a 
            href={block.linkUrl || '#'} 
            target="_blank" 
            rel="noopener noreferrer"
            className="block mb-6 overflow-hidden shadow-lg transition-transform hover:scale-[1.02] relative group aspect-[1/2]"
            style={{ backgroundColor: block.backgroundColor || '#FF3D00' }}
        >
            {block.imageUrl ? (
                <>
                    <img src={block.imageUrl} alt="" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent flex flex-col justify-end p-6">
                        <h4 className="font-serif font-black text-2xl uppercase leading-none text-white drop-shadow-md">{block.title}</h4>
                        {block.subtitle && <p className="text-white/80 text-xs font-bold uppercase tracking-widest mt-2">{block.subtitle}</p>}
                    </div>
                </>
            ) : (
                <div className={`w-full h-full p-6 flex flex-col items-center justify-center text-center ${block.textColor || 'text-white'}`}>
                    <h4 className="font-serif font-black text-4xl uppercase leading-none vertical-rl tracking-tighter" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>{block.title}</h4>
                    {block.subtitle && <p className="mt-4 text-xs font-bold uppercase tracking-widest opacity-90 border-t border-white/30 pt-2">{block.subtitle}</p>}
                </div>
            )}
        </a>
      );
  }

  // --- NEWS CARD LAYOUT ---
  if (layout === 'news_card') {
      return (
        <a 
            href={block.linkUrl || '#'} 
            target="_blank" 
            rel="noopener noreferrer"
            className="block mb-6 overflow-hidden shadow-md transition-transform hover:-translate-y-1 bg-white border border-gray-100"
        >
            <div className="aspect-video bg-gray-100 relative">
                {block.imageUrl && <img src={block.imageUrl} alt="" className="w-full h-full object-cover" />}
                <div className="absolute top-2 left-2 bg-black text-white text-[9px] font-bold px-2 py-1 uppercase rounded">Anuncio</div>
            </div>
            <div className="p-4">
                <h4 className="font-serif font-black text-lg uppercase leading-tight text-black">{block.title}</h4>
                {block.subtitle && <p className="mt-1 text-xs text-gray-500 font-bold uppercase">{block.subtitle}</p>}
            </div>
        </a>
      );
  }

  // --- SQUARE LAYOUT (Default) ---
  return (
    <a 
        href={block.linkUrl || '#'} 
        target="_blank" 
        rel="noopener noreferrer"
        className="block mb-6 overflow-hidden shadow-lg transition-transform hover:scale-105 aspect-square relative"
        style={{ backgroundColor: block.backgroundColor || '#FF3D00' }}
    >
        {block.imageUrl ? (
            <img src={block.imageUrl} alt="" className="w-full h-full object-cover" />
        ) : (
            <div className={`w-full h-full p-6 flex flex-col items-center justify-center text-center ${block.textColor || 'text-white'}`}>
                <h4 className="font-serif font-black text-2xl md:text-3xl uppercase leading-tight">{block.title}</h4>
                {block.subtitle && (
                    <p className="mt-2 text-xs font-bold uppercase tracking-widest opacity-90 border-t border-white/30 pt-2">{block.subtitle}</p>
                )}
            </div>
        )}
    </a>
  );
};

const SideBlockWide: React.FC<{ block: SideBlock }> = ({ block }) => {
    const layout = block.layout || 'wide_banner';

    // --- LEADERBOARD (Image Only) ---
    if (layout === 'leaderboard' && block.imageUrl) {
        return (
            <a 
                href={block.linkUrl || '#'} 
                target="_blank" 
                rel="noopener noreferrer"
                className="block mt-8 w-full shadow-sm transition-opacity hover:opacity-90"
            >
                <img src={block.imageUrl} alt={block.title} className="w-full h-auto max-h-40 object-cover" />
            </a>
        );
    }

    // --- WIDE BANNER (Text) ---
    return (
        <a 
            href={block.linkUrl || '#'} 
            target="_blank" 
            rel="noopener noreferrer"
            className="block mt-8 w-full p-8 md:p-12 text-center shadow-lg transition-transform hover:scale-[1.01]"
            style={{ backgroundColor: block.backgroundColor || '#FF3D00' }}
        >
            <h3 className={`font-serif font-black text-3xl md:text-4xl uppercase tracking-tighter ${block.textColor || 'text-white'}`}>{block.title}</h3>
            {block.subtitle && <p className={`mt-2 text-sm font-bold uppercase tracking-[0.2em] opacity-80 ${block.textColor || 'text-white'}`}>{block.subtitle}</p>}
        </a>
    );
};

const App: React.FC = () => {
  // --- STATE ---
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Navigation & Content
  const [selectedCategory, setSelectedCategory] = useState('TODAS');
  const [activeSubCategory, setActiveSubCategory] = useState<string | null>(null);
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);
  const [activePage, setActivePage] = useState<StaticPage | null>(null);

  // UI / Layout
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedMobileCategory, setExpandedMobileCategory] = useState<string | null>(null); // NEW STATE FOR ACCORDION
  const [isScrolled, setIsScrolled] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  // Modals & Admin
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  const [showPublisher, setShowPublisher] = useState(false);
  const [editingArticle, setEditingArticle] = useState<NewsArticle | null>(null);

  // PWA
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  const scrollPositionRef = useRef(0);

  // --- EFFECTS ---
  useEffect(() => {
    const loadData = async () => {
      const config = await dbService.getSiteConfig();
      setSiteConfig(config);

      const fetchedArticles = await dbService.getArticles();
      setArticles(fetchedArticles);

      const user = authService.getCurrentUser();
      setCurrentUser(user);

      // Simple routing check
      const path = window.location.hash;
      if (path.startsWith('#page-')) {
          const slug = path.replace('#page-', '');
          const page = config.pages.find(p => p.slug === slug);
          if (page) setActivePage(page);
      }
    };
    loadData();

    const handleScroll = () => {
        setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);

    const handleBeforeInstall = (e: any) => {
        e.preventDefault();
        setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  // --- HANDLERS ---
  const handleLogout = () => {
      authService.logout();
      setCurrentUser(null);
  };

  const handleInstallClick = () => {
      if (installPrompt) {
          installPrompt.prompt();
          installPrompt.userChoice.then((choiceResult: any) => {
              if (choiceResult.outcome === 'accepted') {
                  setInstallPrompt(null);
              }
          });
      }
  };

  const getHeaderDate = () => {
      if (siteConfig.headerDateOverride) return siteConfig.headerDateOverride;
      return new Date().toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };

  const updateHistory = (state: any, url: string) => {
      window.history.pushState(state, '', url);
  };

  const handleCategoryClick = (category: string) => {
      setSelectedCategory(category);
      setActiveSubCategory(null);
      setActiveArticle(null);
      setActivePage(null);
      setSearchQuery('');
      setIsSearchOpen(false);
      window.scrollTo(0, 0);
      setIsMobileMenuOpen(false);
      updateHistory({}, '/');
  };

  const handleSubCategoryClick = (category: string, sub: string) => {
      if (sub.startsWith('page:')) {
          const slug = sub.replace('page:', '');
          const page = siteConfig.pages.find(p => p.slug === slug);
          if (page) {
              setActivePage(page);
              setActiveArticle(null);
              setSelectedCategory('');
              window.scrollTo(0,0);
              setIsMobileMenuOpen(false);
          }
      } else {
          setSelectedCategory(category);
          setActiveSubCategory(sub);
          setActiveArticle(null);
          setActivePage(null);
          setSearchQuery('');
          setIsSearchOpen(false);
          window.scrollTo(0, 0);
          setIsMobileMenuOpen(false);
      }
  };

  const handleMouseEnterCategory = (category: string) => setHoveredCategory(category);
  const handleMouseLeaveCategory = () => setHoveredCategory(null);

  const isAdmin = currentUser?.role === 'admin';

  // --- CONTENT INTERLINKING HANDLER ---
  const handleContentClick = (e: React.MouseEvent<HTMLDivElement>) => {
      // Logic to intercept clicks on internal "Related Article" links
      const target = e.target as HTMLElement;
      const link = target.closest('a');
      
      if (link && link.dataset.articleId) {
          e.preventDefault();
          const articleId = link.dataset.articleId;
          const article = articles.find(a => a.id === articleId);
          if (article) {
              setActiveArticle(article);
              window.scrollTo(0, 0);
          }
      }
  };

  // --- FILTERING ---
  const filteredArticles = articles.filter(article => {
      if (searchQuery) {
          return article.headline.toLowerCase().includes(searchQuery.toLowerCase()) || 
                 article.content.toLowerCase().includes(searchQuery.toLowerCase());
      }
      if (selectedCategory !== 'TODAS') {
          if (article.category !== selectedCategory) return false;
          if (activeSubCategory && article.subCategory !== activeSubCategory) return false;
      }
      if (article.scheduledFor && new Date(article.scheduledFor) > new Date()) return false;
      return true;
  }).sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // --- DYNAMIC BACKGROUND LOGIC ---
  // Force white background for flat layout articles
  const isFlatMode = activeArticle && activeArticle.layoutMode === 'flat';
  
  const appBackgroundColor = isFlatMode
      ? '#FFFFFF' // Always pure white for flat news
      : (siteConfig.design?.backgroundColor || '#F0F2F5');

  // CRITICAL: Force body background color to match to prevent gray leaks on bounce/scroll
  useEffect(() => {
      document.body.style.backgroundColor = appBackgroundColor;
  }, [appBackgroundColor]);

  const getBadgeColor = (color: string) => {
      switch(color) {
          case 'red': return 'bg-news-red';
          case 'blue': return 'bg-news-blue';
          case 'black': return 'bg-black';
          case 'gold': return 'bg-yellow-500';
          case 'green': return 'bg-green-600';
          default: return 'bg-news-red';
      }
  };

  // --- HEADER COMPONENT ---
  const GlobalHeader = () => (
    <header className={`fixed w-full z-40 transition-all duration-300 bg-white border-b border-gray-800 ${isScrolled ? 'shadow-md py-0' : 'py-0'}`} style={{ borderColor: 'var(--news-black)' }}>
        {siteConfig.breakingNews.enabled && (
            <div className="bg-news-red text-white text-[10px] font-bold uppercase tracking-widest py-1 overflow-hidden relative">
                <div className="animate-marquee whitespace-nowrap flex items-center gap-8">
                    <span className="flex items-center gap-2"><Bell size={12} className="animate-pulse" /> ÚLTIMA HORA: {siteConfig.breakingNews.text}</span>
                    <span className="flex items-center gap-2"><Bell size={12} className="animate-pulse" /> ÚLTIMA HORA: {siteConfig.breakingNews.text}</span>
                    <span className="flex items-center gap-2"><Bell size={12} className="animate-pulse" /> ÚLTIMA HORA: {siteConfig.breakingNews.text}</span>
                </div>
            </div>
        )}
        <div className={`text-white overflow-hidden transition-all duration-300 ${isScrolled ? 'max-h-0 opacity-0' : 'max-h-10 opacity-100'}`} style={{ backgroundColor: 'var(--news-black)' }}>
            <div className="w-full px-6 md:px-12 h-10 flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
                <span dangerouslySetInnerHTML={{__html: getHeaderDate()}}></span>
                <div className="flex items-center gap-4">
                    {currentUser ? (
                        <div className="hidden md:flex items-center gap-3">
                            <button onClick={() => setIsProfileModalOpen(true)} className="text-gray-300 hover:text-white flex items-center gap-1 group"><UserIcon size={12} /><span className="group-hover:underline">Hola, {currentUser.username}</span></button>
                            <button onClick={handleLogout} className="flex items-center gap-1 hover:text-news-red transition-colors ml-2"><LogOut size={12} /> Salir</button>
                        </div>
                    ) : (
                        <button onClick={() => setIsAuthModalOpen(true)} className="hidden md:flex items-center gap-1 hover:text-news-red transition-colors"><UserIcon size={12} /> Acceder / Registrarse</button>
                    )}
                    <span className="flex items-center gap-2"><span dangerouslySetInnerHTML={{__html: siteConfig.editionText}}></span></span>
                </div>
            </div>
        </div>
        <div className="w-full px-6 md:px-12 relative bg-white">
            <div className={`flex flex-wrap items-center justify-between transition-all duration-300 gap-y-4 ${isScrolled ? 'py-2 min-h-[3rem]' : 'py-6 md:py-8 min-h-[6rem]'}`}>
                
                <div className="flex items-center gap-4 shrink-0 z-20">
                    <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden text-black hover:text-news-red transition-colors"><Menu size={24} /></button>
                    <div onClick={() => {scrollPositionRef.current = 0; setSelectedCategory('TODAS'); setActiveSubCategory(null); setSearchQuery(''); setIsSearchOpen(false); window.scrollTo(0,0); setActivePage(null); setActiveArticle(null); updateHistory({}, '/'); }} className="cursor-pointer flex items-center gap-3">
                        {isScrolled ? <span className="font-head text-3xl tracking-tighter text-[var(--news-black)]" style={{ fontWeight: 'var(--font-head-weight)', fontStyle: 'var(--font-head-style)' }} dangerouslySetInnerHTML={{__html: siteConfig.siteName + '.'}}></span> : <div className="flex flex-col"><h1 className="font-head text-5xl md:text-8xl tracking-tighter leading-[0.8] text-[var(--news-black)]" style={{ fontWeight: 'var(--font-head-weight)', fontStyle: 'var(--font-head-style)' }}><span dangerouslySetInnerHTML={{__html: siteConfig.siteName}}></span><span className="text-news-red">.</span></h1><span className="text-[10px] tracking-[0.4em] uppercase font-bold text-gray-400 ml-1 mt-1 font-body hidden md:block" dangerouslySetInnerHTML={{__html: siteConfig.tagline}}></span></div>}
                    </div>
                </div>

                <nav className="hidden md:flex flex-1 flex-wrap items-center justify-center gap-x-8 gap-y-2 mx-8 z-10">
                    <button onClick={() => {scrollPositionRef.current = 0; setSelectedCategory('TODAS'); setActiveSubCategory(null); setIsSearchOpen(false); setActivePage(null); setActiveArticle(null); updateHistory({}, '/');}} className={`text-sm font-bold uppercase tracking-widest hover:text-news-red transition-colors font-body ${selectedCategory === 'TODAS' && !searchQuery && !activePage && !activeArticle ? 'text-news-red underline underline-offset-4 decoration-2' : 'text-gray-600'}`}>Portada</button>
                    {(siteConfig.navigation || []).map((navItem) => (
                        <div key={navItem.id} className="relative flex items-center py-2 group/nav" onMouseEnter={() => handleMouseEnterCategory(navItem.label)} onMouseLeave={handleMouseLeaveCategory}>
                            <button onClick={() => handleCategoryClick(navItem.label)} className={`text-sm font-bold uppercase tracking-widest hover:text-news-red transition-colors flex items-center gap-1 font-body ${selectedCategory === navItem.label && !searchQuery ? 'text-news-red' : 'text-gray-600'}`}><span dangerouslySetInnerHTML={{__html: navItem.label}}></span>{navItem.subItems && navItem.subItems.length > 0 && <ChevronDown size={10} className={`transition-transform duration-300 ${hoveredCategory === navItem.label ? 'rotate-180' : ''}`} />}</button>
                            {hoveredCategory === navItem.label && navItem.subItems && navItem.subItems.length > 0 && (
                                <div className="absolute top-full left-1/2 -translate-x-1/2 min-w-[200px] pt-4 z-50 animate-fade-in">
                                    <div className="bg-white border border-gray-200 shadow-xl flex flex-col py-2 rounded-[var(--border-radius)]">
                                        {navItem.subItems.map((sub) => (<button key={sub} onClick={(e) => { e.stopPropagation(); handleSubCategoryClick(navItem.label, sub); }} className="px-6 py-3 text-left text-xs font-bold uppercase tracking-widest hover:bg-gray-50 hover:text-news-red text-gray-700 transition-colors whitespace-nowrap border-l-2 border-transparent hover:border-news-red font-body" dangerouslySetInnerHTML={{ __html: sub.startsWith('page:') ? (siteConfig.pages.find(p => p.slug === sub.replace('page:',''))?.title || sub) : sub }}></button>))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </nav>

                <div className="flex items-center gap-4 shrink-0 z-20">
                    {installPrompt && <button onClick={handleInstallClick} className="hidden md:flex items-center gap-2 bg-[var(--news-black)] text-white px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-news-red transition-colors rounded-[var(--border-radius)]"><Download size={14} /> App</button>}
                    {isAdmin && <button onClick={() => setShowDashboard(true)} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-black border border-transparent hover:border-black group" title="Panel de Control NEXA"><Shield size={20} className="group-hover:text-news-red transition-colors" /></button>}
                    <button onClick={() => { setIsSearchOpen(!isSearchOpen); if(isSearchOpen) setSearchQuery(''); }} className={`p-2 hover:bg-gray-100 rounded-full transition-colors ${isSearchOpen ? 'bg-black text-white hover:bg-black' : ''}`}>{isSearchOpen ? <X size={20} /> : <Search size={20} />}</button>
                </div>
            </div>
            {isSearchOpen && (
                <div className="absolute top-full left-0 w-full bg-white border-b border-t border-gray-100 shadow-lg animate-fade-in z-30 px-6 py-6 md:px-8">
                        <div className="flex items-center gap-4 max-w-4xl mx-auto">
                        <Search size={24} className="text-gray-300" />
                        <input autoFocus type="text" placeholder="Buscar noticias, autores, temas..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="flex-grow text-2xl md:text-3xl font-head font-black uppercase outline-none placeholder:text-gray-200" style={{ fontFamily: 'var(--font-head)' }} />
                        {searchQuery && <button onClick={() => setSearchQuery('')} className="text-gray-400 hover:text-black"><X size={24} /></button>}
                        </div>
                </div>
            )}
        </div>
    </header>
  );

  // --- RENDER ---
  return (
    <div className={`min-h-screen transition-colors duration-500`} style={{ 
        backgroundColor: appBackgroundColor, // USAR COLOR DINÁMICO
        '--news-black': siteConfig.design?.headerColor || '#0A0A0A',
        '--news-red': siteConfig.design?.accentColor || '#FF3D00',
        '--news-blue': '#2563EB',
        '--font-head': siteConfig.design?.fontHead || 'Exo 2, sans-serif',
        '--font-body': siteConfig.design?.fontBody || 'Rajdhani, sans-serif',
        '--border-radius': siteConfig.design?.borderRadius || '0px',
        '--base-font-size': siteConfig.design?.baseFontSize || '16px',
        '--font-head-weight': siteConfig.design?.headlineWeight || '900',
        '--font-head-style': siteConfig.design?.headlineStyle || 'italic',
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--base-font-size)'
    } as React.CSSProperties}>
      
      {/* --- NEW MOBILE MENU IMPLEMENTATION --- */}
      <div className={`fixed inset-0 z-[100] bg-white transform transition-transform duration-500 ease-out flex flex-col ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-white sticky top-0 z-10">
              <span className="font-serif font-black text-3xl italic tracking-tighter" style={{ fontFamily: 'var(--font-head)' }}>
                  {siteConfig.siteName}<span className="text-news-red">.</span>
              </span>
              <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
                  <X size={24} />
              </button>
          </div>
          <div className="flex-grow overflow-y-auto p-6 space-y-2 bg-white">
              <button 
                  onClick={() => handleCategoryClick('TODAS')}
                  className={`w-full text-left py-4 text-xl font-serif font-black uppercase tracking-tight flex items-center justify-between border-b border-gray-100 ${selectedCategory === 'TODAS' ? 'text-news-red' : 'text-black'}`}
              >
                  Portada
              </button>
              {siteConfig.navigation.map((item) => (
                  <div key={item.id} className="border-b border-gray-100 last:border-0">
                      <div className="flex items-center justify-between">
                          <button 
                              onClick={() => handleCategoryClick(item.label)}
                              className={`flex-grow text-left py-4 text-xl font-serif font-black uppercase tracking-tight ${selectedCategory === item.label ? 'text-news-red' : 'text-black'}`}
                          >
                              {item.label}
                          </button>
                          {item.subItems.length > 0 && (
                              <button 
                                onClick={() => setExpandedMobileCategory(expandedMobileCategory === item.id ? null : item.id)}
                                className="p-3 text-gray-400 active:bg-gray-50 rounded-full"
                              >
                                  {expandedMobileCategory === item.id ? <ChevronUp size={24}/> : <ChevronDown size={24}/>}
                              </button>
                          )}
                      </div>
                      
                      {/* Accordion Logic */}
                      <div className={`overflow-hidden transition-all duration-300 ${expandedMobileCategory === item.id ? 'max-h-96 opacity-100 mb-4' : 'max-h-0 opacity-0'}`}>
                          <div className="pl-4 space-y-1 bg-gray-50/50 rounded-lg p-2">
                              {item.subItems.map(sub => {
                                  const displayLabel = sub.startsWith('page:') 
                                    ? (siteConfig.pages.find(p => p.slug === sub.replace('page:', ''))?.title || sub.replace('page:', '')) 
                                    : sub;
                                  return (
                                    <button 
                                        key={sub}
                                        onClick={() => handleSubCategoryClick(item.label, sub)}
                                        className="block w-full text-left py-2 px-2 text-sm font-bold text-gray-600 uppercase hover:text-news-red hover:bg-gray-100 rounded transition-colors"
                                    >
                                        {displayLabel}
                                    </button>
                                  );
                              })}
                          </div>
                      </div>
                  </div>
              ))}
          </div>
          <div className="p-6 bg-gray-50 border-t border-gray-200">
              {currentUser ? (
                  <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center font-bold">
                              {currentUser.username.charAt(0).toUpperCase()}
                          </div>
                          <div>
                              <p className="font-bold text-sm">{currentUser.name}</p>
                              <button onClick={handleLogout} className="text-xs text-red-500 font-bold uppercase hover:underline">Cerrar Sesión</button>
                          </div>
                      </div>
                  </div>
              ) : (
                  <button onClick={() => {setIsAuthModalOpen(true); setIsMobileMenuOpen(false);}} className="w-full bg-black text-white py-3 rounded-lg font-bold uppercase tracking-widest flex items-center justify-center gap-2 mb-4">
                      <UserIcon size={16} /> Iniciar Sesión
                  </button>
              )}
          </div>
      </div>

      <GlobalHeader />
      
      {/* SCALING: Increased top padding to push content down from header */}
      <div className="pt-52 md:pt-64 pb-20 px-2 md:px-8 max-w-[1600px] mx-auto min-h-screen">
         
         {/* INDICADOR DE SECCIÓN (Breadcrumb) */}
         {!activeArticle && !searchQuery && !activePage && selectedCategory !== 'TODAS' && (
             <div className="mb-4 md:mb-8 animate-fade-in">
                 <div className="inline-flex items-center gap-2 border-b-2 border-news-red pb-1">
                     <span className="text-news-red text-xs font-black uppercase tracking-widest leading-none">{selectedCategory}</span>
                     {activeSubCategory && (
                         <>
                            <ChevronRight size={10} className="text-gray-400" />
                            <span className="text-black text-xs font-bold uppercase tracking-widest leading-none">{activeSubCategory.replace('page:', '')}</span>
                         </>
                     )}
                 </div>
             </div>
         )}

         {activeArticle ? (
             <div className={`animate-fade-in flex flex-col lg:flex-row gap-8 items-start ${activeArticle.layoutAlignment === 'left' ? 'justify-between' : 'justify-center'}`}>
                 
                 {/* LEFT SIDE BLOCKS (Desktop) - Only show if alignment is NOT left (otherwise it conflicts visually with the main goal of left alignment) */}
                 {activeArticle.layoutAlignment !== 'left' && activeArticle.sideBlocks && activeArticle.sideBlocks.some(b => b.position === 'left') && (
                     <aside className="hidden lg:flex flex-col gap-6 w-64 shrink-0 sticky top-48">
                         {activeArticle.sideBlocks.filter(b => b.position === 'left').map(block => (
                             <SideBlockItem key={block.id} block={block} />
                         ))}
                     </aside>
                 )}

                 <div className={`flex-grow ${activeArticle.layoutAlignment === 'left' ? 'w-full lg:w-[66%] max-w-none lg:pr-12' : 'max-w-4xl w-full'}`}>
                    <article 
                        className={`w-full overflow-hidden mb-12 ${activeArticle.contentWidth === 'wide' ? 'max-w-6xl' : ''} ${
                            isFlatMode 
                                ? 'shadow-none border-none bg-transparent' // FLAT MODE
                                : 'bg-white shadow-xl rounded-[var(--border-radius)]' // CARD MODE
                        }`} 
                        style={{ backgroundColor: isFlatMode ? 'transparent' : (activeArticle.backgroundColor || '#FFFFFF') }}
                    >
                        
                        {/* TOP: Meta & Headline */}
                        <div className={`p-8 md:p-12 pb-6 md:pb-8 ${isFlatMode ? 'px-0 md:px-0' : ''}`}>
                            <div className="flex items-center gap-3 mb-6">
                                <span className="bg-news-red text-white text-[10px] font-black px-3 py-1 uppercase tracking-widest rounded-[var(--border-radius)]">{activeArticle.category}</span>
                                <span className="text-gray-400 text-xs font-bold uppercase">{new Date(activeArticle.timestamp).toLocaleString()}</span>
                                {activeArticle.badge && (
                                    <span className={`${getBadgeColor(activeArticle.badge.color)} text-white text-[10px] font-black px-3 py-1 uppercase tracking-widest rounded-[var(--border-radius)] ml-2 shadow-sm`}>
                                        {activeArticle.badge.text}
                                    </span>
                                )}
                            </div>
                            <h1 className="text-4xl md:text-6xl font-serif font-black leading-[0.9] tracking-tighter" dangerouslySetInnerHTML={{__html: activeArticle.headline}}></h1>
                        </div>

                        {/* MIDDLE: Image */}
                        {activeArticle.imageUrl && (
                            <div className={`relative w-full aspect-video ${isFlatMode ? 'mb-8' : ''}`}>
                                <img src={activeArticle.imageUrl} alt="" className="w-full h-full object-cover" />
                                {activeArticle.videoUrl && (
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                        {/* Video handling placeholder */}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* BOTTOM: Content */}
                        <div className={`p-8 md:p-12 pt-6 md:pt-8 ${isFlatMode ? 'px-0 md:px-0' : ''}`}>
                            <div 
                                className="prose prose-lg max-w-none font-serif leading-relaxed" 
                                dangerouslySetInnerHTML={{__html: activeArticle.content}}
                                onClick={handleContentClick}
                            ></div>
                        </div>
                    </article>

                    {/* BOTTOM BLOCKS */}
                    {activeArticle.sideBlocks && activeArticle.sideBlocks.filter(b => b.position === 'bottom').map(block => (
                        <SideBlockWide key={block.id} block={block} />
                    ))}
                    
                    {/* MOBILE STACKED BLOCKS (Left & Right become Bottom on Mobile) */}
                    <div className="lg:hidden space-y-4 mt-8">
                         {activeArticle.sideBlocks && activeArticle.sideBlocks.filter(b => b.position !== 'bottom').map(block => (
                             <SideBlockItem key={block.id} block={block} />
                         ))}
                    </div>

                    <CommentsSection articleId={activeArticle.id} flatMode={isFlatMode} />
                 </div>

                 {/* RIGHT SIDE BLOCKS (Desktop) OR Right Column Placeholder if Left Aligned */}
                 {(activeArticle.layoutAlignment === 'left' || (activeArticle.sideBlocks && activeArticle.sideBlocks.some(b => b.position === 'right'))) && (
                     <aside className={`hidden lg:flex flex-col gap-6 shrink-0 sticky top-48 ${activeArticle.layoutAlignment === 'left' ? 'w-full lg:w-[30%]' : 'w-64'}`}>
                         {activeArticle.sideBlocks && activeArticle.sideBlocks.filter(b => b.position === 'right').map(block => (
                             <SideBlockItem key={block.id} block={block} />
                         ))}
                         {/* If left aligned and empty, this empty div keeps the layout column active */}
                         {activeArticle.layoutAlignment === 'left' && (!activeArticle.sideBlocks || !activeArticle.sideBlocks.some(b => b.position === 'right')) && (
                             <div className="w-full h-[600px] border-l border-gray-200 ml-4 pl-4 hidden">
                                 {/* Optional placeholder for "More News" logic could go here */}
                             </div>
                         )}
                     </aside>
                 )}
             </div>
         ) : activePage ? (
             <div className="max-w-4xl mx-auto bg-white shadow-xl rounded-[var(--border-radius)] overflow-hidden p-12 min-h-[60vh] animate-fade-in" style={{ backgroundColor: activePage.backgroundColor || '#FFFFFF' }}>
                 <h1 className="text-4xl md:text-5xl font-serif font-black mb-8 uppercase tracking-tighter" dangerouslySetInnerHTML={{__html: activePage.title}}></h1>
                 <div className="prose prose-lg max-w-none" dangerouslySetInnerHTML={{__html: activePage.content}}></div>
             </div>
         ) : (
             <>
                {(selectedCategory === 'TODAS' && !searchQuery) ? (
                     <HomepageRenderer 
                        layout={siteConfig.layouts[selectedCategory === 'TODAS' ? 'home' : selectedCategory] || siteConfig.homepageLayout || []}
                        articles={articles} 
                        onOpenArticle={(article) => { setActiveArticle(article); window.scrollTo(0,0); }}
                     />
                ) : (
                    // SCALING: Force 3 columns even on mobile.
                    // Increased spacing: gap-x-3 (horizontal) and gap-y-6 (vertical) for breathing room.
                    <div className="grid grid-cols-3 md:grid-cols-3 gap-3 md:gap-8 gap-y-6 md:gap-y-8">
                        {filteredArticles.map(article => (
                            <ArticleCard key={article.id} article={article} onClick={() => { setActiveArticle(article); window.scrollTo(0,0); }} />
                        ))}
                    </div>
                )}
                
                {(filteredArticles.length === 0 && searchQuery) && (
                    <div className="text-center py-20">
                        <h3 className="text-2xl font-bold text-gray-400 uppercase">No se encontraron resultados</h3>
                    </div>
                )}
             </>
         )}
      </div>

      <Newsletter config={siteConfig.newsletter} />
      
      <footer className="bg-black text-white py-16 border-t border-gray-800">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
               <div className="col-span-2 md:col-span-2">
                   <h2 className="font-head text-4xl font-black italic tracking-tighter mb-6">{siteConfig.siteName}<span className="text-news-red">.</span></h2>
                   <p className="text-gray-400 text-sm max-w-sm mb-6">{siteConfig.newsletter.description}</p>
                   <div className="flex gap-4">
                       <a href="#" className="text-gray-400 hover:text-white"><Facebook size={20}/></a>
                       <a href="#" className="text-gray-400 hover:text-white"><Twitter size={20}/></a>
                       <a href="#" className="text-gray-400 hover:text-white"><Instagram size={20}/></a>
                   </div>
               </div>
               <div className="col-span-1">
                   <h4 className="font-bold uppercase tracking-widest text-sm mb-6 text-gray-500">Secciones</h4>
                   <ul className="space-y-3 text-sm font-bold text-gray-300">
                       {siteConfig.navigation.map(nav => (
                           <li key={nav.id}><button onClick={() => handleCategoryClick(nav.label)} className="hover:text-news-red transition-colors">{nav.label}</button></li>
                       ))}
                   </ul>
               </div>
               <div className="col-span-1">
                   <h4 className="font-bold uppercase tracking-widest text-sm mb-6 text-gray-500">Legal & Info</h4>
                   <ul className="space-y-3 text-sm font-bold text-gray-300">
                       {siteConfig.footerLinks.map(link => (
                           <li key={link.id}>
                               <a href={link.url} onClick={(e) => {
                                   if(link.url.startsWith('#page-')) {
                                       e.preventDefault();
                                       const slug = link.url.replace('#page-', '');
                                       const page = siteConfig.pages.find(p => p.slug === slug);
                                       if(page) { setActivePage(page); setActiveArticle(null); setSelectedCategory(''); window.scrollTo(0,0); }
                                   }
                               }} className="hover:text-news-red transition-colors">{link.label}</a>
                           </li>
                       ))}
                   </ul>
               </div>
          </div>
          <div className="max-w-7xl mx-auto px-6 mt-12 pt-8 border-t border-gray-900 text-center md:text-left flex flex-col md:flex-row justify-between items-center text-[10px] font-bold uppercase text-gray-600 tracking-widest">
              <span>{siteConfig.copyrightText.replace('{year}', new Date().getFullYear().toString())}</span>
              <span className="mt-2 md:mt-0">Powered by NEXA CMS</span>
          </div>
      </footer>

      <CookieBanner config={siteConfig.cookies} onOpenPrivacy={() => { 
           const page = siteConfig.pages.find(p => p.slug === 'privacy'); 
           if (page) { setActivePage(page); window.scrollTo(0,0); } 
      }} />
      <NotificationSystem />
      {activeArticle && <ArticlePromoter isVisible={!!activeArticle} currentArticleId={activeArticle.id} onOpenArticle={(a) => { setActiveArticle(a); window.scrollTo(0,0); }} />}
      
      {showDashboard && isAdmin && (
          <AdminDashboard 
            onClose={() => setShowDashboard(false)} 
            articles={articles} 
            onEdit={(article) => { 
                setEditingArticle(article);
                setShowPublisher(true);
            }}
            onDelete={async (id) => { await dbService.deleteArticle(id); setArticles(await dbService.getArticles()); }}
            onCreate={() => setShowPublisher(true)}
            config={siteConfig}
            onSaveConfig={async (newConfig) => { await dbService.saveSiteConfig(newConfig); setSiteConfig(newConfig); }}
          />
      )}
      
      {showPublisher && (
          <AdminPublisher 
            onClose={() => { setShowPublisher(false); setEditingArticle(null); }}
            initialData={editingArticle} 
            onPublish={async (newArticleData) => {
                if (editingArticle) {
                    const updated = { ...editingArticle, ...newArticleData };
                    await dbService.saveArticle(updated);
                } else {
                    const newArticle: NewsArticle = { ...newArticleData, id: `article-${Date.now()}`, timestamp: new Date() };
                    await dbService.saveArticle(newArticle);
                }
                setArticles(await dbService.getArticles());
                setShowPublisher(false);
                setEditingArticle(null);
            }}
            navigationConfig={siteConfig.navigation}
          />
      )}

      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} onLoginSuccess={(user) => { setCurrentUser(user); setIsAuthModalOpen(false); }} />
      {currentUser && <UserProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} currentUser={currentUser} onUpdate={(u) => setCurrentUser(u)} />}
    </div>
  );
};

export default App;