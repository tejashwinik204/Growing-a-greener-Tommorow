import React, { useState } from 'react';
import { X, Lock, Mail, User as UserIcon, CheckCircle2, ShieldCheck } from 'lucide-react';
import { User, Role, Language } from '../../types';
import { initialUser, sampleFieldOfficer } from '../../data/initialData';
import { translations } from '../../i18n/translations';
import { signInWithGoogle } from '../../lib/firebase';
import { storage } from '../../services/storage';
import { authService } from '../../services/authService';
import { GoogleSignInButton } from '../GoogleSignInButton';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  language: Language;
  onLogin: (user: User) => void;
  onLogout: () => void;
}

type AuthMode = 'login' | 'register' | 'forgot_password';

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  language,
  onLogin,
  onLogout
}) => {
  const t = translations[language];
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('user');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (mode === 'login') {
      if (!email || !password) {
        setMessage({ type: 'error', text: t.auth.errFillBoth });
        return;
      }
      const user: User = {
        id: `usr-${Date.now()}`,
        name: email.split('@')[0].replace(/[._]/g, ' '),
        email: email,
        role: email.includes('admin') ? 'admin' : 'user',
        phone: '+91 98000 00000',
        department: 'Operations',
        joinedDate: new Date().toISOString().split('T')[0]
      };
      onLogin(user);
      setMessage({ type: 'success', text: t.auth.msgLoginSuccess });
      setTimeout(onClose, 800);
    } else if (mode === 'register') {
      if (!name || !email || !password) {
        setMessage({ type: 'error', text: t.auth.errAllMandatory });
        return;
      }
      const user: User = {
        id: `usr-${Date.now()}`,
        name: name,
        email: email,
        role: role,
        phone: '+91 98000 00000',
        department: role === 'admin' ? 'Administration' : 'Field Operations',
        joinedDate: new Date().toISOString().split('T')[0]
      };
      onLogin(user);
      setMessage({ type: 'success', text: t.auth.msgRegSuccess });
      setTimeout(onClose, 800);
    } else if (mode === 'forgot_password') {
      if (!email) {
        setMessage({ type: 'error', text: t.auth.errEnterRegEmail });
        return;
      }
      setMessage({
        type: 'success',
        text: `${t.auth.msgOtpSent} (${email})`
      });
      setTimeout(() => setMode('login'), 2200);
    }
  };

  const handleQuickDemo = (type: 'admin' | 'worker') => {
    if (type === 'admin') {
      onLogin(initialUser);
    } else {
      onLogin(sampleFieldOfficer);
    }
    setMessage({
      type: 'success',
      text: type === 'admin' ? t.auth.modalAdminDemo : t.auth.modalWorkerDemo
    });
    setTimeout(onClose, 600);
  };

  const handleGoogleSignIn = async () => {
    setMessage(null);
    setIsGoogleLoading(true);
    try {
      const { firebaseUser } = await signInWithGoogle();
      const cloudUser = await storage.hydrateFromCloud();
      const appUser: User = cloudUser || {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'GreenTrack User',
        email: firebaseUser.email || currentUser.email,
        role: 'user',
        phone: currentUser.phone || '+91 98000 00000',
        organization: currentUser.organization || 'GreenTrack',
        department: currentUser.department || 'Plant Care',
        joinedDate: new Date().toISOString().split('T')[0]
      };
      authService.setExternalSession(appUser);
      onLogin(appUser);
      setMessage({ type: 'success', text: t.auth.msgLoginSuccess });
      setTimeout(onClose, 500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.auth.errFillBoth;
      if (!msg.includes('popup-closed-by-user')) {
        setMessage({ type: 'error', text: msg });
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          aria-label={t.common.close}
        >
          <X className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-1">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">
              {mode === 'login' && t.auth.modalSignInTitle}
              {mode === 'register' && t.auth.modalRegisterTitle}
              {mode === 'forgot_password' && t.auth.modalResetTitle}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {mode === 'login' && t.auth.modalSignInDesc}
            {mode === 'register' && t.auth.modalRegisterDesc}
            {mode === 'forgot_password' && t.auth.modalResetDesc}
          </p>
        </div>

        {/* Current User Quick Info */}
        <div className="mb-5 rounded-xl border border-emerald-900/10 bg-emerald-50/50 p-3 dark:border-emerald-900/30 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-white font-bold text-xs">
                {currentUser.name.charAt(0)}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{currentUser.name}</p>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{currentUser.email}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400 uppercase text-[10px]">
                    {currentUser.role === 'admin'
                      ? t.common.roleAdmin
                      : currentUser.role === 'manager'
                      ? t.common.roleManager
                      : t.common.roleWorker}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline dark:text-rose-400"
            >
              {t.auth.modalSignOut}
            </button>
          </div>
        </div>

        {/* Feedback Message */}
        {message && (
          <div className={`mb-4 flex items-center gap-2 rounded-lg p-2.5 text-xs ${
            message.type === 'success' 
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-300' 
              : 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950 dark:border-rose-800 dark:text-rose-300'
          }`}>
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{message.text}</span>
          </div>
        )}

        {/* Google Sign-In */}
        <div className="mb-4">
          <GoogleSignInButton
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading}
            label={t.auth.googleSignIn}
          />
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t.auth.fullName}
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Ramesh Rao"
                  className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.auth.email}
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer@prematharu.org"
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {mode !== 'forgot_password' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t.auth.password}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessage(null);
                      setMode('forgot_password');
                    }}
                    className="text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                  >
                    {t.auth.forgotPassword}
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t.auth.modalAssignedRole}
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="user">{t.auth.roleWorkerOpt}</option>
                <option value="admin">{t.auth.roleAdminOpt}</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-emerald-800 py-2.5 px-4 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900 transition-colors"
          >
            {mode === 'login' && t.auth.login}
            {mode === 'register' && t.auth.register}
            {mode === 'forgot_password' && t.auth.modalDispatchReset}
          </button>
        </form>

        {/* Mode Switcher */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
          {mode === 'login' && (
            <button
              type="button"
              onClick={() => {
                setMessage(null);
                setMode('register');
              }}
              className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              {t.auth.modalNeedAccount}
            </button>
          )}

          {(mode === 'register' || mode === 'forgot_password') && (
            <button
              type="button"
              onClick={() => {
                setMessage(null);
                setMode('login');
              }}
              className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              {t.auth.modalAlreadyReg}
            </button>
          )}
        </div>

        {/* 1-Click Demo Evaluation Profiles */}
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/40">
          <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2">
            {t.auth.modalDemoProfiles}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemo('admin')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-white py-2 px-2.5 text-[11px] font-medium text-emerald-800 shadow-xs hover:bg-emerald-50 transition-colors dark:border-emerald-800 dark:bg-slate-800 dark:text-emerald-300"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t.auth.modalAdminDemo}</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemo('worker')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-white py-2 px-2.5 text-[11px] font-medium text-blue-800 shadow-xs hover:bg-blue-50 transition-colors dark:border-blue-800 dark:bg-slate-800 dark:text-blue-300"
            >
              <UserIcon className="h-3.5 w-3.5" />
              <span>{t.auth.modalWorkerDemo}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
