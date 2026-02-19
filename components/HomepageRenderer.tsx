import React, { useRef } from 'react';
import { NewsArticle, HomepageSection } from '../types';
import ArticleCard from './ArticleCard';
import { ChevronLeft, ChevronRight, Play, PlayCircle } from 'lucide-react';

interface HomepageRendererProps {
  layout: HomepageSection[];
  articles: NewsArticle[];
  onOpenArticle: (article: NewsArticle) => void;
}

const getContrastColor = (hexColor: string) => {
    if (!hexColor || !hexColor.startsWith('#')) return 'black';
    const r = parseInt(hexColor.substr(1, 2), 16);
    const g = parseInt(hexColor.substr(3, 2), 16);
    const b = parseInt(hexColor.substr(5, 2), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? 'black' : 'white';
};

const HomepageRenderer: React.FC<HomepageRendererProps> = ({ layout, articles, onOpenArticle }) => {
  
  const getSectionArticles = (section: HomepageSection): NewsArticle[] => {
      let sectionArticles: NewsArticle[] = [];

      if (section.articleIds && section.articleIds.length > 0) {
          sectionArticles = section.articleIds
              .map(id => articles.find(a => a.id === id))
              .filter(a => a !== undefined && a.headline && a.headline.trim() !== '') as NewsArticle[];
      }

      if (section.settings?.autoFill && (!sectionArticles.length || sectionArticles.length < (section.settings.count || 0))) {
          const needed = (section.settings.count || 10) - sectionArticles.length;
          
          let pool = articles.filter(a => 
              !sectionArticles.some(sa => sa.id === a.id) &&
              a.headline && a.headline.trim() !== ''
          ); 
          
          if (section.settings.categoryFilter) {
              pool = pool.filter(a => a.category === section.settings?.categoryFilter);
          }
          if (section.settings.subCategoryFilter) {
              pool = pool.filter(a => a.subCategory === section.settings?.subCategoryFilter);
          }

          pool.sort((a,b) => {
              const dateA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
              const dateB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
              return dateB - dateA;
          });

          sectionArticles = [...sectionArticles, ...pool.slice(0, needed)];
      }

      return sectionArticles;
  };

  const renderSection = (section: HomepageSection) => {
      const data = getSectionArticles(section);
      
      let bgColor = section.settings?.backgroundColor || '#FFFFFF';
      if (bgColor === 'white') bgColor = '#FFFFFF';
      else if (bgColor === 'gray') bgColor = '#F3F4F6';
      else if (bgColor === 'black') bgColor = '#000000';
      else if (bgColor === 'red') bgColor = '#FF3D00';

      const textColor = getContrastColor(bgColor);
      const isDark = textColor === 'white';
      
      if (data.length === 0 && section.type !== 'banner') return null;

      const titleColorClass = isDark ? 'text-white' : 'text-black';
      const sectionContentClass = bgColor !== '#FFFFFF' ? 'max-w-6xl mx-auto px-4' : '';

      // SCALING & SEPARATION: 
      // Changed 'mb-0' to 'mb-6' (mobile) and 'md:mb-16' (desktop) to ensure visual separation between sections.
      // Removed the conditional margin logic to force consistent spacing.
      const wrapperStyle = { backgroundColor: bgColor };
      const wrapperClass = `py-6 md:py-12 mb-6 md:mb-16 border-y ${bgColor === '#FFFFFF' ? 'border-transparent' : 'border-black/5'}`;

      switch (section.type) {
          case 'hero_classic':
              return (
                  <section key={section.id} className={`${wrapperClass} animate-fade-in`} style={wrapperStyle}>
                      <div className={sectionContentClass}>
                        {data[0] && <ArticleCard article={data[0]} featured={true} onClick={() => onOpenArticle(data[0])} />}
                      </div>
                  </section>
              );
          
          case 'hero_modern':
              if (!data[0]) return null;
              const contentStr = typeof data[0].content === 'string' ? data[0].content : '';
              const cleanContent = contentStr || '';
              const isInverted = section.settings?.invertLayout || false;
              const hasVideo = !!data[0].videoUrl;
              const hasMedia = !!(data[0].imageUrl || data[0].videoUrl);

              return (
                  <section key={section.id} className={`${wrapperClass} animate-fade-in border-b border-gray-100 pb-4 md:pb-8`} style={wrapperStyle}>
                      <div className={`${sectionContentClass}`}>
                        {/* SCALING: Slightly increased gap-3 for mobile to let items breathe */}
                        <div className={`grid grid-cols-2 md:grid-cols-2 gap-3 md:gap-8 cursor-pointer group`} onClick={() => onOpenArticle(data[0])}>
                            {hasMedia && (
                                <div className={`aspect-video bg-gray-100 overflow-hidden relative rounded-[var(--border-radius)] ${isInverted ? 'order-last' : 'order-first'}`}>
                                    {data[0].imageUrl ? (
                                        <>
                                            <img src={data[0].imageUrl} alt="" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                            {hasVideo && (
                                                <div className="absolute inset-0 bg-black/20 flex items-center justify-center group-hover:bg-transparent transition-colors">
                                                    <div className="w-10 h-10 md:w-16 md:h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/50 shadow-xl group-hover:scale-110 transition-transform">
                                                        <Play size={20} className="md:w-7 md:h-7 text-white fill-white ml-0.5 md:ml-1" />
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 text-white">
                                            <PlayCircle size={32} className="md:w-16 md:h-16 mb-2 opacity-80" />
                                            <span className="text-[8px] md:text-xs font-bold uppercase tracking-widest">Ver Vídeo</span>
                                        </div>
                                    )}
                                </div>
                            )}
                            
                            {/* SCALING: Reduced padding and font sizes for the right/left text block */}
                            <div className={`flex flex-col justify-center p-1 md:p-6 ${hasMedia ? (isInverted ? 'order-first' : 'order-last') : ''}`}>
                                <span className={`${isDark ? 'text-white/70' : 'text-news-red'} font-black uppercase text-[8px] md:text-xs tracking-widest mb-1 md:mb-4`}>{data[0].category}</span>
                                <h2 className={`text-sm md:text-4xl font-serif font-black leading-tight mb-2 md:mb-4 group-hover:text-news-blue transition-colors ${titleColorClass}`} dangerouslySetInnerHTML={{ __html: data[0].headline || '' }}></h2>
                                <p className={`${isDark ? 'text-white/60' : 'text-gray-600'} font-serif text-[9px] md:text-lg line-clamp-3 md:line-clamp-3 leading-tight`}>{cleanContent.replace(/<[^>]*>?/gm, '').substring(0, 150)}...</p>
                                {hasVideo && hasMedia && (
                                    <div className={`mt-2 md:mt-4 flex items-center gap-1 md:gap-2 text-[8px] md:text-xs font-bold uppercase tracking-widest ${isDark ? 'text-white' : 'text-black'}`}>
                                        <Play size={10} className="md:w-3 md:h-3 fill-current" /> Ver Vídeo
                                    </div>
                                )}
                            </div>
                        </div>
                      </div>
                  </section>
              );

          case 'carousel':
              return (
                  <section key={section.id} className={`${wrapperClass} animate-fade-in border-b border-gray-200 pb-6 md:pb-12`} style={wrapperStyle}>
                      <div className={sectionContentClass}>
                        {section.title && (
                            <div className="flex items-center gap-2 md:gap-4 mb-4 md:mb-8">
                                <div className={`h-1 w-4 md:w-8 ${isDark ? 'bg-white' : 'bg-news-red'}`}></div>
                                <h2 className={`text-sm md:text-xl font-black uppercase tracking-widest font-sans ${titleColorClass}`}>{section.title}</h2>
                            </div>
                        )}
                        <CarouselBlock articles={data} onOpenArticle={onOpenArticle} isDark={isDark} />
                      </div>
                  </section>
              );

          case 'grid_3':
              // SCALING: Logic to maintain columns count regardless of screen size
              let gridClass = 'grid-cols-3'; // Default 3 columns always
              
              // If there are exactly 2 items, force 2 columns. If 1, force 1.
              if (data.length === 1) gridClass = 'grid-cols-1';
              else if (data.length === 2) gridClass = 'grid-cols-2';
              else if (data.length === 3) gridClass = 'grid-cols-3';
              else if (data.length === 4) gridClass = 'grid-cols-4'; // Or 2x2 grid if preferred
              else gridClass = 'grid-cols-3'; // Default for more

              return (
                  <section key={section.id} className={`${wrapperClass} animate-fade-in`} style={wrapperStyle}>
                      <div className={sectionContentClass}>
                        {section.title && (
                            <div className="flex items-center gap-2 md:gap-4 mb-4 md:mb-8">
                                <div className={`h-1 w-4 md:w-8 ${isDark ? 'bg-white' : 'bg-black'}`}></div>
                                <h2 className={`text-sm md:text-xl font-black uppercase tracking-widest font-sans ${titleColorClass}`}>{section.title}</h2>
                            </div>
                        )}
                        
                        {/* SCALING: Increased horizontal gap from gap-2 to gap-3 for better separation */}
                        <div className={`grid ${gridClass} gap-3 md:gap-8 gap-y-6 md:gap-y-16`}>
                            {data.map(article => (
                                <ArticleCard key={article.id} article={article} onClick={() => onOpenArticle(article)} />
                            ))}
                        </div>
                      </div>
                  </section>
              );

          case 'list_compact':
              return (
                  <section key={section.id} className={`${wrapperClass} animate-fade-in rounded-[var(--border-radius)] ${bgColor === '#FFFFFF' ? 'bg-gray-50 p-3 md:p-6' : ''}`} style={wrapperStyle}>
                      <div className={sectionContentClass}>
                        {section.title && <h2 className={`text-xs md:text-base font-black uppercase tracking-widest mb-4 md:mb-8 border-b pb-2 ${isDark ? 'text-white/50 border-white/20' : 'text-gray-500 border-gray-200'}`}>{section.title}</h2>}
                        <div className="space-y-4 md:space-y-6">
                            {data.map((article, index) => {
                                const isRowInverted = section.settings?.invertedSlots?.includes(index);
                                const hasVideo = !!article.videoUrl;
                                const hasMedia = !!(article.imageUrl || article.videoUrl);
                                
                                return (
                                    <div 
                                        key={article.id} 
                                        onClick={() => onOpenArticle(article)} 
                                        className={`flex gap-4 md:gap-6 cursor-pointer group items-start p-2 md:p-4 rounded-[var(--border-radius)] hover:bg-black/5 transition-colors ${isRowInverted ? 'flex-row-reverse text-right' : ''}`}
                                    >
                                        {hasMedia && (
                                            <div className="w-32 h-20 md:w-64 md:h-40 bg-gray-200 shrink-0 overflow-hidden rounded-[var(--border-radius)] relative shadow-sm">
                                                {article.imageUrl ? (
                                                    <img src={article.imageUrl} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                                                ) : (
                                                    <div className="w-full h-full bg-black flex items-center justify-center">
                                                        <PlayCircle size={24} className="md:w-8 md:h-8 text-white"/>
                                                    </div>
                                                )}
                                                
                                                {hasVideo && article.imageUrl && (
                                                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                                        <Play size={20} className="md:w-8 md:h-8 text-white fill-white shadow-lg" />
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                        <div className="flex-grow py-1">
                                            <h4 className={`font-serif font-black text-sm md:text-2xl leading-[1.1] group-hover:text-news-red transition-colors ${titleColorClass}`} dangerouslySetInnerHTML={{ __html: article.headline || '' }}></h4>
                                            <span className={`text-[10px] md:text-xs font-bold uppercase mt-2 block tracking-wider ${isDark ? 'text-white/50' : 'text-gray-400'}`}>{article.category}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                      </div>
                  </section>
              );
            
          case 'banner':
              return (
                  <div key={section.id} className="mb-6 md:mb-12 py-2 md:py-4 text-center" style={wrapperStyle}>
                      <h2 className={`text-lg md:text-4xl font-serif font-black italic tracking-tighter uppercase ${titleColorClass}`}>{section.title || "SECCIÓN ESPECIAL"}</h2>
                  </div>
              );

          default:
              return null;
      }
  };

  return (
    <main className="w-full pb-8 md:pb-12 min-h-[60vh]">
        {layout.map(section => {
            let bgColor = section.settings?.backgroundColor || '#FFFFFF';
            if (bgColor === 'white') bgColor = '#FFFFFF';

            if (bgColor === '#FFFFFF') {
                return (
                    <div className="max-w-6xl mx-auto px-2 md:px-4" key={section.id}>
                        {renderSection(section)}
                    </div>
                );
            }
            return renderSection(section);
        })}
    </main>
  );
};

const CarouselBlock = ({ articles, onOpenArticle, isDark }: { articles: NewsArticle[], onOpenArticle: (a: NewsArticle) => void, isDark: boolean }) => {
    const scrollRef = useRef<HTMLDivElement>(null);

    const scroll = (direction: 'left' | 'right') => {
        if (scrollRef.current) {
            const { current } = scrollRef;
            const scrollAmount = direction === 'left' ? -300 : 300;
            current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        }
    };

    if (articles.length === 0) return null;

    return (
        <div className="relative group/carousel">
            <button onClick={() => scroll('left')} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 p-1 md:p-2 rounded-full shadow-lg hover:bg-black hover:text-white transition-all opacity-0 group-hover/carousel:opacity-100 -translate-x-2 md:-translate-x-4"><ChevronLeft size={16} className="md:w-6 md:h-6"/></button>
            <button onClick={() => scroll('right')} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 p-1 md:p-2 rounded-full shadow-lg hover:bg-black hover:text-white transition-all opacity-0 group-hover/carousel:opacity-100 translate-x-2 md:translate-x-4"><ChevronRight size={16} className="md:w-6 md:h-6"/></button>
            
            <div ref={scrollRef} className="flex gap-2 md:gap-6 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-2 md:pb-4">
                {articles.map(article => {
                    let dateString = '';
                    try {
                        const d = article.timestamp ? new Date(article.timestamp) : null;
                        if (d && !isNaN(d.getTime())) {
                            dateString = d.toLocaleDateString();
                        }
                    } catch (e) {}
                    const hasVideo = !!article.videoUrl;
                    const hasMedia = !!(article.imageUrl || article.videoUrl);

                    // SCALING: Reduce min-width for mobile carousel items
                    return (
                        <div key={article.id} onClick={() => onOpenArticle(article)} className="min-w-[200px] md:min-w-[400px] snap-start cursor-pointer group">
                            {hasMedia && (
                                <div className="aspect-video bg-gray-100 overflow-hidden mb-2 md:mb-3 relative rounded-[var(--border-radius)]">
                                    {article.imageUrl ? (
                                        <img src={article.imageUrl} alt="" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                    ) : (
                                        <div className="w-full h-full bg-black flex items-center justify-center">
                                            <PlayCircle size={32} className="md:w-12 md:h-12 text-white"/>
                                        </div>
                                    )}
                                    
                                    <div className="absolute top-2 left-2 bg-black text-white text-[8px] md:text-[10px] font-bold px-1.5 py-0.5 md:px-2 md:py-1 uppercase tracking-wider z-10 rounded-[var(--border-radius)]">
                                        {article.category}
                                    </div>
                                    {hasVideo && article.imageUrl && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-transparent">
                                            <Play size={24} className="md:w-8 md:h-8 text-white fill-white drop-shadow-lg" />
                                        </div>
                                    )}
                                </div>
                            )}
                            <div className={`text-[8px] md:text-[9px] font-bold uppercase tracking-widest mb-0.5 md:mb-1 ${isDark ? 'text-white/60' : 'text-news-red'}`}>{dateString}</div>
                            <h4 className={`font-serif font-black text-sm md:text-xl leading-tight group-hover:text-news-blue transition-colors ${isDark ? 'text-white' : 'text-black'}`} dangerouslySetInnerHTML={{ __html: article.headline || '' }}></h4>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default HomepageRenderer;