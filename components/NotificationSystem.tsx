
import React, { useState, useEffect } from 'react';
import { dbService } from '../services/dbService';
import { SystemNotification } from '../types';
import { authService } from '../services/authService';
import { X, Bell, Info } from 'lucide-react';

const NotificationSystem: React.FC = () => {
  const [activeNotification, setActiveNotification] = useState<SystemNotification | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  // Extracted check logic to be reusable
  const checkForNotifications = async () => {
      const allNotifications = await dbService.getActiveNotifications();
      if (allNotifications.length === 0) {
          if (activeNotification) handleClose(); // Close if deleted
          return;
      }

      const user = authService.getCurrentUser();
      const seenIds = JSON.parse(localStorage.getItem('nexa_seen_notifications') || '[]');

      // Filtrar notificaciones válidas para este usuario y que NO hayan sido vistas
      // O que sean "showOnEntry" (prioridad)
      const validNotifications = allNotifications.filter(n => {
          if (n.target === 'subscribers') {
              if (!user) return false;
              if (!user.acceptsNotifications) return false;
          }
          
          // Si es "Show on Entry", la mostramos aunque haya otras
          // Si YA la vio, no la mostramos (salvo que queramos ser muy insistentes, pero lo normal es 1 vez)
          if (seenIds.includes(n.id)) return false;
          
          return true;
      });

      if (validNotifications.length > 0) {
          // Lógica "No Acumulable":
          // Priorizamos las que tienen "showOnEntry" activado.
          // Si hay varias, cogemos la más reciente.
          // Si no hay "showOnEntry", cogemos la última notificación general.
          
          const priority = validNotifications.filter(n => n.showOnEntry);
          const regular = validNotifications.filter(n => !n.showOnEntry);
          
          let targetNotif: SystemNotification | null = null;

          if (priority.length > 0) {
              // Sort priority by scheduled/created desc
              targetNotif = priority.sort((a,b) => {
                  const dateA = a.scheduledFor ? new Date(a.scheduledFor).getTime() : new Date(a.createdAt).getTime();
                  const dateB = b.scheduledFor ? new Date(b.scheduledFor).getTime() : new Date(b.createdAt).getTime();
                  return dateB - dateA;
              })[0];
          } else if (regular.length > 0) {
              // Sort regular by scheduled/created desc
              targetNotif = regular.sort((a,b) => {
                  const dateA = a.scheduledFor ? new Date(a.scheduledFor).getTime() : new Date(a.createdAt).getTime();
                  const dateB = b.scheduledFor ? new Date(b.scheduledFor).getTime() : new Date(b.createdAt).getTime();
                  return dateB - dateA;
              })[0];
          }

          if (targetNotif) {
              // Solo actualizar si es diferente a la actual
              if (!activeNotification || activeNotification.id !== targetNotif.id) {
                  setActiveNotification(targetNotif);
                  setTimeout(() => setIsVisible(true), 100);
              }
          }
      }
  };

  useEffect(() => {
    // Check on mount
    checkForNotifications();

    // Check periodically (backup)
    const interval = setInterval(checkForNotifications, 10000);

    // Check instantly when notified by DB service
    const handleUpdate = () => checkForNotifications();
    window.addEventListener('nexa-notification-update', handleUpdate);

    return () => {
        clearInterval(interval);
        window.removeEventListener('nexa-notification-update', handleUpdate);
    };
  }, [activeNotification]);

  const handleClose = () => {
      if (!activeNotification) return;
      setIsVisible(false);
      
      // Mark as seen locally
      const seenIds = JSON.parse(localStorage.getItem('nexa_seen_notifications') || '[]');
      if (!seenIds.includes(activeNotification.id)) {
          seenIds.push(activeNotification.id);
          localStorage.setItem('nexa_seen_notifications', JSON.stringify(seenIds));
      }

      // Remove from state after animation
      setTimeout(() => {
          setActiveNotification(null);
      }, 500);
  };

  if (!activeNotification) return null;

  // --- RENDERIZADO TIPO CARTA (MODAL CENTRADO) ---
  if (activeNotification.type === 'card') {
      return (
          <div className={`fixed inset-0 z-[300] flex items-center justify-center p-4 transition-opacity duration-500 ${isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose}></div>
              <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden relative z-10 transform transition-transform duration-500 scale-100 flex flex-col">
                  {activeNotification.imageUrl && (
                      <div className="w-full h-48 bg-gray-100 relative">
                          <img src={activeNotification.imageUrl} alt="" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                      </div>
                  )}
                  <button 
                      onClick={handleClose}
                      className={`absolute top-4 right-4 p-2 rounded-full transition-colors z-20 ${activeNotification.imageUrl ? 'bg-black/50 text-white hover:bg-black' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                  >
                      <X size={20} />
                  </button>
                  
                  <div className="p-8 text-center">
                      {!activeNotification.imageUrl && (
                          <div className="w-16 h-16 bg-news-red/10 text-news-red rounded-full flex items-center justify-center mx-auto mb-6">
                              <Bell size={32} />
                          </div>
                      )}
                      <h3 className="font-serif font-black text-2xl uppercase tracking-tight mb-4 leading-none text-black">
                          {activeNotification.title}
                      </h3>
                      <p className="text-gray-600 font-sans leading-relaxed text-sm">
                          {activeNotification.message}
                      </p>
                      <button 
                          onClick={handleClose}
                          className="mt-8 w-full bg-black text-white py-3 rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-news-red transition-colors shadow-lg"
                      >
                          Entendido
                      </button>
                  </div>
              </div>
          </div>
      );
  }

  // --- RENDERIZADO TIPO TOAST (ESQUINA) ---
  return (
      <div className={`fixed bottom-6 right-6 z-[200] max-w-sm w-full bg-white rounded-lg shadow-2xl border-l-4 border-news-red overflow-hidden transform transition-all duration-500 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
          <div className="p-4 flex gap-4">
              <div className="shrink-0 pt-1">
                  {activeNotification.imageUrl ? (
                      <img src={activeNotification.imageUrl} className="w-10 h-10 rounded object-cover shadow-sm" alt="" />
                  ) : (
                      <div className="w-10 h-10 bg-red-50 text-news-red rounded flex items-center justify-center">
                          <Bell size={20} />
                      </div>
                  )}
              </div>
              <div className="flex-grow">
                  <h4 className="font-bold text-sm uppercase mb-1 text-black">{activeNotification.title}</h4>
                  <p className="text-xs text-gray-500 leading-relaxed">{activeNotification.message}</p>
              </div>
              <button onClick={handleClose} className="shrink-0 text-gray-400 hover:text-black self-start">
                  <X size={16} />
              </button>
          </div>
      </div>
  );
};

export default NotificationSystem;
