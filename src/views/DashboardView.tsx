import React from 'react';
import {
  Sprout,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Map,
  Sparkles,
  Droplets,
  Thermometer,
  Sun,
  Gauge,
  Wind,
  ArrowUpRight,
  Trees,
  Plus,
  Radio,
  CloudRain,
  BellRing,
  Check
} from 'lucide-react';
import {
  Plant,
  PlantCategory,
  ESP32Device,
  AlertNotification,
  Task,
  Language
} from '../types';
import { NavigationTab } from '../components/layout/Sidebar';
import { PLANT_CATEGORIES, PLANT_CATEGORY_ORDER } from '../data/plantCategories';
import { PlantCategoryIcon } from '../components/PlantCategoryIcon';
import { translations, formatTranslation } from '../i18n/translations';

interface DashboardViewProps {
  plants: Plant[];
  devices: ESP32Device[];
  alerts: AlertNotification[];
  tasks: Task[];
  language: Language;
  onNavigate: (tab: NavigationTab) => void;
  onOpenAddPlant: () => void;
  onSelectPlant: (plant: Plant) => void;
  onMarkPlantCare?: (plantId: string, type: 'watering' | 'fertilization') => void;
  onResolveAlert?: (alertId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  plants,
  devices,
  alerts,
  tasks,
  language,
  onNavigate,
  onOpenAddPlant,
  onSelectPlant,
  onMarkPlantCare,
  onResolveAlert
}) => {
  const t = translations[language];

  // All statistics computed strictly from user-registered plants
  const totalPlants = plants.length;
  const newlyPlantedCount = plants.filter(
    (p) => p.plantOrigin === 'new' || p.healthStatus === 'newly_planted'
  ).length;
  const existingPlantsCount = plants.filter(
    (p) => p.plantOrigin === 'existing' && p.healthStatus !== 'newly_planted'
  ).length;
  const healthyCount = plants.filter((p) => p.healthStatus === 'healthy').length;
  const attentionCount = plants.filter((p) => p.healthStatus === 'attention').length;
  const criticalCount = plants.filter((p) => p.healthStatus === 'critical').length;

  const categoryCounts: Record<PlantCategory, number> = {
    flower: plants.filter((p) => p.plantCategory === 'flower').length,
    fruit: plants.filter((p) => p.plantCategory === 'fruit').length,
    vegetable: plants.filter((p) => p.plantCategory === 'vegetable').length,
    tree: plants.filter((p) => !p.plantCategory || p.plantCategory === 'tree').length
  };

  const nonCriticalCount = totalPlants - criticalCount;
  const survivalRate =
    totalPlants > 0 ? ((nonCriticalCount / totalPlants) * 100).toFixed(1) : '0.0';
  const greenPct = totalPlants > 0 ? ((healthyCount / totalPlants) * 100).toFixed(0) : '0';

  const getHealthLabel = (status: Plant['healthStatus']) => {
    switch (status) {
      case 'healthy':
        return t.health.healthy;
      case 'attention':
        return t.health.attention;
      case 'critical':
        return t.health.critical;
      default:
        return t.health.newlyPlanted;
    }
  };

  // Environmental summary from active ESP32 nodes
  const activeDevice =
    devices[0] || {
      currentReading: {
        soilMoisturePct: 0,
        temperatureC: 0,
        humidityPct: 0,
        lightIntensityLux: 0,
        waterLevelPct: 0,
        waterLevelLitres: 0,
        rainfallMm: 0
      }
    };

  const avgMoisture =
    devices.length > 0
      ? (devices.reduce((acc, d) => acc + d.currentReading.soilMoisturePct, 0) / devices.length).toFixed(1)
      : '0.0';
  const avgTemp =
    devices.length > 0
      ? (devices.reduce((acc, d) => acc + d.currentReading.temperatureC, 0) / devices.length).toFixed(1)
      : '0.0';
  const avgHumidity =
    devices.length > 0
      ? (devices.reduce((acc, d) => acc + d.currentReading.humidityPct, 0) / devices.length).toFixed(1)
      : '0.0';
  const totalReservoirLitres = devices.reduce((acc, d) => acc + d.currentReading.waterLevelLitres, 0);

  const pendingTasks = tasks.filter((tk) => tk.status !== 'completed');

  const registeredIds = new Set(plants.map((p) => p.id));
  const activePlantAlerts = alerts.filter(
    (a) => !a.isResolved && (!a.plantId || registeredIds.has(a.plantId))
  );
  const activeCareAlerts = activePlantAlerts.filter(
    (a) =>
      Boolean(a.plantId) &&
      (a.careActionType === 'watering' ||
        a.careActionType === 'fertilization' ||
        a.type === 'irrigation' ||
        a.type === 'fertilization')
  );

  const maxHeightCm = Math.max(50, ...plants.map((p) => p.heightCm || 0));

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-900/15 bg-emerald-950 text-white shadow-sm">
        <img
          src="/src/assets/images/prema_tharu_grove_1794401245843.jpg"
          alt={t.appName}
          className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-overlay"
          referrerPolicy="no-referrer"
        />
        <div className="relative z-10 flex flex-col justify-between gap-6 p-6 md:flex-row md:items-end lg:p-8">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <span>{t.appName}</span>
              <span aria-hidden="true">·</span>
              <span>{t.dashboard.eyebrowRight}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white font-display md:text-3xl text-balance">
              {t.dashboard.bannerTitle}
            </h1>
            <p className="mt-1 text-sm text-emerald-100/90 leading-relaxed max-w-xl">
              {t.dashboard.bannerDesc}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-emerald-200">
              <span className="flex items-center gap-1.5 font-medium">
                <Radio className="h-3.5 w-3.5 text-emerald-400" />
                <span>
                  {formatTranslation(t.dashboard.esp32NodesActive, {
                    count: devices.filter((d) => d.status === 'online').length
                  })}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">
                {formatTranslation(t.dashboard.registeredPlantsCount, { count: totalPlants })}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">
                {formatTranslation(t.dashboard.healthRetention, { pct: survivalRate })}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => onNavigate('plantationMap')}
              className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs hover:bg-white/20 transition-colors whitespace-nowrap"
            >
              <Map className="h-3.5 w-3.5" />
              <span>{t.dashboard.mapBtn}</span>
            </button>
            <button
              onClick={onOpenAddPlant}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-emerald-950 shadow-md hover:bg-emerald-400 transition-colors whitespace-nowrap"
            >
              <Sprout className="h-3.5 w-3.5" />
              <span>+ {t.dashboard.registerPlantBtn}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 6 Registered Plant KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.metrics.totalPlants}</span>
            <Trees className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-display font-mono-nums dark:text-slate-100">
            {totalPlants}
          </p>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.addedByYou}</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.metrics.newlyPlanted}</span>
            <Sprout className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-display font-mono-nums dark:text-slate-100">
            {newlyPlantedCount}
          </p>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.youngSaplings}</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.metrics.existingPlants}</span>
            <Trees className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-display font-mono-nums dark:text-slate-100">
            {existingPlantsCount}
          </p>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.establishedPlants}</span>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-2xs dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300">
            <span className="text-xs font-medium">{t.metrics.healthyPlants}</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-950 font-display font-mono-nums dark:text-emerald-100">
            {healthyCount}
          </p>
          <div className="mt-1 text-[11px] text-emerald-800/80 dark:text-emerald-400">
            <span>{formatTranslation(t.dashboard.greenStatusPct, { pct: greenPct })}</span>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 shadow-2xs dark:border-amber-900/40 dark:bg-amber-950/20">
          <div className="flex items-center justify-between text-amber-800 dark:text-amber-300">
            <span className="text-xs font-medium">{t.metrics.requiresAttention}</span>
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-950 font-display font-mono-nums dark:text-amber-100">
            {attentionCount}
          </p>
          <div className="mt-1 text-[11px] text-amber-800/80 dark:text-amber-400">
            <span>{t.dashboard.moistureCare}</span>
          </div>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 shadow-2xs dark:border-rose-900/40 dark:bg-rose-950/20">
          <div className="flex items-center justify-between text-rose-800 dark:text-rose-300">
            <span className="text-xs font-medium">{t.metrics.criticalPlants}</span>
            <AlertOctagon className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-950 font-display font-mono-nums dark:text-rose-100">
            {criticalCount}
          </p>
          <div className="mt-1 text-[11px] text-rose-800/80 dark:text-rose-400">
            <span>{t.dashboard.urgentCare}</span>
          </div>
        </div>
      </div>

      {/* Category Distinction Strip: Flowers · Fruits · Vegetables · Trees */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {PLANT_CATEGORY_ORDER.map((cat) => {
          const meta = PLANT_CATEGORIES[cat];
          const catLoc = t.categories[cat];
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onNavigate('plantMonitoring')}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-2xs hover:border-emerald-500 transition-colors dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg border shrink-0 ${meta.surfaceClass} ${meta.textClass}`}>
                  <PlantCategoryIcon category={cat} className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                    {catLoc.plural}
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {catLoc.hint}
                  </span>
                </div>
              </div>
              <span className="font-mono-nums text-lg font-bold text-slate-900 dark:text-slate-100 pl-2">
                {categoryCounts[cat]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Actionable Watering & Fertilization Notifications Strip */}
      {activeCareAlerts.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-2xs dark:border-amber-900/50 dark:bg-amber-950/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-amber-200/60 dark:border-amber-900/40">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                {formatTranslation(t.dashboard.careNotifHeading, { count: activeCareAlerts.length })}
              </h2>
            </div>
            <button
              onClick={() => onNavigate('alertsNotifications')}
              className="text-xs font-semibold text-emerald-800 hover:underline dark:text-emerald-400 self-start sm:self-auto"
            >
              {t.dashboard.viewAllSchedules} &rarr;
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeCareAlerts.slice(0, 3).map((alt) => {
              const isFert = alt.careActionType === 'fertilization' || alt.type === 'fertilization';
              const plant = alt.plantId ? plants.find((p) => p.id === alt.plantId) : undefined;
              return (
                <div
                  key={alt.id}
                  className="flex flex-col justify-between gap-2.5 rounded-lg border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100">
                      {isFert ? (
                        <Sparkles className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      ) : (
                        <Droplets className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                      )}
                      <span className="truncate">
                        {plant
                          ? `${isFert ? t.alertsView.fertLabel : t.alertsView.wateringLabel}: ${plant.species}`
                          : alt.title}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                      {alt.message}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {alt.plantId && !isFert && onMarkPlantCare && (
                      <button
                        onClick={() => onMarkPlantCare(alt.plantId!, 'watering')}
                        className="rounded-md bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-600 whitespace-nowrap"
                      >
                        {t.dashboard.markWatered}
                      </button>
                    )}
                    {alt.plantId && isFert && onMarkPlantCare && (
                      <button
                        onClick={() => onMarkPlantCare(alt.plantId!, 'fertilization')}
                        className="rounded-md bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-600 whitespace-nowrap"
                      >
                        {t.dashboard.markFertilized}
                      </button>
                    )}
                    {onResolveAlert && (
                      <button
                        onClick={() => onResolveAlert(alt.id)}
                        className="flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                      >
                        <Check className="h-3 w-3" />
                        <span>{t.dashboard.dismiss}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Environmental Conditions Live Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.dashboard.liveTelemetryTitle}
              </h2>
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>{t.dashboard.liveStreaming}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.dashboard.liveTelemetrySub}
            </p>
          </div>
          <button
            onClick={() => onNavigate('sensorMonitoring')}
            className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400 self-start sm:self-auto"
          >
            <span>{t.dashboard.openSensorConsole}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.dashboard.avgSoilMoisture}</span>
              <span className="text-sm font-bold font-mono-nums text-slate-800 dark:text-slate-100">{avgMoisture}%</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
              <Thermometer className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.dashboard.ambientTemp}</span>
              <span className="text-sm font-bold font-mono-nums text-slate-800 dark:text-slate-100">{avgTemp}°C</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
              <Wind className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.dashboard.airHumidity}</span>
              <span className="text-sm font-bold font-mono-nums text-slate-800 dark:text-slate-100">{avgHumidity}%</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
              <Sun className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.dashboard.sunlightLux}</span>
              <span className="text-sm font-bold font-mono-nums text-slate-800 dark:text-slate-100">
                {activeDevice.currentReading.lightIntensityLux.toLocaleString()} lx
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.dashboard.waterReserveLabel}</span>
              <span className="text-sm font-bold font-mono-nums text-slate-800 dark:text-slate-100">
                {totalReservoirLitres.toLocaleString()} L
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400">
              <CloudRain className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.dashboard.rainfall24h}</span>
              <span className="text-sm font-bold font-mono-nums text-slate-800 dark:text-slate-100">
                {activeDevice.currentReading.rainfallMm} mm
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Registered Plants Height & Moisture Overview */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                  {t.dashboard.overviewTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatTranslation(t.dashboard.showingCount, { count: plants.length })} ({newlyPlantedCount} {t.common.newLabel} · {existingPlantsCount} {t.common.existingLabel})
                </p>
              </div>
              <button
                onClick={() => onNavigate('analyticsReports')}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                {t.dashboard.viewAnalytics}
              </button>
            </div>

            {plants.length === 0 ? (
              <div className="py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <Sprout className="h-6 w-6" />
                </div>
                <h4 className="mt-3 text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                  {t.dashboard.noPlantsTitle}
                </h4>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  {t.dashboard.noPlantsDesc}
                </p>
                <button
                  onClick={onOpenAddPlant}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t.dashboard.registerFirstBtn}</span>
                </button>
              </div>
            ) : (
              <div className="h-56 w-full pt-2">
                <div className="flex h-44 items-end justify-around gap-3 border-b border-slate-200 pb-2 dark:border-slate-800">
                  {plants.slice(0, 6).map((pl) => {
                    const hPct = Math.max(12, Math.round(((pl.heightCm || 10) / maxHeightCm) * 100));
                    const barColor =
                      pl.healthStatus === 'critical'
                        ? 'bg-rose-500 group-hover:bg-rose-400'
                        : pl.healthStatus === 'attention'
                        ? 'bg-amber-500 group-hover:bg-amber-400'
                        : pl.plantOrigin === 'new' || pl.healthStatus === 'newly_planted'
                        ? 'bg-sky-500 group-hover:bg-sky-400'
                        : 'bg-emerald-600 group-hover:bg-emerald-500';
                    return (
                      <div
                        key={pl.id}
                        onClick={() => onSelectPlant(pl)}
                        className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end cursor-pointer group"
                        title={`${pl.species} (${pl.id}): ${pl.heightCm}cm · ${pl.soilMoisturePct}%`}
                      >
                        <span className="text-[10px] font-mono-nums font-bold text-slate-600 dark:text-slate-300">
                          {pl.heightCm} cm
                        </span>
                        <div
                          className={`w-full max-w-[44px] rounded-t-md transition-all ${barColor}`}
                          style={{ height: `${hPct}%` }}
                        />
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate max-w-[85px] text-center">
                          {pl.species.split(' ')[0]}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-between pt-2 text-[11px] text-slate-500 gap-2">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                      {t.dashboard.healthyExisting}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" />
                      {t.health.newlyPlanted}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
                      {t.health.attention}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
                      {t.health.critical}
                    </span>
                  </div>
                  <span className="font-mono-nums">{t.dashboard.retentionLabel}: {survivalRate}%</span>
                </div>
              </div>
            )}
          </div>

          {/* Registered Plants List */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                  {t.dashboard.myRegisteredTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.dashboard.myRegisteredSub}
                </p>
              </div>
              <button
                onClick={() => onNavigate('plantMonitoring')}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                {t.dashboard.inspectAll} ({plants.length})
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {plants.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  {t.dashboard.noPlantsListMsg}
                </div>
              ) : (
                plants.slice(0, 4).map((plant) => {
                  const resolvedCat = plant.plantCategory || 'tree';
                  const catMeta = PLANT_CATEGORIES[resolvedCat];
                  const catLoc = t.categories[resolvedCat];
                  return (
                    <div
                      key={plant.id}
                      onClick={() => onSelectPlant(plant)}
                      className="flex items-center justify-between py-3 cursor-pointer hover:bg-slate-50/80 rounded-lg px-2 -mx-2 transition-colors dark:hover:bg-slate-800/50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={plant.photoUrl}
                          alt={plant.species}
                          className="h-10 w-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                              {plant.id}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                              {plant.species}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 ${catMeta.textClass}`}>
                              <PlantCategoryIcon category={plant.plantCategory} className="h-3 w-3" />
                              <span>{catLoc.label}</span>
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono-nums">{t.dashboard.heightLabel}: {plant.heightCm} cm</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-nums">{t.dashboard.soilLabel}: {plant.soilMoisturePct}%</span>
                            {plant.nextWateringDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-nums">{t.dashboard.waterLabel}: {plant.nextWateringDate}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[11px] font-semibold ${
                            plant.healthStatus === 'critical'
                              ? 'text-rose-600'
                              : plant.healthStatus === 'attention'
                              ? 'text-amber-600'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {getHealthLabel(plant.healthStatus)}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Recent Alerts & Pending Tasks */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.dashboard.plantAlertsTitle} ({activePlantAlerts.length})
              </h3>
              <button
                onClick={() => onNavigate('alertsNotifications')}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                {t.dashboard.allAlerts}
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {activePlantAlerts.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-500 mb-1" />
                  {t.dashboard.noActiveAlerts}
                </div>
              ) : (
                activePlantAlerts.slice(0, 4).map((alt) => (
                  <div
                    key={alt.id}
                    onClick={() => onNavigate('alertsNotifications')}
                    className="rounded-lg p-3 text-xs cursor-pointer border bg-slate-50/60 border-slate-100 hover:border-emerald-400 dark:bg-slate-800/30 dark:border-slate-800"
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`h-2 w-2 rounded-full mt-1 shrink-0 ${
                          alt.category === 'critical'
                            ? 'bg-rose-500'
                            : alt.category === 'warning'
                            ? 'bg-amber-500'
                            : 'bg-blue-500'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {alt.careActionType === 'watering'
                            ? `${t.alertsView.wateringLabel}: ${alt.title}`
                            : alt.careActionType === 'fertilization'
                            ? `${t.alertsView.fertLabel}: ${alt.title}`
                            : alt.title}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {alt.message}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.dashboard.plantTasksTitle} ({pendingTasks.length} {t.dashboard.pendingSuffix})
              </h3>
              <button
                onClick={() => onNavigate('tasksActivities')}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                {t.dashboard.taskHub}
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {pendingTasks.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  {t.dashboard.noPendingTasks}
                </div>
              ) : (
                pendingTasks.slice(0, 3).map((task) => (
                  <div
                    key={task.id}
                    onClick={() => onNavigate('tasksActivities')}
                    className="rounded-lg border border-slate-200 p-3 text-xs cursor-pointer hover:border-emerald-500 transition-colors dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {task.title}
                      </span>
                      <span className="text-[10px] font-mono-nums text-slate-500 shrink-0">
                        {task.dueDate}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
