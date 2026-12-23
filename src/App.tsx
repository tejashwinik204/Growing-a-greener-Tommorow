import React, { useState, useEffect } from 'react';
import { storage } from './services/storage';
import {
  User,
  Language,
  Plant,
  ESP32Device,
  AlertNotification,
  Task,
  TeamMember,
  OrganizationSettings,
  SensorHistoryPoint
} from './types';
import { translations, formatTranslation } from './i18n/translations';
import { Sidebar, NavigationTab } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { AuthModal } from './components/auth/AuthModal';
import { authService } from './services/authService';
import { firebaseLogout, initFirebaseAuth } from './lib/firebase';

// Views
import { AuthView } from './views/AuthView';
import { DashboardView } from './views/DashboardView';
import { PlantMonitoringView } from './views/PlantMonitoringView';
import { SensorMonitoringView } from './views/SensorMonitoringView';
import { PlantationMapView } from './views/PlantationMapView';
import { AnalyticsReportsView } from './views/AnalyticsReportsView';
import { AlertsNotificationsView } from './views/AlertsNotificationsView';
import { TasksActivitiesView } from './views/TasksActivitiesView';
import { UserProfileView } from './views/UserProfileView';
import { SettingsView } from './views/SettingsView';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => authService.isAuthenticated());

  // Navigation State
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAddPlantModalOpen, setIsAddPlantModalOpen] = useState(false);
  const [selectedPlantForInspection, setSelectedPlantForInspection] = useState<Plant | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isGmpQuotaExceeded, setIsGmpQuotaExceeded] = useState(false);

  // Storage synced states
  const [currentUser, setCurrentUser] = useState<User>(() => authService.getCurrentSession() || storage.getCurrentUser());
  const [language, setLanguage] = useState<Language>(storage.getLanguage());
  const [plants, setPlants] = useState<Plant[]>(storage.getPlants());
  const [devices, setDevices] = useState<ESP32Device[]>(storage.getDevices());
  const [sensorHistory, setSensorHistory] = useState<SensorHistoryPoint[]>(storage.getSensorHistory());
  const [alerts, setAlerts] = useState<AlertNotification[]>(storage.getAlerts());
  const [tasks, setTasks] = useState<Task[]>(storage.getTasks());
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(storage.getTeamMembers());
  const [settings, setSettings] = useState<OrganizationSettings>(storage.getSettings());
  const [isSimRunning, setIsSimRunning] = useState<boolean>(storage.isSimulationRunning);

  useEffect(() => {
    const syncState = () => {
      setCurrentUser(storage.getCurrentUser());
      setLanguage(storage.getLanguage());
      setPlants(storage.getPlants());
      setDevices(storage.getDevices());
      setSensorHistory(storage.getSensorHistory());
      setAlerts(storage.getAlerts());
      setTasks(storage.getTasks());
      setTeamMembers(storage.getTeamMembers());
      setSettings(storage.getSettings());
      setIsSimRunning(storage.isSimulationRunning);
    };

    const unsubscribe = storage.subscribe(syncState);
    const unsubAuth = initFirebaseAuth((fbUser) => {
      void storage.hydrateFromCloud().then((cloudUser) => {
        if (cloudUser) {
          authService.setExternalSession(cloudUser);
          setCurrentUser(cloudUser);
        } else if (fbUser.email) {
          const fallbackUser: User = {
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email.split('@')[0],
            email: fbUser.email,
            role: 'user',
            phone: '+91 98000 00000',
            organization: 'GreenTrack',
            department: 'Plant Care',
            joinedDate: new Date().toISOString().split('T')[0]
          };
          authService.setExternalSession(fallbackUser);
          setCurrentUser(fallbackUser);
        }
      });
    });

    const handleQuotaExceeded = () => setIsGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);

    return () => {
      unsubscribe();
      unsubAuth();
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const t = translations[language];

  const getViewTitle = (): string => {
    switch (currentTab) {
      case 'dashboard':
        return t.nav.dashboard;
      case 'plantMonitoring':
        return t.nav.plantMonitoring;
      case 'sensorMonitoring':
        return t.nav.sensorMonitoring;
      case 'plantationMap':
        return t.nav.plantLocationsMap;
      case 'analyticsReports':
        return t.nav.analyticsReports;
      case 'alertsNotifications':
        return t.nav.alertsNotifications;
      case 'tasksActivities':
        return t.nav.tasksActivities;
      case 'userProfile':
        return t.nav.userProfile;
      case 'settings':
        return t.nav.settings;
      default:
        return t.appName;
    }
  };

  const handleSelectPlant = (plant: Plant) => {
    setSelectedPlantForInspection(plant);
    setCurrentTab('plantMonitoring');
  };

  const handleIngestTelemetry = (payload: any) => {
    storage.ingestESP32Telemetry(payload);
  };

  const handleMarkPlantCare = (plantId: string, type: 'watering' | 'fertilization') => {
    storage.recordPlantCare(plantId, type);
    const plant = plants.find((p) => p.id === plantId);
    const actionLabel = type === 'watering' ? t.activities.watering : t.activities.fertilization;
    showToast(
      formatTranslation(t.layout.toastCareRecorded, {
        action: plant ? `${actionLabel} (${plant.species})` : actionLabel
      })
    );
  };

  const handleCreateTaskFromAlert = (alt: AlertNotification) => {
    const isFert = alt.careActionType === 'fertilization' || alt.type === 'fertilization';
    const isWater = alt.careActionType === 'watering' || alt.type === 'irrigation' || alt.type === 'soil_moisture';
    const assignee = teamMembers[1] || teamMembers[0];

    storage.saveTask({
      id: `tsk-${Date.now()}`,
      title: alt.title,
      activityType: isFert ? 'fertilization' : isWater ? 'watering' : 'plant_inspection',
      plantationId: '',
      zoneId: alt.zoneId || 'zone-a',
      plantId: alt.plantId,
      assignedWorker: {
        name: assignee?.name || currentUser.name,
        email: assignee?.email || currentUser.email,
        role: assignee?.designation || t.common.roleWorker
      },
      dueDate: new Date().toISOString().split('T')[0],
      priority: alt.category === 'critical' ? 'urgent' : 'high',
      status: 'pending',
      notes: alt.message,
      createdAt: new Date().toISOString()
    });
    setCurrentTab('tasksActivities');
    showToast(t.layout.toastTaskCreated);
  };

  const handleLogout = () => {
    authService.logout();
    void firebaseLogout().catch(() => {});
    setIsAuthenticated(false);
  };

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    storage.setCurrentUser(user);
    setIsAuthenticated(true);
    setCurrentTab('dashboard');
  };

  if (!isAuthenticated) {
    return (
      <AuthView
        onLoginSuccess={handleLoginSuccess}
        language={language}
        onLanguageChange={(newLang) => {
          setLanguage(newLang);
          storage.setLanguage(newLang);
        }}
      />
    );
  }

  const registeredIds = new Set(plants.map((p) => p.id));
  const activePlantAlertsCount = alerts.filter(
    (a) => !a.isResolved && a.plantId && registeredIds.has(a.plantId)
  ).length;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 font-sans">
      <Sidebar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          setCurrentTab(tab);
          if (tab !== 'plantMonitoring') setSelectedPlantForInspection(null);
        }}
        language={language}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        currentUser={currentUser}
        alertCount={activePlantAlertsCount}
        onLogout={handleLogout}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        {isGmpQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}
        <Header
          currentUser={currentUser}
          onSwitchRole={(role) => storage.switchDemoRole(role)}
          language={language}
          onLanguageChange={(newLang) => storage.setLanguage(newLang)}
          alerts={alerts.filter((a) => a.plantId && registeredIds.has(a.plantId))}
          onOpenAlerts={() => setCurrentTab('alertsNotifications')}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onLogout={handleLogout}
          onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          currentViewTitle={getViewTitle()}
        />

        {toastMsg && (
          <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-300 bg-emerald-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl">
            {toastMsg}
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            {currentTab === 'dashboard' && (
              <DashboardView
                plants={plants}
                devices={devices}
                alerts={alerts}
                tasks={tasks}
                language={language}
                onNavigate={(tab) => setCurrentTab(tab)}
                onOpenAddPlant={() => {
                  setCurrentTab('plantMonitoring');
                  setIsAddPlantModalOpen(true);
                }}
                onSelectPlant={handleSelectPlant}
                onMarkPlantCare={handleMarkPlantCare}
                onResolveAlert={(id) => storage.resolveAlert(id)}
              />
            )}

            {currentTab === 'plantMonitoring' && (
              <PlantMonitoringView
                plants={plants}
                currentUserName={currentUser.name}
                language={language}
                onSavePlant={(p) => storage.savePlant(p)}
                onDeletePlant={(id) => {
                  const target = plants.find((p) => p.id === id);
                  storage.deletePlant(id);
                  if (selectedPlantForInspection?.id === id) {
                    setSelectedPlantForInspection(null);
                  }
                  showToast(
                    formatTranslation(t.layout.toastPlantDeleted, {
                      name: target?.species || id,
                      id
                    })
                  );
                }}
                onRecordPlantCare={handleMarkPlantCare}
                onRecordHealthAssessment={(plantId, rec) => {
                  storage.recordPlantHealthAssessment(plantId, rec);
                  showToast(t.layout.toastAssessmentSaved);
                }}
                selectedPlantId={selectedPlantForInspection?.id}
                onClearSelectedPlant={() => setSelectedPlantForInspection(null)}
                isAddPlantModalOpen={isAddPlantModalOpen}
                onCloseAddPlantModal={() => setIsAddPlantModalOpen(false)}
              />
            )}

            {currentTab === 'sensorMonitoring' && (
              <SensorMonitoringView
                devices={devices}
                sensorHistory={sensorHistory}
                language={language}
                onIngestTelemetry={handleIngestTelemetry}
                onRecordSnapshot={(dev) => storage.recordSensorSnapshot(dev)}
                isSimulationRunning={isSimRunning}
                onToggleSimulation={(enable) => storage.toggleSimulation(enable)}
              />
            )}

            {currentTab === 'plantationMap' && (
              <PlantationMapView
                plants={plants}
                language={language}
                onSelectPlant={handleSelectPlant}
                onOpenAddPlant={() => {
                  setCurrentTab('plantMonitoring');
                  setIsAddPlantModalOpen(true);
                }}
              />
            )}

            {currentTab === 'analyticsReports' && (
              <AnalyticsReportsView
                plants={plants}
                devices={devices}
                language={language}
              />
            )}

            {currentTab === 'alertsNotifications' && (
              <AlertsNotificationsView
                alerts={alerts}
                plants={plants}
                language={language}
                currentUserEmail={currentUser.email}
                onResolveAlert={(id) => storage.resolveAlert(id)}
                onClearResolved={() => storage.clearResolvedAlerts()}
                onMarkPlantCare={handleMarkPlantCare}
                onCheckSchedules={() => {
                  storage.checkCareSchedulesAndThresholds(true);
                  showToast(t.layout.toastSchedulesChecked);
                }}
                onCreateTaskFromAlert={handleCreateTaskFromAlert}
                onOpenAddPlant={() => {
                  setCurrentTab('plantMonitoring');
                  setIsAddPlantModalOpen(true);
                }}
              />
            )}

            {currentTab === 'tasksActivities' && (
              <TasksActivitiesView
                tasks={tasks}
                teamMembers={teamMembers}
                plants={plants}
                language={language}
                onSaveTask={(task) => storage.saveTask(task)}
                onDeleteTask={(id) => storage.deleteTask(id)}
              />
            )}

            {currentTab === 'userProfile' && (
              <UserProfileView
                currentUser={currentUser}
                language={language}
                onUpdateUser={(u) => storage.setCurrentUser(u)}
                onLogout={handleLogout}
              />
            )}

            {currentTab === 'settings' && (
              <SettingsView
                settings={settings}
                teamMembers={teamMembers}
                devices={devices}
                language={language}
                onLanguageChange={(newLang) => storage.setLanguage(newLang)}
                onSaveSettings={(s) => storage.saveSettings(s)}
                onSaveTeamMember={(m) => storage.saveTeamMember(m)}
                onSaveDevice={(d) => storage.saveDevice(d)}
                onResetData={() => storage.resetToSampleData()}
                onExportData={() => {
                  const jsonStr = storage.exportDataJSON();
                  const blob = new Blob([jsonStr], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `Prema_Tharu_Backup_${new Date().toISOString().split('T')[0]}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              />
            )}
          </div>
        </main>
      </div>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        language={language}
        onLogin={(u) => storage.setCurrentUser(u)}
        onLogout={() => {
          setIsAuthModalOpen(false);
          handleLogout();
        }}
      />
    </div>
  );
}
