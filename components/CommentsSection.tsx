import React, { useState, useEffect, useMemo } from 'react';
import { Comment, User } from '../types';
import { MessageSquare, ThumbsUp, User as UserIcon, CheckCircle, CornerDownRight, PlusCircle, MinusCircle, Ban, AlertTriangle, X, Shield, Lock } from 'lucide-react';
import { authService } from '../services/authService';

interface CommentsSectionProps {
  articleId: string;
  flatMode?: boolean; // NEW: Support for flat design
}

const CommentsSection: React.FC<CommentsSectionProps> = ({ articleId, flatMode = false }) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [userName, setUserName] = useState('');
  const currentUser = authService.getCurrentUser();
  
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [expandedThreads, setExpandedThreads] = useState<Set<string>>(new Set());

  // Check user ban status refresh on load
  const [isUserBanned, setIsUserBanned] = useState(false);

  // --- MODAL & NOTIFICATION STATE ---
  const [banModal, setBanModal] = useState<{ isOpen: boolean; userId: string; username: string } | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
      if (currentUser?.isBanned) {
          setIsUserBanned(true);
      }
  }, [currentUser]);

  useEffect(() => {
      if (notification) {
          const timer = setTimeout(() => setNotification(null), 3000);
          return () => clearTimeout(timer);
      }
  }, [notification]);

  const getSessionId = () => {
    let sessionId = localStorage.getItem('nexa_session_id');
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('nexa_session_id', sessionId);
    }
    return sessionId;
  };

  const userIdOrSessionId = currentUser?.id || getSessionId();
  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    const storedComments = localStorage.getItem('nexa_comments');
    let allComments: Comment[] = storedComments ? JSON.parse(storedComments) : [];
    
    const articleComments = allComments
      .filter(c => c.articleId === articleId)
      .map(c => ({
        ...c,
        timestamp: new Date(c.timestamp),
        likes: c.likes || 0,
        likedBy: c.likedBy || [],
        parentId: c.parentId || null,
      }));

    setComments(articleComments);

    if (currentUser) {
        setUserName(currentUser.username); // Use username
    }
    setExpandedThreads(new Set());
  }, [articleId, currentUser?.id]);

  const persistComments = (updatedComments: Comment[]) => {
      const storedComments = localStorage.getItem('nexa_comments');
      let allComments: Comment[] = storedComments ? JSON.parse(storedComments) : [];
      
      const otherArticleComments = allComments.filter(c => c.articleId !== articleId);
      
      localStorage.setItem('nexa_comments', JSON.stringify([...otherArticleComments, ...updatedComments]));
  };

  const handleCommentSubmit = (text: string, parentId: string | null = null) => {
    if (isUserBanned) {
        setNotification({ type: 'error', message: 'No puedes comentar porque tu cuenta ha sido suspendida.' });
        return;
    }
    if (!text.trim() || (!userName.trim() && !currentUser)) return;
    
    const authorName = currentUser?.username || userName.trim();

    const newComment: Comment = {
      id: `comment-${Date.now()}`,
      articleId,
      author: authorName,
      text: text,
      timestamp: new Date(),
      userId: currentUser?.id,
      likes: 0,
      likedBy: [],
      parentId: parentId
    };

    const newCommentsList = [...comments, newComment];
    setComments(newCommentsList);
    persistComments(newCommentsList);

    if (parentId) {
      setReplyingTo(null);
      setReplyText('');
      
      const parentsToExpand = new Set<string>();
      let currentParentId: string | null = parentId;
      while(currentParentId) {
          parentsToExpand.add(currentParentId);
          const parentComment = comments.find(c => c.id === currentParentId);
          currentParentId = parentComment?.parentId || null;
      }

      setExpandedThreads(prev => {
          const newSet = new Set(prev);
          parentsToExpand.forEach(id => newSet.add(id));
          return newSet;
      });

    } else {
      setNewCommentText('');
    }
  };
  
  const handleLike = (commentId: string) => {
      const updatedComments = comments.map(c => {
          if (c.id === commentId) {
              const alreadyLiked = c.likedBy.includes(userIdOrSessionId);
              if (alreadyLiked) {
                  return {
                      ...c,
                      likes: c.likes - 1,
                      likedBy: c.likedBy.filter(id => id !== userIdOrSessionId)
                  };
              } else {
                  return {
                      ...c,
                      likes: c.likes + 1,
                      likedBy: [...c.likedBy, userIdOrSessionId]
                  };
              }
          }
          return c;
      });

      setComments(updatedComments);
      persistComments(updatedComments);
  };
  
  const toggleThread = (commentId: string) => {
    setExpandedThreads(prev => {
        const newSet = new Set(prev);
        if (newSet.has(commentId)) {
            newSet.delete(commentId);
        } else {
            newSet.add(commentId);
        }
        return newSet;
    });
  };

  // --- BANNING LOGIC ---
  const initiateBan = (userId: string, username: string) => {
      setBanModal({ isOpen: true, userId, username });
  };

  const confirmBan = () => {
      if (!banModal) return;
      
      const success = authService.toggleUserBan(banModal.userId, true);
      if (success) {
          setNotification({ type: 'success', message: `Usuario @${banModal.username} baneado correctamente.` });
      } else {
          setNotification({ type: 'error', message: "No se pudo banear (puede que sea admin)." });
      }
      setBanModal(null);
  };

  const commentMap = useMemo(() => {
      const map: Record<string, Comment[]> = {};
      comments.forEach(comment => {
          const parentId = comment.parentId || 'root';
          if (!map[parentId]) {
              map[parentId] = [];
          }
          map[parentId].push(comment);
      });
      for (const key in map) {
          map[key].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      }
      return map;
  }, [comments]);

  const renderCommentsRecursive = (parentId: string | null, level: number): React.ReactElement[] => {
      const children = commentMap[parentId || 'root'] || [];
      return children.map(comment => {
        let authorBanned = false;
        if (comment.userId) {
            const user = authService.getUserById(comment.userId);
            if (user?.isBanned) authorBanned = true;
        }

        return (
            <div key={comment.id} className={`animate-fade-in ${level > 0 ? 'ml-4 md:ml-6 pl-4 border-l-2 border-gray-100' : ''}`}>
                <div className={`flex gap-3 p-3 rounded-lg transition-colors ${authorBanned ? 'bg-red-50 border border-red-100' : ''}`}>
                    <div className="flex-shrink-0">
                        <div className={`w-8 h-8 md:w-9 md:h-9 rounded-full flex items-center justify-center text-white font-bold text-sm ${authorBanned ? 'bg-red-500' : comment.userId ? 'bg-black' : 'bg-news-blue'}`}>
                        {authorBanned ? <Ban size={14} /> : comment.author.charAt(0).toUpperCase()}
                        </div>
                    </div>
                    <div className="flex-grow">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className={`font-bold text-sm uppercase flex items-center gap-1 ${authorBanned ? 'text-red-600 line-through' : ''}`}>
                                {comment.author}
                                {comment.userId && !authorBanned && <span title="Usuario Verificado"><CheckCircle size={12} className="text-news-red" /></span>}
                            </span>
                            {authorBanned && <span className="text-[9px] font-bold bg-red-100 text-red-600 px-1.5 py-0.5 rounded uppercase">Baneado</span>}
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">{new Date(comment.timestamp).toLocaleString()}</span>
                            
                            {isAdmin && comment.userId && comment.userId !== currentUser.id && !authorBanned && (
                                <button 
                                    onClick={() => initiateBan(comment.userId!, comment.author)}
                                    className="ml-2 bg-gray-100 hover:bg-red-100 text-gray-400 hover:text-red-600 transition-colors p-1 rounded-full"
                                    title="Banear Usuario"
                                >
                                    <Ban size={12} />
                                </button>
                            )}
                        </div>
                        <p className={`font-serif leading-relaxed text-sm ${authorBanned ? 'text-red-400 italic' : 'text-gray-700'}`}>
                            {authorBanned ? 'Este comentario ha sido ocultado porque el usuario está baneado.' : comment.text}
                        </p>
                        {!authorBanned && (
                            <div className="mt-2 flex items-center gap-4 text-xs text-gray-400 font-bold uppercase">
                                <button onClick={() => handleLike(comment.id)} className={`flex items-center gap-1 transition-colors ${comment.likedBy.includes(userIdOrSessionId) ? 'text-news-red' : 'hover:text-news-red'}`}>
                                    <ThumbsUp size={12} /> Me gusta ({comment.likes})
                                </button>
                                <button onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)} className="hover:text-black transition-colors">Responder</button>
                            </div>
                        )}
                        {replyingTo === comment.id && !authorBanned && renderReplyFormFor(comment)}
                    </div>
                </div>

                {(commentMap[comment.id] || []).length > 0 && (
                    <div className="mt-2 ml-2">
                        {!expandedThreads.has(comment.id) ? (
                            <button onClick={() => toggleThread(comment.id)} className="flex items-center gap-1 text-xs font-bold text-news-blue hover:underline pl-3 border-l-2 border-transparent hover:border-news-blue transition-colors">
                                <PlusCircle size={12}/> Ver {(commentMap[comment.id] || []).length} {(commentMap[comment.id] || []).length > 1 ? 'respuestas' : 'respuesta'}
                            </button>
                        ) : (
                            <>
                                <button onClick={() => toggleThread(comment.id)} className="flex items-center gap-1 text-xs font-bold text-gray-500 hover:underline mb-2 pl-3">
                                    <MinusCircle size={12}/> Ocultar respuestas
                                </button>
                                <div className="space-y-4 border-l-2 border-gray-100 pl-2">
                                    {renderCommentsRecursive(comment.id, level + 1)}
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        );
      });
  }

  const renderReplyFormFor = (comment: Comment) => {
      if (replyingTo !== comment.id) return null;
      if (isUserBanned) return null;
      
      return (
          <div className="mt-4 bg-white border border-gray-200 p-4 rounded shadow-sm animate-fade-in relative z-10">
              <div className="absolute top-0 left-0 w-1 h-full bg-black rounded-l"></div>
              <textarea 
                  placeholder={`Respondiendo a ${comment.author}...`}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 p-3 text-sm focus:border-black outline-none h-20 resize-none rounded"
                  autoFocus
              />
              <div className="flex justify-end gap-2 mt-3">
                 <button onClick={() => setReplyingTo(null)} className="text-xs font-bold uppercase text-gray-500 px-3 py-2 hover:bg-gray-100 rounded">Cancelar</button>
                 <button onClick={() => handleCommentSubmit(replyText, comment.id)} disabled={!replyText} className="bg-black text-white text-xs font-bold uppercase px-4 py-2 rounded hover:bg-news-red transition-colors disabled:opacity-50">Enviar Respuesta</button>
              </div>
          </div>
      );
  };

  return (
    <div className="mt-16 border-t border-gray-100 pt-12 relative">
      {notification && (
          <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[250] flex items-center gap-3 px-6 py-3 rounded-full shadow-2xl animate-fade-in ${notification.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
              {notification.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
              <span className="text-xs font-bold uppercase tracking-wide">{notification.message}</span>
          </div>
      )}

      {banModal && (
          <div className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
              <div className="bg-white w-full max-w-sm rounded-xl overflow-hidden shadow-2xl transform transition-all scale-100">
                  <div className="bg-red-50 p-6 flex flex-col items-center text-center border-b border-red-100">
                      <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4 border-4 border-white shadow-sm">
                          <Ban size={32} />
                      </div>
                      <h3 className="font-serif font-black text-xl uppercase text-red-700 leading-tight">Banear Usuario</h3>
                      <p className="text-xs font-bold uppercase text-red-400 tracking-widest mt-1">Acción Irreversible</p>
                  </div>
                  <div className="p-6">
                      <p className="text-gray-600 text-sm text-center mb-6 leading-relaxed">
                          ¿Estás seguro de que deseas añadir a <strong className="text-black">@{banModal.username}</strong> a la lista negra?
                          <br/><br/>
                          <span className="text-xs bg-gray-100 p-2 rounded block border border-gray-200">
                              Esta acción impedirá que el usuario publique nuevos comentarios en toda la plataforma.
                          </span>
                      </p>
                      <div className="flex gap-3">
                          <button onClick={() => setBanModal(null)} className="flex-1 py-3 border border-gray-200 rounded-lg text-xs font-bold uppercase text-gray-500 hover:bg-gray-50 transition-colors">Cancelar</button>
                          <button onClick={confirmBan} className="flex-1 py-3 bg-red-600 text-white rounded-lg text-xs font-bold uppercase hover:bg-red-700 transition-colors shadow-lg flex items-center justify-center gap-2">
                              <Ban size={14} /> Confirmar
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      <div className="flex items-center gap-3 mb-8">
        <MessageSquare className="text-news-red" />
        <h3 className="font-serif font-black text-2xl uppercase tracking-tighter">NEXA Community ({comments.length})</h3>
      </div>

      <div className={`p-6 mb-10 rounded-sm ${flatMode ? 'bg-white border-t border-b border-gray-100' : 'bg-gray-50 border-l-4 border-black'}`}>
        {isUserBanned && (
            <div className="mb-4 p-4 bg-red-50 text-red-700 text-xs font-bold uppercase tracking-widest rounded border border-red-200 flex items-center gap-2">
                <Ban size={16} /> Tu cuenta ha sido suspendida para comentar.
            </div>
        )}

        {!currentUser && !isUserBanned && (
            <div className="mb-4 p-3 bg-blue-50 text-blue-800 text-xs rounded border border-blue-100 flex items-center gap-2">
                <UserIcon size={14} /> Inicia sesión para comentar con tu cuenta verificada.
            </div>
        )}
        
        {!isUserBanned && (
            <form onSubmit={(e) => { e.preventDefault(); handleCommentSubmit(newCommentText); }} className="space-y-4">
            <div>
                <div className="relative">
                    <input 
                    type="text" 
                    placeholder="Tu nombre de usuario público..." 
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    disabled={!!currentUser}
                    className={`w-full p-3 text-sm focus:border-black outline-none font-bold ${flatMode ? 'bg-white border-b border-gray-200' : 'bg-white border border-gray-200'} ${currentUser ? 'text-gray-500 bg-gray-50 cursor-not-allowed' : ''}`}
                    />
                    {currentUser && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500" title="Sesión iniciada">
                            <CheckCircle size={16} />
                        </div>
                    )}
                </div>
            </div>
            <div>
                <textarea 
                placeholder="¿Qué opinas de la noticia? Únete al debate..." 
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                className={`w-full p-3 text-sm focus:border-black outline-none h-24 resize-none ${flatMode ? 'bg-white border-b border-gray-200' : 'bg-white border border-gray-200'}`}
                />
            </div>
            <button 
                type="submit" 
                disabled={(!userName && !currentUser) || !newCommentText}
                className="bg-black text-white text-xs font-bold uppercase tracking-widest px-6 py-3 hover:bg-news-red transition-colors disabled:opacity-50"
            >
                Publicar Comentario
            </button>
            </form>
        )}
      </div>

      <div className="space-y-6">
        {comments.length > 0 ? (
            renderCommentsRecursive(null, 0)
        ) : (
            <div className="text-center py-8 text-gray-400 text-sm">
                Sé el primero en comentar esta noticia.
            </div>
        )}
      </div>
    </div>
  );
};

export default CommentsSection;