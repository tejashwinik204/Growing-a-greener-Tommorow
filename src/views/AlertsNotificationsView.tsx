import React, { useState } from 'react';
import {
  AlertTriangle,
  AlertOctagon,
  Info,
  CheckCircle2,
  Check,
  Trash2,
  Droplets,
  Sparkles,
  RefreshCw,
  Bell,
  CalendarClock,
  Sprout,
  Mail,
  Send,
  Inbox,
  X
} from 'lucide-react';
import { AlertNotification, Plant, Language } from '../types';
import { translations } from '../i18n/translations';
import { signInWithGoogle } from '../lib/firebase';
import { storage } from '../services/storage';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import {
  type GmailSummaryItem,
  isGmailConnected,
  listGmailMessages,
  sendGmailEmail
} from '../services/gmailService';

interface AlertsNotificationsViewProps {
  alerts: AlertNotification[];
  plants: Plant[];
  language: Language;
  currentUserEmail?: string;
  onResolveAlert: (id: string) => void;
  onClearResolved: () => void;
  onMarkPlantCare: (plantId: string, type: 'watering' | 'fertilization') => void;
  onCheckSchedules?: () => void;
  onCreateTaskFromAlert?: (alert: AlertNotification) => void;
  onOpenAddPlant?: () => void;
}

const daysUntil = (targetDate?: string) => {
  if (!targetDate) return null;
  const today = new Date().toISOString().split('T')[0];
  return Math.round(
    (new Date(targetDate).getTime() - new Date(today).getTime()) / (1000 * 60 * 60 * 24)
  );
};

