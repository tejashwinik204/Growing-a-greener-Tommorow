import React from 'react';
import { 
  LayoutDashboard, 
  Trees, 
  Sprout, 
  Cpu, 
  MapPin, 
  BarChart3, 
  BellRing, 
  CheckSquare, 
  UserCircle2, 
  Settings as SettingsIcon,
  X,
  ExternalLink,
  Sparkles,
  TreePine,
  LogOut
} from 'lucide-react';
import { Language, User } from '../../types';
import { translations, formatTranslation } from '../../i18n/translations';

export type NavigationTab = 
  | 'dashboard'
  | 'plantMonitoring'
  | 'sensorMonitoring'
  | 'plantationMap'
  | 'analyticsReports'
  | 'alertsNotifications'
  | 'tasksActivities'
  | 'userProfile'
  | 'settings';

interface SidebarProps {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  language: Language;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  currentUser: User;
  alertCount: number;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  language,
  isOpenMobile,
  onCloseMobile,
  currentUser,
  alertCount,
  onLogout
}) => {
  const t = translations[language];

  const getRoleLabel = (role: User['role']) => {
    if (role === 'admin') return t.common.roleAdmin;
    if (role === 'manager') return t.common.roleManager;
    if (role === 'worker') return t.common.roleWorker;
    return t.common.roleUser;
  };

  const menuItems: { id: NavigationTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'plantMonitoring', label: t.nav.plantMonitoring, icon: <Sprout className="h-4 w-4" /> },
    { id: 'sensorMonitoring', label: t.nav.sensorMonitoring, icon: <Cpu className="h-4 w-4" /> },
    { id: 'plantationMap', label: t.nav.plantLocationsMap, icon: <MapPin className="h-4 w-4" /> },
    { id: 'analyticsReports', label: t.nav.analyticsReports, icon: <BarChart3 className="h-4 w-4" /> },
    { 
      id: 'alertsNotifications', 
      label: t.nav.alertsNotifications, 
      icon: <BellRing className="h-4 w-4" />,
      badge: alertCount > 0 ? alertCount : undefined
    },
    { id: 'tasksActivities', label: t.nav.tasksActivities, icon: <CheckSquare className="h-4 w-4" /> },
    { id: 'userProfile', label: t.nav.userProfile, icon: <UserCircle2 className="h-4 w-4" /> },
    { id: 'settings', label: t.nav.settings, icon: <SettingsIcon className="h-4 w-4" /> }
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div 
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Main Sidebar Shell */}
      <aside className={`
        fixed top-0 bottom-0 left-0 z-50 flex w-72 flex-col border-r border-emerald-950/10 bg-white transition-transform duration-200 ease-in-out dark:border-slate-800 dark:bg-slate-950 lg:static lg:translate-x-0
        ${isOpenMobile ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Brand Header */}
        <div className="flex flex-col border-b border-emerald-950/10 p-5 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-md shadow-emerald-800/20">
                <TreePine className="h-6 w-6" />
              </div>
              <div className="flex flex-col">
                <h1 className="text-sm font-extrabold tracking-tight text-emerald-950 dark:text-emerald-300 font-display leading-tight">
                  {t.appBrandLine1}
                </h1>
                <span className="text-xs font-bold tracking-wider text-emerald-700 dark:text-emerald-400">
                  {t.appBrandLine2}
                </span>
              </div>
            </div>

            <button
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden dark:hover:bg-slate-800"
              aria-label={t.common.close}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-2 text-[11px] leading-relaxed text-emerald-900/70 dark:text-slate-400 font-medium">
            {t.appSubtitle}
          </p>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {t.nav.menuHeading}
          </div>

          {menuItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-emerald-800 text-white shadow-xs font-semibold dark:bg-emerald-700'
                    : 'text-slate-700 hover:bg-emerald-50/70 hover:text-emerald-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-slate-100'
                }`}
              >
                <div className="flex items-center gap-3 truncate">
                  <span className={isActive ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </div>

                {item.badge !== undefined && (
                  <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Status / Hardware Quick Indicator */}
        <div className="border-t border-emerald-950/10 p-3.5 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300">{t.layout.esp32Nodes}</span>
            <span className="text-emerald-700 font-semibold dark:text-emerald-400">
              {formatTranslation(t.layout.onlineCount, { count: 3 })}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500">
            <span>{t.layout.telemetryMode}</span>
            <span>{t.layout.autoPing}</span>
          </div>

          <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800 text-[11px]">
            <div className="flex items-center gap-1.5 truncate">
              <div className="h-2 w-2 rounded-full bg-emerald-600 shrink-0" />
              <span className="text-slate-600 dark:text-slate-400 truncate">
                <span className="font-semibold text-slate-800 dark:text-slate-200">{currentUser.name.split(' ')[0]}</span> ({getRoleLabel(currentUser.role)})
              </span>
            </div>

            {onLogout && (
              <button
                onClick={onLogout}
                className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:underline dark:text-rose-400 shrink-0 ml-1"
                title={t.layout.logout}
              >
                <LogOut className="h-3 w-3" />
                <span>{t.layout.logout}</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
