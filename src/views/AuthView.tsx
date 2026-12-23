import React, { useState } from 'react';
import { 
  Sprout, 
  Mail, 
  Lock, 
  User as UserIcon, 
  Phone, 
  Building, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  Globe, 
  Trees, 
  Radio, 
  Leaf,
  KeyRound,
  RefreshCw
} from 'lucide-react';
import { User, Role, Language } from '../types';
import { authService } from '../services/authService';
import { storage } from '../services/storage';
import { signInWithGoogle } from '../lib/firebase';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { translations } from '../i18n/translations';

interface AuthViewProps {
  onLoginSuccess: (user: User) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
}

type AuthMode = 'login' | 'register' | 'forgot_password';

export const AuthView: React.FC<AuthViewProps> = ({
  onLoginSuccess,
  language,
  onLanguageChange
}) => {
  const t = translations[language];

  const [mode, setMode] = useState<AuthMode>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Login Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Registration Form State
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regOrg, setRegOrg] = useState('');
  const [regRole, setRegRole] = useState<Role>('worker');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  // Forgot Password State
  const [resetEmail, setResetEmail] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [dispatchedOtpPreview, setDispatchedOtpPreview] = useState<string | null>(null);

  // Language Dropdown
  const [isLangOpen, setIsLangOpen] = useState(false);
  const languageLabels: Record<Language, { label: string; native: string }> = {
    en: { label: 'English', native: 'EN' },
    kn: { label: 'ಕನ್ನಡ', native: 'KN' },
    hi: { label: 'हिन्दी', native: 'HI' },
    ta: { label: 'தமிழ்', native: 'TA' },
    te: { label: 'తెలుగు', native: 'TE' }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!loginEmail.trim() || !loginPassword) {
      setFeedback({ type: 'error', message: t.auth.errFillBoth });
      return;
    }

    setIsLoading(true);
    try {
      const result = await authService.login(loginEmail, loginPassword, rememberMe);
      if (result.success && result.user) {
        setFeedback({ type: 'success', message: t.auth.msgLoginSuccess });
        setTimeout(() => {
          onLoginSuccess(result.user!);
        }, 600);
      } else {
        setFeedback({ type: 'error', message: result.error || t.auth.errFillBoth });
      }
    } catch {
      setFeedback({ type: 'error', message: t.auth.errFillBoth });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!regName.trim() || !regEmail.trim() || !regPhone.trim() || !regOrg.trim() || !regPassword) {
      setFeedback({ type: 'error', message: t.auth.errAllMandatory });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(regEmail.trim())) {
      setFeedback({ type: 'error', message: t.auth.errInvalidEmail });
      return;
    }

    if (regPassword.length < 6) {
      setFeedback({ type: 'error', message: t.auth.errPassLength });
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setFeedback({ type: 'error', message: t.auth.errPassMismatch });
      return;
    }

    setIsLoading(true);
    try {
      const result = await authService.register({
        name: regName,
        email: regEmail,
        phone: regPhone,
        organization: regOrg,
        role: regRole,
        password: regPassword
      });

      if (result.success && result.user) {
        setFeedback({ type: 'success', message: t.auth.msgRegSuccess });
        setTimeout(() => {
          onLoginSuccess(result.user!);
        }, 700);
      } else {
        setFeedback({ type: 'error', message: result.error || t.auth.errAllMandatory });
      }
    } catch {
      setFeedback({ type: 'error', message: t.auth.errAllMandatory });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPasswordRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!resetEmail.trim()) {
      setFeedback({ type: 'error', message: t.auth.errEnterRegEmail });
      return;
    }

    setIsLoading(true);
    try {
      const result = await authService.requestPasswordReset(resetEmail);
      if (result.success && resOtpOrEmpty(result.otp)) {
        setDispatchedOtpPreview(result.otp!);
        setResetStep('verify');
        setFeedback({ 
          type: 'success', 
          message: `${t.auth.msgOtpSent} (${result.otp})` 
        });
      } else {
        setFeedback({ type: 'error', message: result.error || t.auth.errEnterRegEmail });
      }
    } catch {
      setFeedback({ type: 'error', message: t.auth.errEnterRegEmail });
    } finally {
      setIsLoading(false);
    }
  };

  const resOtpOrEmpty = (otp?: string) => Boolean(otp);

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!resetOtp.trim() || !newPassword) {
      setFeedback({ type: 'error', message: t.auth.errProvideOtp });
      return;
    }

    if (newPassword.length < 6) {
      setFeedback({ type: 'error', message: t.auth.errNewPassLength });
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setFeedback({ type: 'error', message: t.auth.errPassMismatch });
      return;
    }

    setIsLoading(true);
    try {
      const result = await authService.resetPassword(resetEmail, resetOtp, newPassword);
      if (result.success) {
        setFeedback({ type: 'success', message: t.auth.msgPassUpdated });
        setLoginEmail(resetEmail);
        setTimeout(() => {
          setMode('login');
          setResetStep('request');
          setDispatchedOtpPreview(null);
        }, 1500);
      } else {
        setFeedback({ type: 'error', message: result.error || t.auth.errProvideOtp });
      }
    } catch {
      setFeedback({ type: 'error', message: t.auth.errProvideOtp });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemoLogin = async (role: 'admin' | 'manager' | 'worker') => {
    let email = 'admin@prematharu.org';
    if (role === 'manager') email = 'manager@prematharu.org';
    if (role === 'worker') email = 'worker@prematharu.org';

    setLoginEmail(email);
    setLoginPassword('PremaTharu@2026');
    setFeedback(null);
    setIsLoading(true);

    try {
      const res = await authService.login(email, 'PremaTharu@2026', true);
      if (res.success && res.user) {
        setFeedback({ type: 'success', message: `${t.auth.msgLoginSuccess} (${res.user.name})` });
        setTimeout(() => {
          onLoginSuccess(res.user!);
        }, 500);
      }
    } catch {
      setFeedback({ type: 'error', message: t.auth.errFillBoth });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setFeedback(null);
    setIsLoading(true);
    try {
      const { firebaseUser } = await signInWithGoogle();
      const cloudUser = await storage.hydrateFromCloud();
      const appUser: User = cloudUser || {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'GreenTrack User',
        email: firebaseUser.email || '',
        role: 'user',
        phone: '+91 98000 00000',
        organization: 'GreenTrack',
        department: 'Plant Care',
        joinedDate: new Date().toISOString().split('T')[0]
      };
      authService.setExternalSession(appUser);
      setFeedback({ type: 'success', message: t.auth.msgLoginSuccess });
      setTimeout(() => {
        onLoginSuccess(appUser);
      }, 400);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.auth.errFillBoth;
      if (!msg.includes('popup-closed-by-user')) {
        setFeedback({ type: 'error', message: msg });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 font-sans selection:bg-emerald-500 selection:text-white">
      {/* LEFT COLUMN: HERO IDENTITY & SACRED GROVE PANORAMA */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-emerald-950 text-white lg:w-1/2 p-6 sm:p-10 lg:p-14 border-r border-emerald-900/30">
        <img
          src="/src/assets/images/prema_tharu_grove_1794401245843.jpg"
          alt={t.appName}
          className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-overlay scale-105"
          referrerPolicy="no-referrer"
        />

        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl pointer-events-none" />

        {/* Top Branding Lockup */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-900/40 border border-emerald-300/30">
              <Sprout className="h-6 w-6 stroke-[2.5]" />
            </div>
            <div>
              <span className="font-display text-sm font-black tracking-wider text-emerald-300 uppercase block">
                {t.appBrandLine1}
              </span>
              <span className="font-display text-lg font-black tracking-tight text-white block">
                {t.appBrandLine2}
              </span>
            </div>
          </div>

          {/* Multilingual Selector on Hero */}
          <div className="relative">
            <button
              onClick={() => setIsLangOpen(!isLangOpen)}
              className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-emerald-100 backdrop-blur-md hover:bg-white/20 transition-colors"
              title={t.layout.selectLanguageTitle}
            >
              <Globe className="h-3.5 w-3.5 text-emerald-300" />
              <span>{languageLabels[language].label}</span>
            </button>

            {isLangOpen && (
              <div className="absolute right-0 mt-2 w-36 rounded-xl border border-emerald-800 bg-slate-900 p-1 shadow-2xl z-50">
                {(Object.keys(languageLabels) as Language[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => {
                      onLanguageChange(key);
                      setIsLangOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-xs rounded-lg text-left transition-colors ${
                      language === key ? 'bg-emerald-800 text-white font-bold' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span>{languageLabels[key].label}</span>
                    <span className="font-mono text-[10px] text-slate-400">{languageLabels[key].native}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Central Vision & GreenTrack Manifesto */}
        <div className="relative z-10 my-8 sm:my-12 max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-900/60 px-3.5 py-1 text-xs font-semibold text-emerald-200 backdrop-blur-md shadow-inner mb-4">
            <Leaf className="h-3.5 w-3.5 text-emerald-400" />
            <span>{t.auth.heroBadge}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
            {t.auth.heroTitle}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-emerald-100/85 leading-relaxed font-normal">
            {t.auth.heroDesc}
          </p>

          {/* 3 Pillar Highlights */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-xs">
              <span className="text-emerald-400 font-bold text-xs uppercase block">{t.auth.pillar1Label}</span>
              <span className="text-sm font-bold text-white mt-1 block">{t.auth.pillar1Title}</span>
              <span className="text-[11px] text-emerald-200/70 mt-0.5 block">{t.auth.pillar1Desc}</span>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-xs">
              <span className="text-teal-400 font-bold text-xs uppercase block">{t.auth.pillar2Label}</span>
              <span className="text-sm font-bold text-white mt-1 block">{t.auth.pillar2Title}</span>
              <span className="text-[11px] text-emerald-200/70 mt-0.5 block">{t.auth.pillar2Desc}</span>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-xs">
              <span className="text-amber-400 font-bold text-xs uppercase block">{t.auth.pillar3Label}</span>
              <span className="text-sm font-bold text-white mt-1 block">{t.auth.pillar3Title}</span>
              <span className="text-[11px] text-emerald-200/70 mt-0.5 block">{t.auth.pillar3Desc}</span>
            </div>
          </div>
        </div>

        {/* Footer Mission Statement */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-300/80 border-t border-emerald-900/40 pt-4">
          <span>{t.auth.footerMission}</span>
          <span className="flex items-center gap-1.5 font-mono">
            <Radio className="h-3 w-3 text-emerald-400 animate-pulse" />
            <span>{t.auth.gatewayStatus}</span>
          </span>
        </div>
      </div>

      {/* RIGHT COLUMN: AUTHENTICATION PORTAL */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md">
          {/* Form Header */}
          <div className="mb-6">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
              <Trees className="h-4 w-4" />
              <span>{t.auth.accessGateway}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
              {mode === 'login' && t.auth.signInTitle}
              {mode === 'register' && t.auth.registerTitle}
              {mode === 'forgot_password' && t.auth.recoveryTitle}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {mode === 'login' && t.auth.signInSubtitle}
              {mode === 'register' && t.auth.registerSubtitle}
              {mode === 'forgot_password' && t.auth.recoverySubtitle}
            </p>
          </div>

          {/* Feedback Banner */}
          {feedback && (
            <div className={`mb-5 flex items-start gap-2.5 rounded-xl p-3.5 text-xs font-medium border transition-all ${
              feedback.type === 'success' 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                : feedback.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300'
                : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/60 dark:border-blue-800 dark:text-blue-300'
            }`}>
              {feedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed">{feedback.message}</span>
            </div>
          )}

          {/* Google Sign-In Option */}
          {mode !== 'forgot_password' && (
            <div className="mb-5 space-y-2">
              <GoogleSignInButton
                onClick={handleGoogleLogin}
                disabled={isLoading}
                label={t.auth.googleSignIn}
              />
              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                {t.auth.googleConnectHint}
              </p>
              <div className="relative flex items-center py-2">
                <div className="grow border-t border-slate-200 dark:border-slate-800" />
                <span className="shrink mx-3 text-[11px] font-medium text-slate-400">
                  {t.auth.orEmailLogin}
                </span>
                <div className="grow border-t border-slate-200 dark:border-slate-800" />
              </div>
            </div>
          )}

          {/* 1. LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.auth.emailRequired}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@prematharu.org"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 transition-all shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t.auth.passwordRequired}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedback(null);
                      setResetEmail(loginEmail);
                      setMode('forgot_password');
                    }}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline dark:text-emerald-400"
                  >
                    {t.auth.forgotPassword}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 transition-all shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me Checkbox */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded-md border-slate-300 text-emerald-700 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-900"
                  />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{t.auth.rememberMe}</span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl bg-emerald-800 py-3 text-xs font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60 transition-all cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>{t.auth.verifying}</span>
                  </>
                ) : (
                  <>
                    <span>{t.auth.loginButton}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {/* Registration Link */}
              <div className="pt-3 text-center text-xs text-slate-600 dark:text-slate-400 border-t border-slate-200/80 dark:border-slate-800">
                <span>{t.auth.noAccount} </span>
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setMode('register');
                  }}
                  className="font-bold text-emerald-800 hover:text-emerald-900 hover:underline dark:text-emerald-400"
                >
                  {t.auth.registerHere}
                </button>
              </div>

              {/* Quick Evaluation Test Accounts */}
              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                    {t.auth.evalTitle}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">PremaTharu@2026</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin('admin')}
                    className="flex flex-col items-center justify-center p-2 rounded-lg border border-emerald-200 bg-emerald-50/60 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300 transition-colors"
                  >
                    <span className="text-xs font-bold">{t.auth.adminRoleBtn}</span>
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400">{t.auth.adminRoleSub}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin('manager')}
                    className="flex flex-col items-center justify-center p-2 rounded-lg border border-teal-200 bg-teal-50/60 text-teal-900 hover:bg-teal-100 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-300 transition-colors"
                  >
                    <span className="text-xs font-bold">{t.auth.managerRoleBtn}</span>
                    <span className="text-[10px] text-teal-700 dark:text-teal-400">{t.auth.managerRoleSub}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin('worker')}
                    className="flex flex-col items-center justify-center p-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 transition-colors"
                  >
                    <span className="text-xs font-bold">{t.auth.workerRoleBtn}</span>
                    <span className="text-[10px] text-slate-500">{t.auth.workerRoleSub}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* 2. REGISTRATION FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.auth.fullName} *
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Ramesh Chandra"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.auth.emailRequired}
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="user@prematharu.org"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-3 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.auth.mobileRequired}
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-3 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.auth.orgRequired}
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={regOrg}
                      onChange={(e) => setRegOrg(e.target.value)}
                      placeholder="SSSIHL"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-3 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.auth.roleClassRequired}
                  </label>
                  <select
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as Role)}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 px-3 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 transition-all"
                  >
                    <option value="admin">{t.auth.roleAdminOpt}</option>
                    <option value="manager">{t.auth.roleManagerOpt}</option>
                    <option value="worker">{t.auth.roleWorkerOpt}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.auth.passwordRequired}
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-8 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showRegPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.auth.confirmPassword} *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type={showRegConfirmPassword ? 'text' : 'password'}
                      required
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-8 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showRegConfirmPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {regPassword && regConfirmPassword && (
                <div className="text-[11px] font-medium flex items-center gap-1.5">
                  {regPassword === regConfirmPassword ? (
                    <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {t.auth.passwordMatchOk}
                    </span>
                  ) : (
                    <span className="text-rose-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {t.auth.passwordMatchErr}
                    </span>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-3 flex items-center justify-center gap-2 rounded-xl bg-emerald-800 py-3 text-xs font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60 transition-all cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>{t.auth.creatingAccount}</span>
                  </>
                ) : (
                  <>
                    <span>{t.auth.createAccountBtn}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <div className="pt-3 text-center text-xs text-slate-600 dark:text-slate-400 border-t border-slate-200/80 dark:border-slate-800">
                <span>{t.auth.alreadyAccount} </span>
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setMode('login');
                  }}
                  className="font-bold text-emerald-800 hover:text-emerald-900 hover:underline dark:text-emerald-400"
                >
                  {t.auth.returnToLogin}
                </button>
              </div>
            </form>
          )}

          {/* 3. FORGOT PASSWORD FLOW */}
          {mode === 'forgot_password' && (
            <div>
              {resetStep === 'request' ? (
                <form onSubmit={handleForgotPasswordRequest} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t.auth.registeredEmailReq}
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="admin@prematharu.org"
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 transition-all"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      {t.auth.recoveryHelp}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-800 py-3 text-xs font-bold text-white shadow-md hover:bg-emerald-700 disabled:opacity-60 transition-all cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>{t.auth.sendingCode}</span>
                      </>
                    ) : (
                      <>
                        <KeyRound className="h-4 w-4" />
                        <span>{t.auth.sendResetCode}</span>
                      </>
                    )}
                  </button>

                  <div className="pt-3 text-center text-xs text-slate-600 dark:text-slate-400 border-t border-slate-200/80 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setFeedback(null);
                        setMode('login');
                      }}
                      className="font-bold text-emerald-800 hover:text-emerald-900 hover:underline dark:text-emerald-400"
                    >
                      &larr; {t.auth.backToLogin}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  {dispatchedOtpPreview && (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                      <span className="font-bold block">{t.auth.demoRecoveryDispatch}</span>
                      {t.auth.yourOtpIs} <span className="font-mono font-extrabold text-emerald-800 dark:text-emerald-300 text-sm">{dispatchedOtpPreview}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t.auth.otpCodeReq}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value)}
                      placeholder="543210"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 px-4 text-center font-mono text-base font-extrabold tracking-widest text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t.auth.newPasswordReq}
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t.auth.confirmNewPasswordReq}
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-800 py-3 text-xs font-bold text-white shadow-md hover:bg-emerald-700 disabled:opacity-60 transition-all cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>{t.auth.updatingPassword}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{t.auth.updatePasswordBtn}</span>
                      </>
                    )}
                  </button>

                  <div className="pt-3 text-center text-xs text-slate-600 dark:text-slate-400 border-t border-slate-200/80 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setFeedback(null);
                        setResetStep('request');
                        setMode('login');
                      }}
                      className="font-bold text-emerald-800 hover:text-emerald-900 hover:underline dark:text-emerald-400"
                    >
                      &larr; {t.auth.cancelReturnLogin}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
