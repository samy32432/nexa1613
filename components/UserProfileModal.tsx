
import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { authService } from '../services/authService';
import { X, User as UserIcon, Save, AlertCircle, CheckCircle, Clock, Shield, Lock, AlertTriangle, Calendar } from 'lucide-react';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onUpdate: (user: User) => void;
}

const UserProfileModal: React.FC<UserProfileModalProps> = ({ isOpen, onClose, currentUser, onUpdate }) => {
  const [name, setName] = useState(currentUser.name);
  const [username, setUsername] = useState(currentUser.username);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  
  // Confirmation State
  const [showConfirmation, setShowConfirmation] = useState(false);
  
  // Calculate days remaining for username change
  const [daysRemaining, setDaysRemaining] = useState(0);
  const [unlockDate, setUnlockDate] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
        setName(currentUser.name);
        setUsername(currentUser.username);
        setStatus('idle');
        setMessage('');
        setShowConfirmation(false);

        if (currentUser.lastUsernameChange) {
            const lastChange = new Date(currentUser.lastUsernameChange).getTime();
            const now = Date.now();
            const diffDays = (now - lastChange) / (1000 * 60 * 60 * 24);
            if (diffDays < 30) {
                setDaysRemaining(Math.ceil(30 - diffDays));
                // Calculate unlock date
                const unlock = new Date(lastChange + (30 * 24 * 60 * 60 * 1000));
                setUnlockDate(unlock.toLocaleDateString());
            } else {
                setDaysRemaining(0);
                setUnlockDate(null);
            }
        } else {
            setDaysRemaining(0);
            setUnlockDate(null);
        }
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handlePreSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      
      // If username changed, show warning first
      if (username.trim() !== currentUser.username) {
          setShowConfirmation(true);
      } else {
          // If only name changed, proceed directly
          performUpdate();
      }
  };

  const performUpdate = async () => {
    setStatus('loading');
    setMessage('');

    const result = await authService.updateProfile(currentUser.id, {
        name: name.trim(),
        username: username.trim()
    });

    if (result.success && result.user) {
        setStatus('success');
        setMessage(result.message || 'Perfil actualizado');
        onUpdate(result.user);
        
        // Recalculate lock if username changed
        if (result.user.username !== currentUser.username) {
            setDaysRemaining(30);
            const unlock = new Date(Date.now() + (30 * 24 * 60 * 60 * 1000));
            setUnlockDate(unlock.toLocaleDateString());
        }
        
        setShowConfirmation(false); // Close confirmation if open

        setTimeout(() => {
            if(status === 'success') setStatus('idle'); 
        }, 2000);
    } else {
        setStatus('error');
        setMessage(result.message || 'Error al actualizar perfil');
        setShowConfirmation(false); // Close confirmation on error to check inputs
    }
  };

  const hasChanges = name !== currentUser.name || username !== currentUser.username;

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white w-full max-w-lg rounded-xl shadow-2xl overflow-hidden relative flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-black p-6 flex items-center justify-between text-white shrink-0">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-news-red">
                    <UserIcon size={20} />
                </div>
                <div>
                    <h2 className="font-serif font-black text-xl italic uppercase tracking-wider">Mi Cuenta</h2>
                    <p className="text-[10px] text-gray-400 font-sans tracking-widest uppercase">Configuración de Perfil</p>
                </div>
            </div>
            {!showConfirmation && (
                <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-gray-400 hover:text-white">
                    <X size={20} />
                </button>
            )}
        </div>

        {/* Confirmation Overlay View */}
        {showConfirmation ? (
            <div className="p-8 flex flex-col items-center text-center animate-fade-in flex-grow overflow-y-auto">
                <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mb-6">
                    <AlertTriangle size={32} />
                </div>
                <h3 className="font-serif font-black text-2xl uppercase mb-4">¿Estás seguro?</h3>
                <p className="text-gray-600 mb-6 text-sm leading-relaxed">
                    Vas a cambiar tu nombre de usuario de <strong>@{currentUser.username}</strong> a <strong>@{username}</strong>.
                </p>
                <div className="bg-orange-50 border border-orange-100 p-4 rounded-lg mb-8 text-left w-full">
                    <div className="flex items-start gap-3">
                        <Clock size={20} className="text-orange-500 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-xs font-bold uppercase text-orange-700 mb-1">Regla de los 30 días</p>
                            <p className="text-xs text-orange-600">
                                Por seguridad, una vez realizado el cambio, <strong>no podrás volver a modificar tu usuario durante 30 días</strong>.
                            </p>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col-reverse md:flex-row gap-3 w-full">
                    <button 
                        onClick={() => setShowConfirmation(false)} 
                        className="flex-1 py-3 border border-gray-200 rounded-lg text-xs font-bold uppercase hover:bg-gray-50 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button 
                        onClick={performUpdate}
                        disabled={status === 'loading'}
                        className="flex-1 py-3 bg-black text-white rounded-lg text-xs font-bold uppercase hover:bg-news-red transition-colors shadow-lg disabled:opacity-50"
                    >
                        {status === 'loading' ? 'Procesando...' : 'Confirmar Cambio'}
                    </button>
                </div>
            </div>
        ) : (
            <>
                <form onSubmit={handlePreSubmit} className="p-6 md:p-8 flex-grow overflow-y-auto">
                    <div className="space-y-6">
                        
                        {/* Email (Read Only) */}
                        <div>
                            <label className="block text-[10px] font-bold uppercase text-gray-400 tracking-widest mb-2">Correo Electrónico (No editable)</label>
                            <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded p-3 text-gray-500 cursor-not-allowed">
                                <Shield size={16} />
                                <span className="text-sm font-bold">{currentUser.email}</span>
                                <Lock size={14} className="ml-auto text-gray-300" />
                            </div>
                        </div>

                        {/* Name */}
                        <div>
                            <label className="block text-[10px] font-bold uppercase text-gray-400 tracking-widest mb-2">Nombre Completo</label>
                            <input 
                                type="text" 
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-white border border-gray-200 rounded p-3 text-sm font-bold focus:border-black outline-none transition-colors"
                                placeholder="Tu nombre"
                            />
                        </div>

                        {/* Username */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <label className="text-[10px] font-bold uppercase text-gray-400 tracking-widest">Nombre de Usuario</label>
                                {daysRemaining > 0 ? (
                                    <span className="text-[9px] font-bold uppercase text-orange-600 flex items-center gap-1 bg-orange-50 px-2 py-0.5 rounded border border-orange-100">
                                        <Lock size={10} /> Bloqueado ({daysRemaining} días)
                                    </span>
                                ) : (
                                    <span className="text-[9px] font-bold uppercase text-green-600 flex items-center gap-1 bg-green-50 px-2 py-0.5 rounded border border-green-100">
                                        <CheckCircle size={10} /> Cambio Disponible
                                    </span>
                                )}
                            </div>
                            <div className={`relative ${daysRemaining > 0 ? 'opacity-60' : ''}`}>
                                <input 
                                    type="text" 
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    disabled={daysRemaining > 0}
                                    pattern="^[a-zA-Z0-9_]{3,15}$"
                                    className={`w-full bg-white border ${daysRemaining > 0 ? 'border-gray-200 bg-gray-50' : 'border-gray-200 focus:border-black'} rounded p-3 text-sm font-bold outline-none transition-colors pr-10`}
                                    placeholder="Usuario"
                                />
                                {daysRemaining > 0 && <Lock size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />}
                            </div>
                            
                            {daysRemaining > 0 ? (
                                <p className="text-[10px] text-orange-500 mt-2 flex items-center gap-1.5 font-medium">
                                    <Calendar size={12} /> Desbloqueo programado: {unlockDate}
                                </p>
                            ) : (
                                <p className="text-[10px] text-gray-400 mt-2">
                                    * Atención: Si cambias tu usuario, no podrás volver a modificarlo en 30 días.
                                </p>
                            )}
                        </div>

                        {/* Messages */}
                        {status === 'success' && (
                            <div className="bg-green-50 text-green-700 p-3 rounded text-xs font-bold flex items-center gap-2 animate-fade-in">
                                <CheckCircle size={16} /> {message}
                            </div>
                        )}
                        {status === 'error' && (
                            <div className="bg-red-50 text-red-600 p-3 rounded text-xs font-bold flex items-center gap-2 animate-fade-in">
                                <AlertCircle size={16} /> {message}
                            </div>
                        )}

                    </div>
                </form>

                <div className="p-6 border-t border-gray-100 flex items-center justify-end gap-3 bg-gray-50 shrink-0">
                    <button onClick={onClose} className="px-4 py-2 text-xs font-bold uppercase text-gray-500 hover:text-black transition-colors">
                        Cancelar
                    </button>
                    <button 
                        onClick={handlePreSubmit} 
                        disabled={!hasChanges || status === 'loading'}
                        className="bg-black text-white px-6 py-2 rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-news-red transition-colors disabled:opacity-50 flex items-center gap-2 shadow-lg"
                    >
                        {status === 'loading' ? 'Guardando...' : 'Guardar Cambios'} <Save size={16} />
                    </button>
                </div>
            </>
        )}

      </div>
    </div>
  );
};

export default UserProfileModal;
