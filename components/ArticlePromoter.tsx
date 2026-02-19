
import React, { useState, useEffect } from 'react';
import { NewsArticle } from '../types';
import { dbService } from '../services/dbService';
import { X, ArrowRight, Play, Zap } from 'lucide-react';

interface ArticlePromoterProps {
  isVisible: boolean;
  currentArticleId: string;
  onOpenArticle: (article: NewsArticle) => void;
}

const ArticlePromoter: React.FC<ArticlePromoterProps> = ({ isVisible, currentArticleId, onOpenArticle }) => {
  const [promotedArticle, setPromotedArticle] = useState<NewsArticle | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const fetchPromotions = async () => {
      if (!isVisible) {
          setPromotedArticle(null);
          return;
      }

      const allArticles = await dbService.getArticles();
      
      // Filter for articles that have promotion enabled AND are NOT the current one
      const candidates = allArticles.filter(a => 
          a.promotion?.enabled && 
          a.id !== currentArticleId &&
          (!a.scheduledFor || new Date(a.scheduledFor) <= new Date())
      );

      if (candidates.length > 0) {
          // Select one randomly or the latest. Let's pick the latest one for now to keep it fresh.
          const sorted = candidates.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          setPromotedArticle(sorted[0]);
          setIsDismissed(false);
      } else {
          setPromotedArticle(null);
      }
    };

    fetchPromotions();
  }, [isVisible, currentArticleId]);

  if (!promotedArticle || !isVisible || isDismissed) return null;

  const type = promotedArticle.promotion?.type || 'popup';
  const label = promotedArticle.promotion?.label || 'TE PUEDE INTERESAR';

  // --- STICKY FOOTER BAR ---
  if (type === 'footer') {
      return (
          <div className="fixed bottom-0 left-0 w-full z-50 animate-[fade-in_0.5s_ease-out]">
              <div className="bg-white border-t-4 border-news-red shadow-[0_-5px_20px_rgba(0,0,0,0.1)] p-4 md:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
                  
                  {/* Left: Label & Title */}
                  <div className="flex items-center gap-4 flex-grow min-w-0 w-full md:w-auto">
                      <div className="hidden md:flex flex-col shrink-0">
                          <span className="text-[9px] font-bold uppercase text-news-red tracking-widest">{label}</span>
                          <span className="text-[10px] text-gray-400 font-bold uppercase">{promotedArticle.category}</span>
                      </div>
                      
                      <div className="flex gap-3 items-center w-full">
                          {promotedArticle.imageUrl && (
                              <div className="w-16 h-10 bg-gray-200 rounded overflow-hidden shrink-0 hidden md:block">
                                  <img src={promotedArticle.imageUrl} className="w-full h-full object-cover" alt="" />
                              </div>
                          )}
                          <div className="flex flex-col min-w-0">
                              <span className="md:hidden text-[9px] font-bold uppercase text-news-red tracking-widest mb-0.5">{label}</span>
                              <h4 className="font-serif font-black text-sm md:text-lg leading-tight truncate text-black" dangerouslySetInnerHTML={{__html: promotedArticle.headline}}></h4>
                          </div>
                      </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-3 shrink-0 w-full md:w-auto">
                      <button 
                          onClick={() => onOpenArticle(promotedArticle)}
                          className="flex-grow md:flex-none bg-black text-white px-6 py-3 md:py-2 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-news-red transition-colors flex items-center justify-center gap-2 shadow-lg"
                      >
                          Leer Ahora <ArrowRight size={14} />
                      </button>
                      <button onClick={() => setIsDismissed(true)} className="p-2 text-gray-400 hover:text-black rounded-full hover:bg-gray-100 transition-colors">
                          <X size={18} />
                      </button>
                  </div>
              </div>
          </div>
      );
  }

  // --- CORNER POPUP (Default) ---
  return (
      <div className="fixed bottom-6 right-6 z-[60] w-full max-w-xs animate-[fade-in_0.5s_ease-out_0.5s_backwards]">
          <div className="bg-white rounded-lg shadow-2xl overflow-hidden border border-gray-100 group relative">
              
              <button 
                  onClick={(e) => { e.stopPropagation(); setIsDismissed(true); }}
                  className="absolute top-2 right-2 z-20 bg-black/50 hover:bg-black text-white p-1 rounded-full backdrop-blur-sm transition-colors opacity-0 group-hover:opacity-100"
              >
                  <X size={12} />
              </button>

              <div onClick={() => onOpenArticle(promotedArticle)} className="cursor-pointer">
                  {promotedArticle.imageUrl && (
                      <div className="h-32 bg-gray-200 relative overflow-hidden">
                          <img src={promotedArticle.imageUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                          
                          <div className="absolute top-3 left-3 bg-news-red text-white text-[9px] font-bold px-2 py-1 rounded uppercase tracking-widest shadow-sm flex items-center gap-1">
                              <Zap size={10} className="fill-current" /> {label}
                          </div>

                          {promotedArticle.videoUrl && (
                              <div className="absolute inset-0 flex items-center justify-center">
                                  <div className="bg-white/20 backdrop-blur-sm p-2 rounded-full border border-white/50">
                                      <Play size={16} className="text-white fill-white" />
                                  </div>
                              </div>
                          )}
                      </div>
                  )}
                  
                  <div className="p-4">
                      {!promotedArticle.imageUrl && (
                          <div className="mb-2">
                              <span className="text-[9px] font-bold text-news-red uppercase tracking-widest bg-red-50 px-2 py-1 rounded">{label}</span>
                          </div>
                      )}
                      <h4 className="font-serif font-black text-lg leading-tight mb-2 group-hover:text-news-blue transition-colors" dangerouslySetInnerHTML={{__html: promotedArticle.headline}}></h4>
                      <div className="flex items-center justify-between mt-3">
                          <span className="text-[10px] font-bold uppercase text-gray-400">{promotedArticle.category}</span>
                          <span className="text-[10px] font-bold uppercase text-black flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                              Leer <ArrowRight size={10} />
                          </span>
                      </div>
                  </div>
              </div>
          </div>
      </div>
  );
};

export default ArticlePromoter;
