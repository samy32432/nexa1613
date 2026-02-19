
import React, { useState } from 'react';
import { X, Mail, Lock, User as UserIcon, ArrowRight, AlertCircle, CheckCircle, AtSign, Bell } from 'lucide-react';
import { authService } from '../services/authService';
import { User } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User) => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    acceptsNotifications: false
  });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMessage('');

    try {
      if (mode === 'register') {
        const result = await authService.register(
            formData.name, 
            formData.username, 
            formData.email, 
            formData.password,
            formData.acceptsNotifications
        );
        if (result.success && result.user) {
          setStatus('success');
          setTimeout(() => {
            onLoginSuccess(result.user!);
            onClose();
          }, 1500);
        } else {
          setStatus('error');
          setErrorMessage(result.message || 'Error en el registro');
        }
      } else {
        const result = await authService.login(formData.email, formData.password);
        if (result.success && result.user) {
          setStatus('success');
          setTimeout(() => {
            onLoginSuccess(result.user!);
            onClose();
          }, 1000);
        } else {
          setStatus('error');
          setErrorMessage(result.message || 'Error en el inicio de sesión');
        }
      }
    } catch (error) {
      setStatus('error');
      setErrorMessage('Ocurrió un error inesperado.');
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white w-full max-w-md rounded-xl shadow-2xl overflow-hidden relative flex flex-col">
        
        {/* Header Image/Pattern - Simplified z-index */}
        <div className="h-32 bg-black relative flex items-center justify-center shrink-0">
            <div className="absolute inset-0 bg-news-red/20"></div>
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-news-red rounded-full blur-[60px]"></div>
            <h2 className="font-serif font-black text-3xl text-white italic tracking-tighter relative z-10">
                {mode === 'login' ? 'Bienvenido de nuevo' : 'Únete a NEXA'}
            </h2>
            <button onClick={onClose} className="absolute top-4 right-4 text-white/50 hover:text-white transition-colors z-20">
                <X size={24} />
            </button>
        </div>

        {/* Tabs - Ensured high z-index and pointer events */}
        <div className="flex border-b border-gray-100 relative z-20 bg-white">
            <button 
                type="button"
                onClick={() => {setMode('login'); setStatus('idle'); setErrorMessage('');}}
                className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest transition-colors outline-none ${mode === 'login' ? 'text-news-red border-b-2 border-news-red bg-red-50/30' : 'text-gray-400 hover:text-black hover:bg-gray-50'}`}
            >
                Iniciar Sesión
            </button>
            <button 
                type="button"
                onClick={() => {setMode('register'); setStatus('idle'); setErrorMessage('');}}
                className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest transition-colors outline-none ${mode === 'register' ? 'text-news-red border-b-2 border-news-red bg-red-50/30' : 'text-gray-400 hover:text-black hover:bg-gray-50'}`}
            >
                Crear Cuenta
            </button>
        </div>

        {/* Form */}
        <div className="p-8 relative z-10">
            {status === 'success' ? (
                <div className="flex flex-col items-center justify-center py-8 text-center animate-fade-in">
                    <CheckCircle size={48} className="text-green-500 mb-4" />
                    <h3 className="font-bold text-xl mb-2 text-black">¡Todo listo!</h3>
                    <p className="text-gray-500 text-sm">Accediendo a tu cuenta...</p>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    {mode === 'register' && (
                        <>
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase text-gray-400 tracking-widest">Nombre Completo</label>
                                <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-lg p-3 focus-within:border-black focus-within:bg-white transition-colors">
                                    <UserIcon size={18} className="text-gray-400" />
                                    <input 
                                        type="text" 
                                        required 
                                        value={formData.name}
                                        onChange={e => setFormData({...formData, name: e.target.value})}
                                        placeholder="Ej. Juan Pérez"
                                        className="bg-transparent outline-none text-sm font-bold w-full text-black"
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase text-gray-400 tracking-widest">Nombre de Usuario (Público)</label>
                                <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-lg p-3 focus-within:border-black focus-within:bg-white transition-colors">
                                    <AtSign size={18} className="text-gray-400" />
                                    <input 
                                        type="text" 
                                        required 
                                        pattern="^[a-zA-Z0-9_]{3,15}$"
                                        title="3-15 caracteres, solo letras, números y guion bajo."
                                        value={formData.username}
                                        onChange={e => setFormData({...formData, username: e.target.value})}
                                        placeholder="Ej. juan_perez"
                                        className="bg-transparent outline-none text-sm font-bold w-full text-black"
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-gray-400 tracking-widest">Correo Electrónico</label>
                        <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-lg p-3 focus-within:border-black focus-within:bg-white transition-colors">
                            <Mail size={18} className="text-gray-400" />
                            <input 
                                type="email" 
                                required 
                                value={formData.email}
                                onChange={e => setFormData({...formData, email: e.target.value})}
                                placeholder="tu@email.com"
                                className="bg-transparent outline-none text-sm font-bold w-full text-black"
                            />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-gray-400 tracking-widest">Contraseña</label>
                        <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-lg p-3 focus-within:border-black focus-within:bg-white transition-colors">
                            <Lock size={18} className="text-gray-400" />
                            <input 
                                type="password" 
                                required 
                                value={formData.password}
                                onChange={e => setFormData({...formData, password: e.target.value})}
                                placeholder="••••••••"
                                className="bg-transparent outline-none text-sm font-bold w-full text-black"
                            />
                        </div>
                    </div>

                    {mode === 'register' && (
                        <label className="flex items-start gap-3 bg-gray-50 p-3 rounded-lg border border-gray-100 cursor-pointer hover:bg-gray-100 transition-colors select-none group">
                            <div className="relative flex items-center justify-center shrink-0 mt-0.5">
                                <input 
                                    type="checkbox" 
                                    checked={formData.acceptsNotifications} 
                                    onChange={(e) => setFormData({...formData, acceptsNotifications: e.target.checked})}
                                    className="peer sr-only"
                                />
                                <div className="w-5 h-5 rounded border-2 border-gray-300 bg-white peer-checked:bg-black peer-checked:border-black transition-all"></div>
                                <CheckCircle size={12} className="text-white absolute opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none" />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-black group-hover:text-news-red transition-colors">Acepto recibir notificaciones</p>
                                <p className="text-[10px] text-gray-500 mt-0.5">Recibe alertas de últimas noticias y novedades importantes en tu pantalla. (Opcional)</p>
                            </div>
                        </label>
                    )}

                    {status === 'error' && (
                        <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg text-xs font-bold animate-fade-in border border-red-100">
                            <AlertCircle size={16} /> {errorMessage}
                        </div>
                    )}

                    <button 
                        type="submit" 
                        disabled={status === 'loading'}
                        className="w-full bg-black text-white py-4 rounded-lg font-bold uppercase tracking-widest hover:bg-news-red transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl hover:-translate-y-1 disabled:opacity-50 disabled:hover:translate-y-0"
                    >
                        {status === 'loading' ? 'Procesando...' : (mode === 'login' ? 'Entrar' : 'Registrarse')} <ArrowRight size={16} />
                    </button>
                </form>
            )}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
