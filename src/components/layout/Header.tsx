import React, { useState } from 'react';
import { 
  Bell, 
  Globe, 
  ShieldCheck, 
  User as UserIcon, 
  Menu, 
  Moon, 
  Sun, 
  CheckCircle2, 
  AlertTriangle,
  Leaf,
  LogOut
} from 'lucide-react';
import { User, Language, AlertNotification } from '../../types';
import { translations } from '../../i18n/translations';

interface HeaderProps {
  currentUser: User;
  onSwitchRole: (role: 'admin' | 'user') => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  alerts: AlertNotification[];
  onOpenAlerts: () => void;
  onOpenAuth: () => void;
  onLogout?: () => void;
  onToggleMobileMenu: () => void;
  currentViewTitle: string;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onSwitchRole,
  language,
  onLanguageChange,
  alerts,
  onOpenAlerts,
  onOpenAuth,
  onLogout,
  onToggleMobileMenu,
  currentViewTitle
}) => {
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  const t = translations[language];
  const unreadAlerts = alerts.filter(a => !a.isResolved);
  const criticalCount = unreadAlerts.filter(a => a.category === 'critical').length;

  const toggleTheme = () => {
    setIsDark(!isDark);
    if (!isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const languageLabels: Record<Language, { label: string; native: string }> = {
    en: { label: 'English', native: 'EN' },
    kn: { label: 'ಕನ್ನಡ', native: 'KN' },
    hi: { label: 'हिन्दी', native: 'HI' },
    ta: { label: 'தமிழ்', native: 'TA' },
    te: { label: 'తెలుగు', native: 'TE' }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-emerald-900/10 bg-white/95 px-4 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
      {/* Zone 1: Mobile Hamburger & Brand/Breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobileMenu}
          className="rounded-lg p-2 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
            <Leaf className="h-3.5 w-3.5" />
            {t.appBrandLine2}
          </span>
          <span aria-hidden="true">/</span>
          <span className="text-slate-800 font-semibold dark:text-slate-200">{currentViewTitle}</span>
        </div>
      </div>

      {/* Zone 2: Global Search & Language Selector */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Multilingual Selector */}
        <div className="relative">
          <button
            onClick={() => setIsLangOpen(!isLangOpen)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:bg-emerald-50/50 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            title={t.layout.selectLanguageTitle}
          >
            <Globe className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            <span className="hidden sm:inline">{languageLabels[language].label}</span>
            <span className="sm:hidden">{languageLabels[language].native}</span>
          </button>

          {isLangOpen && (
            <div className="absolute right-0 mt-2 w-40 rounded-lg border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-800 z-50">
              {(Object.keys(languageLabels) as Language[]).map((langKey) => (
                <button
                  key={langKey}
                  onClick={() => {
                    onLanguageChange(langKey);
                    setIsLangOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-3 py-2 text-xs rounded-md text-left transition-colors ${
                    language === langKey 
                      ? 'bg-emerald-50 text-emerald-800 font-semibold dark:bg-emerald-950/60 dark:text-emerald-300' 
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <span>{languageLabels[langKey].label}</span>
                  <span className="font-mono text-[10px] text-slate-400">{languageLabels[langKey].native}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          title={t.layout.toggleThemeTitle}
          aria-label={t.layout.toggleThemeTitle}
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications Bell */}
        <div className="relative">
          <button
            onClick={() => setIsAlertOpen(!isAlertOpen)}
            className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 transition-colors dark:text-slate-300 dark:hover:bg-slate-800"
            title={t.nav.alertsNotifications}
          >
            <Bell className="h-4 w-4" />
            {unreadAlerts.length > 0 && (
              <span className={`absolute top-1.5 right-1.5 flex h-2 w-2 rounded-full ${criticalCount > 0 ? 'bg-rose-500' : 'bg-amber-500'}`} />
            )}
          </button>

          {isAlertOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-800 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {t.nav.alertsNotifications} ({unreadAlerts.length})
                </span>
                <button
                  onClick={() => {
                    setIsAlertOpen(false);
                    onOpenAlerts();
                  }}
                  className="text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  {t.layout.viewAll}
                </button>
              </div>

              <div className="mt-2 max-h-64 overflow-y-auto space-y-2">
                {unreadAlerts.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500 mb-1" />
                    {t.layout.allSensorsNormal}
                  </div>
                ) : (
                  unreadAlerts.slice(0, 4).map((alt) => (
                    <div 
                      key={alt.id}
                      onClick={() => {
                        setIsAlertOpen(false);
                        onOpenAlerts();
                      }}
                      className="cursor-pointer rounded-lg p-2.5 text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/60 border border-slate-100 dark:border-slate-700/50"
                    >
                      <div className="flex items-start gap-2">
                        <AlertTriangle className={`h-4 w-4 shrink-0 mt-0.5 ${
                          alt.category === 'critical' ? 'text-rose-600' : alt.category === 'warning' ? 'text-amber-500' : 'text-blue-500'
                        }`} />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {alt.careActionType === 'watering'
                              ? `${t.alertsView.wateringLabel}: ${alt.title}`
                              : alt.careActionType === 'fertilization'
                              ? `${t.alertsView.fertLabel}: ${alt.title}`
                              : alt.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">{alt.message}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Account / Role Switcher */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
          <div className="hidden md:flex flex-col text-right">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[140px]">
              {currentUser.name}
            </span>
            <div className="flex items-center justify-end gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span className={`inline-block h-1.5 w-1.5 rounded-full ${currentUser.role === 'admin' ? 'bg-emerald-600' : 'bg-blue-600'}`} />
              <span>{currentUser.role === 'admin' ? t.common.roleAdmin : t.common.roleUser}</span>
            </div>
          </div>

          {/* Quick Role Toggle Button */}
          <button
            onClick={() => onSwitchRole(currentUser.role === 'admin' ? 'user' : 'admin')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              currentUser.role === 'admin'
                ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/80 dark:text-emerald-300'
                : 'bg-blue-50 text-blue-800 hover:bg-blue-100 dark:bg-blue-950/80 dark:text-blue-300'
            }`}
            title={t.layout.switchRoleTitle}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{currentUser.role === 'admin' ? t.layout.adminShort : t.layout.fieldShort}</span>
          </button>

          <button
            onClick={onOpenAuth}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-800 text-white font-semibold text-xs shadow-sm hover:bg-emerald-900 transition-colors"
            title={t.nav.userProfile}
          >
            <UserIcon className="h-4 w-4" />
          </button>

          {onLogout && (
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/60 transition-colors"
              title={t.layout.logout}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.layout.logout}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
