
import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { Lock, User as UserIcon, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import { Logo } from './Logo';

interface LoginScreenProps {
  onLogin: (user: User) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [aiGreeting, setAiGreeting] = useState('');

  useEffect(() => {
    const fetchGreeting = async () => {
      try {
        const res = await fetch('https://api.ot-control.es/api/ai/greeting');
        if (res.ok) {
          const data = await res.json();
          if (typeof data.result === 'string') {
            setAiGreeting(data.result);
          }
        }
      } catch (err) {
        console.error("Greeting Error:", err);
      }
    };
    fetchGreeting();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('https://api.ot-control.es/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error de autenticación');
      }

      // Store token (optional, for persistency)
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      onLogin(data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-blue-600/20 blur-[100px]"></div>
        <div className="absolute bottom-[0%] right-[0%] w-[40%] h-[40%] rounded-full bg-blue-500/10 blur-[100px]"></div>
      </div>

      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden z-10 flex flex-col relative">
        {/* AI Greeting Badge */}
        {aiGreeting && (
          <div className="absolute top-0 left-0 w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold py-1 px-4 text-center flex items-center justify-center gap-2 shadow-md">
            <Sparkles className="w-3 h-3 text-yellow-300 animate-pulse" />
            <span>{aiGreeting}</span>
          </div>
        )}

        <div className="bg-white p-10 text-center relative border-b border-gray-100 mt-4">
          <div className="flex justify-center mb-6 scale-125">
            <Logo iconOnly className="h-16" />
          </div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tighter">
            OT<span className="text-blue-600 font-light mx-1">|</span>Control
          </h1>
          <p className="text-blue-600 mt-2 text-sm font-semibold tracking-wide uppercase">Gestiona tus Órdenes de Trabajooooooooooooooooooooooooooooooooooooooooooooooooo</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Usuario</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon className="h-5 w-5 text-gray-400 group-focus-within:text-blue-600 transition-colors" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl leading-5 bg-gray-50 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 transition-all duration-200 sm:text-sm"
                  placeholder="admin"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Contraseña</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400 group-focus-within:text-blue-600 transition-colors" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl leading-5 bg-gray-50 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 transition-all duration-200 sm:text-sm"
                  placeholder="admin123"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg border border-red-100 animate-shake">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center gap-2 py-4 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all shadow-lg shadow-blue-200 disabled:opacity-70 mt-2"
            >
              {isLoading ? 'Iniciando sesión...' : (
                <>Acceder al Sistema <ArrowRight className="w-5 h-5" /></>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              OT-Control v1.5 • 2024
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