export const AlertsNotificationsView: React.FC<AlertsNotificationsViewProps> = ({
  alerts,
  plants,
  language,
  currentUserEmail = '',
  onResolveAlert,
  onClearResolved,
  onMarkPlantCare,
  onCheckSchedules,
  onCreateTaskFromAlert,
  onOpenAddPlant
}) => {
  const t = translations[language];

  const [filterMode, setFilterMode] = useState<'all' | 'watering' | 'fertilization' | 'critical' | 'warning'>('all');
  const [showResolved, setShowResolved] = useState<boolean>(false);
  const [browserPushState, setBrowserPushState] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // Gmail State
  const [gmailConnected, setGmailConnected] = useState<boolean>(() => isGmailConnected());
  const [gmailLoading, setGmailLoading] = useState<boolean>(false);
  const [gmailEmails, setGmailEmails] = useState<GmailSummaryItem[]>([]);
  const [gmailFeedback, setGmailFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isComposeOpen, setIsComposeOpen] = useState<boolean>(false);
  const [emailTo, setEmailTo] = useState<string>(currentUserEmail || '');
  const [emailSubject, setEmailSubject] = useState<string>('Plant Care Reminder - Prema Tharu');
  const [emailBody, setEmailBody] = useState<string>('');
  const [pendingConfirmEmail, setPendingConfirmEmail] = useState<{
    to: string;
    subject: string;
    body: string;
  } | null>(null);
  const [isSendingEmail, setIsSendingEmail] = useState<boolean>(false);

  const handleConnectGoogleForGmail = async () => {
    setGmailFeedback(null);
    setGmailLoading(true);
    try {
      const res = await signInWithGoogle();
      void storage.hydrateFromCloud();
      if (res.accessToken) {
        setGmailConnected(true);
        if (!emailTo && res.firebaseUser.email) {
          setEmailTo(res.firebaseUser.email);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setGmailFeedback({ type: 'error', text: msg });
      }
    } finally {
      setGmailLoading(false);
    }
  };

  const handleLoadGmailInbox = async () => {
    setGmailFeedback(null);
    setGmailLoading(true);
    try {
      const list = await listGmailMessages(6);
      setGmailEmails(list);
      setGmailConnected(true);
    } catch (err) {
      setGmailFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not load emails.'
      });
    } finally {
      setGmailLoading(false);
    }
  };

  const openEmailForAlert = (alert: AlertNotification) => {
    const defaultRecipient = emailTo || currentUserEmail || '';
    setEmailTo(defaultRecipient);
    setEmailSubject(`Plant Reminder: ${alert.title}`);
    setEmailBody(
      `Hello,\n\nThis is a reminder from GreenTrack:\n${alert.title}\n${alert.message}\n\nPlease water or care for your plant soon.`
    );
    setGmailFeedback(null);
    setIsComposeOpen(true);
  };

  const openBlankEmailReminder = () => {
    const dueSummary = plantAlerts
      .filter((a) => !a.isResolved)
      .slice(0, 5)
      .map((a) => `- ${a.title}: ${a.message}`)
      .join('\n');
    setEmailTo(emailTo || currentUserEmail || '');
    setEmailSubject('Plant Water & Fertilizer Reminder');
    setEmailBody(
      dueSummary
        ? `Hello,\n\nHere are the plants that need care today:\n${dueSummary}\n\nSent from GreenTrack.`
        : 'Hello,\n\nReminder to check soil water and fertilizer for your plants today.'
    );
    setGmailFeedback(null);
    setIsComposeOpen(true);
  };

  const handleConfirmAndSendEmail = async () => {
    if (!pendingConfirmEmail) return;
    setIsSendingEmail(true);
    setGmailFeedback(null);
    try {
      await sendGmailEmail(pendingConfirmEmail);
      setPendingConfirmEmail(null);
      setIsComposeOpen(false);
      setGmailFeedback({ type: 'success', text: t.gmail.sentSuccess });
    } catch (err) {
      setGmailFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to send email.'
      });
      setPendingConfirmEmail(null);
    } finally {
      setIsSendingEmail(false);
    }
  };

  const enableBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const perm = await Notification.requestPermission();
      setBrowserPushState(perm);
      if (perm === 'granted') {
        const dueCount = alerts.filter((a) => !a.isResolved).length;
        new Notification(t.appName, {
          body: dueCount > 0 ? `${dueCount} ${t.alertsView.activeSuffix}` : t.alertsView.noAlertsHealthy
        });
      }
    } catch {
      // Ignore permission rejection
    }
  };

  // Scope alerts strictly to registered plants
  const registeredIds = new Set(plants.map((p) => p.id));
  const plantAlerts = alerts.filter((a) => a.plantId && registeredIds.has(a.plantId));

  const filteredAlerts = plantAlerts.filter((a) => {
    const matchesResolved = showResolved || !a.isResolved;
    if (!matchesResolved) return false;
    if (filterMode === 'all') return true;
    if (filterMode === 'watering') return a.careActionType === 'watering' || a.type === 'irrigation' || a.type === 'soil_moisture';
    if (filterMode === 'fertilization') return a.careActionType === 'fertilization' || a.type === 'fertilization';
    return a.category === filterMode;
  });

  const unreadAlerts = plantAlerts.filter((a) => !a.isResolved);
  const wateringCount = unreadAlerts.filter((a) => a.careActionType === 'watering' || a.type === 'irrigation').length;
  const fertCount = unreadAlerts.filter((a) => a.careActionType === 'fertilization' || a.type === 'fertilization').length;
  const criticalCount = unreadAlerts.filter((a) => a.category === 'critical').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
              {t.nav.alertsNotifications}
            </h1>
            {unreadAlerts.length > 0 && (
              <span
                className={`text-xs font-bold font-mono-nums ${
                  criticalCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {unreadAlerts.length} {t.alertsView.activeSuffix}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.alertsView.subtitle} ({plants.length})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {browserPushState !== 'unsupported' && browserPushState !== 'granted' && (
            <button
              onClick={enableBrowserNotifications}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 transition-colors whitespace-nowrap"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>{t.alertsView.enableBrowser}</span>
            </button>
          )}

          {onCheckSchedules && (
            <button
              onClick={onCheckSchedules}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{t.alertsView.checkSchedules}</span>
            </button>
          )}

          <button
            onClick={onClearResolved}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 shadow-2xs transition-colors whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t.alertsView.clearResolved}</span>
          </button>
        </div>
      </div>

      {/* Registered Plants Watering & Fertilization Schedule Tracker */}
      {plants.length === 0 ? (
        <div className="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 p-8 text-center dark:border-emerald-900 dark:bg-emerald-950/20">
          <Sprout className="mx-auto h-8 w-8 text-emerald-700 dark:text-emerald-400" />
          <h2 className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
            {t.alertsView.emptyRegisterTitle}
          </h2>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            {t.alertsView.emptyRegisterDesc}
          </p>
          {onOpenAddPlant && (
            <button
              onClick={onOpenAddPlant}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              <Sprout className="h-3.5 w-3.5" />
              <span>{t.alertsView.registerFirstBtn}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <span>{t.alertsView.scheduleTitle} ({plants.length})</span>
            </h2>
            <span className="text-[11px] text-slate-500">
              {t.alertsView.scheduleHint}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {plants.map((pl) => {
              const wDiff = daysUntil(pl.nextWateringDate);
              const fDiff = daysUntil(pl.nextFertilizationDate);

              return (
                <div
                  key={pl.id}
                  className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-2.5 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 truncate">
                        {pl.species}
                      </h3>
                      <span className="font-mono text-[10px] text-slate-500">
                        {pl.id} · {pl.locationLabel || pl.zoneId.toUpperCase()}
                      </span>
                    </div>
                    <span className="text-[10px] font-medium text-slate-500 shrink-0">
                      {pl.plantOrigin === 'existing' ? t.common.existingLabel : t.common.newLabel}
                    </span>
                  </div>

                  {/* Watering Row */}
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-700/60">
                    <div>
                      <span className="flex items-center gap-1 font-semibold text-blue-800 dark:text-blue-400">
                        <Droplets className="h-3 w-3" />
                        {t.alertsView.wateringLabel} ({pl.wateringIntervalDays || 3}d)
                      </span>
                      <span
                        className={`text-[11px] font-mono-nums ${
                          wDiff !== null && wDiff < 0
                            ? 'text-rose-600 font-bold'
                            : wDiff === 0
                            ? 'text-amber-600 font-bold'
                            : 'text-slate-500'
                        }`}
                      >
                        {wDiff === null
                          ? t.alertsView.unscheduled
                          : wDiff < 0
                          ? `${t.alertsView.overdueBy} ${Math.abs(wDiff)}d`
                          : wDiff === 0
                          ? t.alertsView.dueToday
                          : `${t.alertsView.inDays} ${wDiff}d (${pl.nextWateringDate})`}
                      </span>
                    </div>
                    <button
                      onClick={() => onMarkPlantCare(pl.id, 'watering')}
                      className="rounded-md bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-600 whitespace-nowrap"
                    >
                      {t.alertsView.wateredNow}
                    </button>
                  </div>

                  {/* Fertilization Row */}
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-700/60">
                    <div>
                      <span className="flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-400">
                        <Sparkles className="h-3 w-3" />
                        {t.alertsView.fertLabel} ({pl.fertilizationIntervalDays || 30}d)
                      </span>
                      <span
                        className={`text-[11px] font-mono-nums ${
                          fDiff !== null && fDiff < 0
                            ? 'text-rose-600 font-bold'
                            : fDiff === 0
                            ? 'text-amber-600 font-bold'
                            : 'text-slate-500'
                        }`}
                      >
                        {fDiff === null
                          ? t.alertsView.unscheduled
                          : fDiff < 0
                          ? `${t.alertsView.overdueBy} ${Math.abs(fDiff)}d`
                          : fDiff === 0
                          ? t.alertsView.dueToday
                          : `${t.alertsView.inDays} ${fDiff}d (${pl.nextFertilizationDate})`}
                      </span>
                    </div>
                    <button
                      onClick={() => onMarkPlantCare(pl.id, 'fertilization')}
                      className="rounded-md bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-600 whitespace-nowrap"
                    >
                      {t.alertsView.fertilizedNow}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'all', label: `${t.alertsView.filterAll} (${unreadAlerts.length})` },
            { id: 'watering', label: `${t.alertsView.filterWatering} (${wateringCount})` },
            { id: 'fertilization', label: `${t.alertsView.filterFert} (${fertCount})` },
            { id: 'critical', label: `${t.alertsView.filterCritical} (${criticalCount})` },
            { id: 'warning', label: `${t.alertsView.filterWarnings} (${unreadAlerts.filter((a) => a.category === 'warning').length})` }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilterMode(cat.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filterMode === cat.id
                  ? 'bg-emerald-800 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showResolved}
            onChange={(e) => setShowResolved(e.target.checked)}
            className="rounded-sm accent-emerald-700"
          />
          <span>{t.alertsView.showResolved}</span>
        </label>
      </div>

      {/* Alerts Feed */}
      <div className="space-y-3">
        {filteredAlerts.map((alert) => {
          const isCritical = alert.category === 'critical';
          const isWarning = alert.category === 'warning';
          const isWater = alert.careActionType === 'watering' || alert.type === 'irrigation';
          const isFert = alert.careActionType === 'fertilization' || alert.type === 'fertilization';

          return (
            <div
              key={alert.id}
              className={`rounded-xl border p-4 transition-all ${
                alert.isResolved
                  ? 'border-slate-200 bg-slate-50/60 text-slate-500 dark:border-slate-800 dark:bg-slate-900/40'
                  : isCritical
                  ? 'border-rose-200 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/20'
                  : isWarning
                  ? 'border-amber-200 bg-amber-50/40 dark:border-amber-900/50 dark:bg-amber-950/20'
                  : 'border-blue-200 bg-blue-50/40 dark:border-blue-900/50 dark:bg-blue-950/20'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
                      alert.isResolved
                        ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        : isWater
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                        : isFert
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
                        : isCritical
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
                    }`}
                  >
                    {isWater ? (
                      <Droplets className="h-4 w-4" />
                    ) : isFert ? (
                      <Sparkles className="h-4 w-4" />
                    ) : isCritical ? (
                      <AlertOctagon className="h-4 w-4" />
                    ) : isWarning ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <Info className="h-4 w-4" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-xs font-bold ${
                          alert.isResolved ? 'line-through text-slate-500' : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {alert.title}
                      </h3>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          isCritical
                            ? 'text-rose-700 dark:text-rose-400'
                            : isWarning
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        · {isCritical ? t.alertsView.filterCritical : isWarning ? t.alertsView.filterWarnings : alert.category}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{alert.message}</p>

                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-400 font-mono-nums">
                      <span>{new Date(alert.timestamp).toLocaleString()}</span>
                      {alert.plantId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {t.alertsView.plantPrefix} {alert.plantId}
                          </span>
                        </>
                      )}
                      {alert.zoneId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{alert.zoneId.replace('-', ' ')}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end sm:self-center shrink-0">
                  {!alert.isResolved ? (
                    <>
                      {isWater && alert.plantId && (
                        <button
                          onClick={() => onMarkPlantCare(alert.plantId!, 'watering')}
                          className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-600 whitespace-nowrap"
                        >
                          {t.alertsView.markWatered}
                        </button>
                      )}
                      {isFert && alert.plantId && (
                        <button
                          onClick={() => onMarkPlantCare(alert.plantId!, 'fertilization')}
                          className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 whitespace-nowrap"
                        >
                          {t.alertsView.markFertilized}
                        </button>
                      )}
                      {onCreateTaskFromAlert && (
                        <button
                          onClick={() => onCreateTaskFromAlert(alert)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
                        >
                          {t.alertsView.createTask}
                        </button>
                      )}
                      <button
                        onClick={() => openEmailForAlert(alert)}
                        className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
                        title={t.gmail.composeBtn}
                      >
                        <Mail className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                        <span>{t.gmail.emailAlertBtn}</span>
                      </button>
                      <button
                        onClick={() => onResolveAlert(alert.id)}
                        className="flex items-center gap-1 rounded-lg bg-white border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-800 dark:text-emerald-300 shadow-2xs transition-colors whitespace-nowrap"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{t.common.resolve}</span>
                      </button>
                    </>
                  ) : (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{t.common.resolved}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredAlerts.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500 mb-2" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">{t.alertsView.noAlertsTitle}</h3>
            <p className="text-xs text-slate-500 mt-1">
              {plants.length === 0
                ? t.alertsView.noAlertsEmptyPlants
                : t.alertsView.noAlertsHealthy}
            </p>
          </div>
        )}
      </div>

      {/* Gmail Reminders & Inbox Section */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display flex items-center gap-2">
              <Mail className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <span>{t.gmail.title}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.gmail.subtitle}</p>
          </div>

          {gmailConnected && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openBlankEmailReminder}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{t.gmail.composeBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleLoadGmailInbox}
                disabled={gmailLoading}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors"
              >
                <Inbox className="h-3.5 w-3.5" />
                <span>{gmailLoading ? t.gmail.loadingInbox : t.gmail.refreshInbox}</span>
              </button>
            </div>
          )}
        </div>

        {gmailFeedback && (
          <div
            className={`rounded-lg border px-3 py-2 text-xs font-medium ${
              gmailFeedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
            }`}
          >
            {gmailFeedback.text}
          </div>
        )}

        {!gmailConnected ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 dark:border-slate-700 dark:bg-slate-800/40">
            <p className="text-xs text-slate-600 dark:text-slate-300">{t.gmail.connectPrompt}</p>
            <div className="sm:w-64 shrink-0">
              <GoogleSignInButton
                onClick={handleConnectGoogleForGmail}
                disabled={gmailLoading}
                label={t.gmail.connectBtn}
              />
            </div>
          </div>
        ) : gmailEmails.length > 0 ? (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {gmailEmails.map((msg) => (
              <div key={msg.id} className="p-3 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-slate-100">{msg.subject}</span>
                  <span className="text-[11px] text-slate-400">{msg.date}</span>
                </div>
                <div className="text-[11px] font-medium text-emerald-800 dark:text-emerald-400">
                  {msg.from}
                </div>
                <p className="text-slate-600 dark:text-slate-300 line-clamp-2">{msg.snippet}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">{t.gmail.noEmails}</p>
        )}
      </div>

      {/* Compose Reminder Email Modal */}
      {isComposeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <button
              type="button"
              onClick={() => setIsComposeOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t.common.close}
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.gmail.composeBtn}
              </h3>
            </div>

            {!gmailConnected ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">{t.gmail.connectPrompt}</p>
                <GoogleSignInButton
                  onClick={handleConnectGoogleForGmail}
                  disabled={gmailLoading}
                  label={t.gmail.connectBtn}
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.gmail.recipientLabel}
                  </label>
                  <input
                    type="email"
                    value={emailTo}
                    onChange={(e) => setEmailTo(e.target.value)}
                    placeholder="name@gmail.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.gmail.subjectLabel}
                  </label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.gmail.messageLabel}
                  </label>
                  <textarea
                    rows={5}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsComposeOpen(false)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!emailTo.trim() || !emailSubject.trim() || !emailBody.trim()) return;
                      setPendingConfirmEmail({
                        to: emailTo.trim(),
                        subject: emailSubject.trim(),
                        body: emailBody.trim()
                      });
                    }}
                    disabled={!emailTo.trim() || !emailSubject.trim() || !emailBody.trim()}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{t.gmail.previewBtn}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mandatory Explicit Confirmation Dialog Before Sending Email */}
      {pendingConfirmEmail && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-amber-300 bg-white p-6 shadow-2xl dark:border-amber-800 dark:bg-slate-900 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
              {t.gmail.confirmTitle}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">{t.gmail.confirmWarning}</p>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5 dark:border-slate-800 dark:bg-slate-800/60">
              <div>
                <span className="font-bold text-slate-700 dark:text-slate-200">{t.gmail.recipientLabel}: </span>
                <span className="text-slate-900 dark:text-slate-100">{pendingConfirmEmail.to}</span>
              </div>
              <div>
                <span className="font-bold text-slate-700 dark:text-slate-200">{t.gmail.subjectLabel}: </span>
                <span className="text-slate-900 dark:text-slate-100">{pendingConfirmEmail.subject}</span>
              </div>
              <div className="pt-1 border-t border-slate-200 dark:border-slate-700 whitespace-pre-line text-slate-700 dark:text-slate-300 max-h-36 overflow-y-auto">
                {pendingConfirmEmail.body}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingConfirmEmail(null)}
                disabled={isSendingEmail}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmAndSendEmail}
                disabled={isSendingEmail}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isSendingEmail ? t.gmail.sendingBtn : t.gmail.confirmSendBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
