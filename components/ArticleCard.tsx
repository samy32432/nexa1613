import React from 'react';
import { Clock, Zap, Play, PlayCircle } from 'lucide-react';
import { NewsArticle } from '../types';

interface ArticleCardProps {
  article: NewsArticle;
  featured?: boolean;
  onClick: () => void;
}

const ArticleCard: React.FC<ArticleCardProps> = ({ 
  article, 
  featured = false, 
  onClick
}) => {
  
  if (!article) return null;

  let timeString = '';
  try {
      if (article.timestamp) {
          const date = new Date(article.timestamp);
          if (!isNaN(date.getTime())) {
              timeString = date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
          }
      }
  } catch (e) {
  }

  const cleanHeadline = article.headline || 'Sin titular';
  const contentStr = typeof article.content === 'string' ? article.content : '';
  const cleanContent = contentStr || '';
  const previewText = cleanContent.replace(/<[^>]*>?/gm, '').substring(0, 200) + '...';
  const hasMedia = !!(article.imageUrl || article.videoUrl);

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

  // --- HERO LAYOUT (Destacado Principal) ---
  if (featured) {
    return (
      <div 
        className="w-full mb-6 md:mb-12 bg-white group border-b border-gray-200 pb-4 md:pb-8 relative"
      >
        <div className="mb-3 md:mb-6 cursor-pointer" onClick={onClick}>
           <div className="flex items-center gap-2 md:gap-3 mb-2 md:mb-3">
              <span className="bg-news-red text-white text-[8px] md:text-[10px] font-black px-2 md:px-3 py-0.5 md:py-1 uppercase tracking-widest rounded-[var(--border-radius)]">
                {article.category || 'General'}
              </span>
              <span className="text-gray-400 text-[8px] md:text-xs font-bold uppercase flex items-center gap-1">
                <Clock size={10} className="md:w-3 md:h-3" /> {timeString}
              </span>
              {article.badge && (
                  <span className={`${getBadgeColor(article.badge.color)} text-white text-[8px] md:text-[10px] font-black px-2 md:px-3 py-0.5 md:py-1 uppercase tracking-widest rounded-[var(--border-radius)] ml-2`}>
                      {article.badge.text}
                  </span>
              )}
           </div>
           {/* SCALING: Text shrinks significantly on mobile but stays bold */}
           <h1 
             className="text-xl md:text-6xl font-serif font-black leading-[0.95] tracking-tighter text-black hover:text-news-blue transition-colors"
             dangerouslySetInnerHTML={{ __html: cleanHeadline }}
           >
           </h1>
        </div>

        {hasMedia && (
            <div 
            className="relative w-full aspect-video md:aspect-[21/9] overflow-hidden bg-gray-900 mb-3 md:mb-6 group-hover:shadow-xl transition-shadow cursor-pointer rounded-[var(--border-radius)]"
            onClick={onClick}
            >
            {article.imageUrl ? (
                <>
                <img 
                    src={article.imageUrl} 
                    alt="Featured" 
                    className="w-full h-full object-cover transition-transform duration-[2s] group-hover:scale-105"
                />
                {article.videoUrl && (
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center group-hover:bg-black/10 transition-colors">
                        <div className="w-10 h-10 md:w-20 md:h-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/50 shadow-2xl group-hover:scale-110 transition-transform">
                            <Play size={16} className="md:w-8 md:h-8 text-white fill-white ml-0.5 md:ml-1" />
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
        
        <div className="md:w-3/4 cursor-pointer" onClick={onClick}>
            {/* SCALING: Show less text or smaller text on mobile */}
            <p className="font-serif text-xs md:text-xl text-gray-600 leading-relaxed line-clamp-3 md:line-clamp-4">
               {previewText}
            </p>
            <span className="inline-block mt-2 md:mt-4 text-[8px] md:text-xs font-bold uppercase tracking-widest border-b border-black pb-1">
                Leer Noticia
            </span>
        </div>
      </div>
    );
  }

  // --- GRID LAYOUT (Normal Cards) ---
  // SCALING: Extremely compact sizing for 3-col mobile view
  return (
    <div 
      onClick={onClick}
      className="bg-white flex flex-col h-full group cursor-pointer hover:-translate-y-1 transition-transform duration-300 relative rounded-[var(--border-radius)] overflow-hidden"
    >
      {hasMedia && (
          <div className="relative aspect-video overflow-hidden bg-gray-100">
            {article.imageUrl ? (
            <>
                <img 
                src={article.imageUrl} 
                alt="Thumbnail" 
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 filter brightness-100"
                />
                {article.videoUrl && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/10 group-hover:bg-transparent transition-colors">
                        <div className="w-8 h-8 md:w-12 md:h-12 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20">
                            <Play size={12} className="md:w-5 md:h-5 text-white fill-white ml-0.5" />
                        </div>
                    </div>
                )}
            </>
            ) : (
                <div className="w-full h-full bg-gray-900 relative flex items-center justify-center">
                    <PlayCircle className="text-white/50 w-8 h-8 md:w-10 md:h-10" />
                </div>
            )}
            
            {/* CATEGORY TAG (TOP LEFT) */}
            <div className="absolute top-0 left-0 bg-black text-white text-[7px] md:text-[10px] font-bold px-1.5 py-0.5 md:px-2 md:py-1 uppercase tracking-wider z-10 rounded-br-[var(--border-radius)]">
                {article.category || 'Noticia'}
            </div>

            {/* NEW: CORNER BADGE (TOP RIGHT) */}
            {article.badge && (
                <div className={`absolute top-0 right-0 ${getBadgeColor(article.badge.color)} text-white text-[7px] md:text-[10px] font-black px-1.5 py-0.5 md:px-2 md:py-1 uppercase tracking-wider z-10 rounded-bl-[var(--border-radius)] shadow-sm`}>
                    {article.badge.text}
                </div>
            )}
        </div>
      )}
      
      {/* SCALING: Reduced padding from p-6 to p-2 on mobile */}
      <div className={`flex flex-col flex-grow ${hasMedia ? 'p-2 md:p-6' : 'p-0'}`}>
        <div className="text-[8px] md:text-[10px] font-bold text-news-red uppercase tracking-widest mb-1 md:mb-2 flex items-center gap-1 flex-wrap">
           {!hasMedia && <span className="bg-gray-100 text-black px-1 py-0.5 rounded mr-1 md:mr-2">{article.category}</span>}
           {timeString}
           {!hasMedia && article.badge && (
               <span className={`${getBadgeColor(article.badge.color)} text-white px-1 py-0.5 rounded ml-2`}>
                   {article.badge.text}
               </span>
           )}
        </div>
        {/* SCALING: Text size reduced significantly for mobile grid items */}
        <h3 
          className="font-serif font-bold text-[11px] md:text-2xl leading-[1.1] md:leading-[1.0] mb-1 md:mb-3 group-hover:text-news-blue transition-colors tracking-tight line-clamp-3 md:line-clamp-none"
          dangerouslySetInnerHTML={{ __html: cleanHeadline }}
        >
        </h3>
        <p className="text-gray-500 text-[9px] md:text-sm font-sans line-clamp-2 md:line-clamp-3 leading-relaxed hidden md:block">
           {previewText}
        </p>
      </div>
    </div>
  );
};

export default ArticleCard;