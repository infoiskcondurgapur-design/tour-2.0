import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, LogIn, ShieldCheck, AlertCircle, Download } from 'lucide-react';

export const ADMIN_LOGIN_EMAIL = 'info.iskcondurgapur@gmail.com';
const ADMIN_LOGIN_PASS = 'abh!jit02';
export const ADMIN_AUTH_STORAGE_KEY = 'tour_admin_auth_v1';

interface AdminLoginViewProps {
  onLoginSuccess: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail === ADMIN_LOGIN_EMAIL && password === ADMIN_LOGIN_PASS) {
      localStorage.setItem(ADMIN_AUTH_STORAGE_KEY, ADMIN_LOGIN_EMAIL);
      setError(null);
      onLoginSuccess();
    } else {
      setError('Invalid Email ID or Password. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25">
            <ShieldCheck className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            ISKCON Durgapur — Tour 2.0
          </h1>
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
            Admin Portal Login
          </p>
        </div>

        {/* Login Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5"
        >
          {error && (
            <div className="flex items-center gap-2.5 bg-rose-500/15 border border-rose-500/30 text-rose-300 rounded-xl px-3.5 py-2.5 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Admin ID (Email)
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                placeholder="info.iskcondurgapur@gmail.com"
                className="w-full bg-slate-950 border border-slate-800 focus:border-orange-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Enter admin password"
                className="w-full bg-slate-950 border border-slate-800 focus:border-orange-500 rounded-xl pl-10 pr-11 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-sm font-extrabold shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In to Tour 2.0</span>
          </button>
        </form>

        <div className="pt-2 border-t border-slate-800/80 space-y-2">
          <p className="text-center text-[11px] font-semibold text-slate-400">
            Download Official Android Apps (.apk)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <a
              href="/downloads/Yatra-Pilgrim-App-v1.0.apk"
              download="Yatra-Pilgrim-App-v1.0.apk"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-emerald-500/30 hover:border-emerald-400 text-emerald-300 text-xs font-bold transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Pilgrim App</span>
            </a>
            <a
              href="/downloads/Yatra-Admin-Scanner-v1.9.apk"
              download="Yatra-Admin-Scanner-v1.9.apk"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-sky-500/30 hover:border-sky-400 text-sky-300 text-xs font-bold transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Admin Scanner</span>
            </a>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500">
          Authorized ISKCON Durgapur Tour Administrators only.
        </p>
      </div>
    </div>
  );
};
