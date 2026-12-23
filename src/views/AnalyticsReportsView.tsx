import React, { useState } from 'react';
import {
  Download,
  Printer,
  Calendar,
  TrendingUp,
  CheckCircle2,
  Droplets,
  Bug,
  Map,
  Wind
} from 'lucide-react';
import { Plant, ESP32Device, Language } from '../types';
import { translations } from '../i18n/translations';
import { PLANT_CATEGORIES, PLANT_CATEGORY_ORDER, getPlantCategoryMeta } from '../data/plantCategories';
import { PlantCategoryIcon } from '../components/PlantCategoryIcon';

interface AnalyticsReportsViewProps {
  plants: Plant[];
  devices: ESP32Device[];
  language: Language;
}

type ReportType =
  | 'growth'
  | 'survival'
  | 'monthly'
  | 'water'
  | 'moisture'
  | 'pest'
  | 'area_health'
  | 'environmental';

export const AnalyticsReportsView: React.FC<AnalyticsReportsViewProps> = ({
  plants,
  devices,
  language
}) => {
  const t = translations[language];

  const [activeReport, setActiveReport] = useState<ReportType>('growth');
  const [dateRange, setDateRange] = useState<string>('30d');

  // Computations strictly from user-registered plants and live ESP32 devices
  const totalTrees = plants.length;
  const healthyTrees = plants.filter((p) => p.healthStatus === 'healthy').length;
  const attentionTrees = plants.filter((p) => p.healthStatus === 'attention').length;
  const criticalTrees = plants.filter((p) => p.healthStatus === 'critical').length;
  const newlyPlantedTrees = plants.filter(
    (p) => p.plantOrigin === 'new' || p.healthStatus === 'newly_planted'
  ).length;
  const survivalRate =
    totalTrees > 0 ? (((totalTrees - criticalTrees) / totalTrees) * 100).toFixed(1) : '0.0';

  const avgGrowthRate =
    plants.length > 0
      ? (plants.reduce((s, p) => s + (p.growthRateCmMonth || 0), 0) / plants.length).toFixed(1)
      : '0.0';

  const avgHeight =
    plants.length > 0
      ? (plants.reduce((s, p) => s + (p.heightCm || 0), 0) / plants.length).toFixed(1)
      : '0.0';

  const meanTemp =
    devices.length > 0
      ? (devices.reduce((s, d) => s + d.currentReading.temperatureC, 0) / devices.length).toFixed(1)
      : '0.0';
  const meanHumidity =
    devices.length > 0
      ? (devices.reduce((s, d) => s + d.currentReading.humidityPct, 0) / devices.length).toFixed(1)
      : '0.0';
  const totalRain =
    devices.length > 0
      ? devices.reduce((s, d) => s + d.currentReading.rainfallMm, 0).toFixed(1)
      : '0.0';

  // Group registered plants by sensor zone
  const zones = ['zone-a', 'zone-b', 'zone-c'].map((zId) => {
    const zPlants = plants.filter((p) => p.zoneId === zId);
    const zHealthy = zPlants.filter((p) => p.healthStatus === 'healthy' || p.healthStatus === 'newly_planted').length;
    const zAttention = zPlants.filter((p) => p.healthStatus === 'attention').length;
    const zCritical = zPlants.filter((p) => p.healthStatus === 'critical').length;
    const dev = devices.find((d) => d.zoneId === zId);
    return {
      zoneId: zId,
      label:
        zId === 'zone-a'
          ? 'Zone A (ESP32-PREMA-Z1)'
          : zId === 'zone-b'
          ? 'Zone B (ESP32-PREMA-Z2)'
          : 'Zone C (ESP32-PREMA-Z3)',
      total: zPlants.length,
      healthy: zHealthy,
      attention: zAttention,
      critical: zCritical,
      moisture: dev?.currentReading.soilMoisturePct ?? 0
    };
  });

  // Export CSV Functionality
  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    const filename = `Prema_Tharu_${activeReport}_Report_${new Date().toISOString().split('T')[0]}.csv`;

    if (activeReport === 'growth' || activeReport === 'survival') {
      csvContent +=
        'Plant ID,Category,Stage,Plant Name,Variety/Botanical,Location,Planted Date,Age (Months),Current Height (cm),Growth Rate (cm/mo),Health Status,Next Watering,Next Fertilization\n';
      plants.forEach((p) => {
        const catLabel = getPlantCategoryMeta(p.plantCategory).label;
        csvContent += `"${p.id}","${catLabel}","${p.plantOrigin || 'new'}","${p.species}","${p.botanicalName}","${p.locationLabel || p.zoneId}","${p.plantedDate}",${p.ageMonths || 0},${p.heightCm || 0},${p.growthRateCmMonth || 0},"${p.healthStatus}","${p.nextWateringDate || ''}","${p.nextFertilizationDate || ''}"\n`;
      });
    } else {
      csvContent += 'Timestamp,Device Node,Soil Moisture (%),Ambient Temp (°C),Humidity (%),Light (Lux),Water Level (%)\n';
      devices.forEach((d) => {
        csvContent += `"${d.currentReading.timestamp}","${d.deviceId}",${d.currentReading.soilMoisturePct},${d.currentReading.temperatureC},${d.currentReading.humidityPct},${d.currentReading.lightIntensityLux},${d.currentReading.waterLevelPct}\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const reportTabs: { id: ReportType; label: string; icon: React.ReactNode }[] = [
    { id: 'growth', label: t.analytics.tabGrowth, icon: <TrendingUp className="h-4 w-4" /> },
    { id: 'survival', label: t.analytics.tabSurvival, icon: <CheckCircle2 className="h-4 w-4" /> },
    { id: 'monthly', label: t.analytics.tabMonthly, icon: <Calendar className="h-4 w-4" /> },
    { id: 'water', label: t.analytics.tabWater, icon: <Droplets className="h-4 w-4" /> },
    { id: 'moisture', label: t.analytics.tabMoisture, icon: <Droplets className="h-4 w-4" /> },
    { id: 'pest', label: t.analytics.tabPest, icon: <Bug className="h-4 w-4" /> },
    { id: 'area_health', label: t.analytics.tabAreaHealth, icon: <Map className="h-4 w-4" /> },
    { id: 'environmental', label: t.analytics.tabEnvironmental, icon: <Wind className="h-4 w-4" /> }
  ];

  const totalWateringEvents = plants.reduce(
    (sum, p) => sum + (p.careHistory || []).filter((c) => c.type === 'watering').length,
    0
  );
  const totalFertEvents = plants.reduce(
    (sum, p) => sum + (p.careHistory || []).filter((c) => c.type === 'fertilization').length,
    0
  );

  const dateRangeLabel =
    dateRange === '7d'
      ? t.analytics.last7Days
      : dateRange === '30d'
      ? t.analytics.last30Days
      : dateRange === 'quarter'
      ? t.analytics.lastQuarter
      : t.analytics.currentYear;

  const getHealthLabel = (status: Plant['healthStatus']) => {
    switch (status) {
      case 'healthy': return t.health.healthy;
      case 'attention': return t.health.attention;
      case 'critical': return t.health.critical;
      case 'newly_planted': return t.health.newlyPlanted;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Export Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
            {t.nav.analyticsReports}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.analytics.subtitle} ({totalTrees})
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="7d">{t.analytics.last7Days}</option>
            <option value="30d">{t.analytics.last30Days}</option>
            <option value="quarter">{t.analytics.lastQuarter}</option>
            <option value="year">{t.analytics.currentYear}</option>
          </select>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 shadow-2xs transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.analytics.downloadCsv}</span>
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{t.analytics.printPdf}</span>
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-print">
        {reportTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveReport(tab.id)}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
              activeReport === tab.id
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Printable Report Document Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-6">
        <div className="border-b border-slate-200 pb-5 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-400">
              {t.analytics.docEyebrow}
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display mt-0.5">
              {reportTabs.find((r) => r.id === activeReport)?.label}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t.analytics.reportingWindow} {dateRangeLabel} · {t.analytics.generated} {new Date().toLocaleDateString()}
            </p>
          </div>

          <div className="text-right">
            <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
              {t.analytics.registeredCount} {totalTrees}
            </span>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
              {t.analytics.healthRetention} {survivalRate}%
            </p>
          </div>
        </div>

        {/* 1. PLANT GROWTH REPORT */}
        {activeReport === 'growth' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-xs text-slate-400">{t.analytics.avgGrowthRate}</span>
                <p className="text-2xl font-bold font-mono-nums text-slate-800 dark:text-slate-100 mt-1">{avgGrowthRate} cm/mo</p>
                <span className="text-[11px] text-slate-500">{t.analytics.acrossPlants} ({plants.length})</span>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-xs text-slate-400">{t.analytics.meanHeight}</span>
                <p className="text-2xl font-bold font-mono-nums text-slate-800 dark:text-slate-100 mt-1">{avgHeight} cm</p>
                <span className="text-[11px] text-slate-500">{t.analytics.newAndExisting}</span>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-xs text-slate-400">{t.analytics.healthRetention.replace(':', '')}</span>
                <p className="text-2xl font-bold font-mono-nums text-emerald-700 dark:text-emerald-400 mt-1">{survivalRate}%</p>
                <span className="text-[11px] text-slate-500">{t.analytics.registeredCount} {totalTrees}</span>
              </div>
            </div>

            {plants.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                {t.analytics.noPlantsEmpty}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-y border-slate-200 dark:bg-slate-800 dark:border-slate-700">
                    <tr>
                      <th className="py-2.5 px-3">{t.analytics.colPlantId}</th>
                      <th className="py-2.5 px-3">{t.analytics.colCategory}</th>
                      <th className="py-2.5 px-3">{t.analytics.colPlantName}</th>
                      <th className="py-2.5 px-3">{t.analytics.colStage}</th>
                      <th className="py-2.5 px-3">{t.analytics.colLocation}</th>
                      <th className="py-2.5 px-3 text-right">{t.analytics.colHeight}</th>
                      <th className="py-2.5 px-3 text-right">{t.analytics.colGrowth}</th>
                      <th className="py-2.5 px-3">{t.analytics.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono-nums">
                    {plants.map((p) => {
                      const catMeta = getPlantCategoryMeta(p.plantCategory);
                      const catLoc = t.categories[catMeta.id];
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                          <td className="py-2 px-3 font-mono font-bold text-slate-800 dark:text-slate-200">{p.id}</td>
                          <td className={`py-2 px-3 font-sans font-semibold ${catMeta.textClass}`}>
                            <span className="inline-flex items-center gap-1">
                              <PlantCategoryIcon category={p.plantCategory} className="h-3.5 w-3.5" />
                              <span>{catLoc.label}</span>
                            </span>
                          </td>
                          <td className="py-2 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">{p.species}</td>
                          <td className="py-2 px-3 font-sans text-slate-500">
                            {p.plantOrigin === 'existing' ? t.common.existingLabel : t.common.newLabel}
                          </td>
                          <td className="py-2 px-3 font-sans text-slate-500">{p.locationLabel || p.zoneId}</td>
                          <td className="py-2 px-3 text-right font-bold">{p.heightCm || 0} cm</td>
                          <td className="py-2 px-3 text-right text-emerald-700 font-bold">+{p.growthRateCmMonth || 0} cm/mo</td>
                          <td className="py-2 px-3 font-sans font-semibold">{getHealthLabel(p.healthStatus)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 2. HEALTH & SURVIVAL AUDIT */}
        {activeReport === 'survival' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <span className="text-xs text-slate-500">{t.analytics.totalRegistered}</span>
              <p className="mt-1 text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100">{totalTrees}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 p-4 dark:border-emerald-900">
              <span className="text-xs text-emerald-700 dark:text-emerald-400">{t.health.healthy}</span>
              <p className="mt-1 text-2xl font-bold font-mono-nums text-emerald-900 dark:text-emerald-200">{healthyTrees}</p>
            </div>
            <div className="rounded-xl border border-amber-200 p-4 dark:border-amber-900">
              <span className="text-xs text-amber-700 dark:text-amber-400">{t.health.attention}</span>
              <p className="mt-1 text-2xl font-bold font-mono-nums text-amber-900 dark:text-amber-200">{attentionTrees}</p>
            </div>
            <div className="rounded-xl border border-rose-200 p-4 dark:border-rose-900">
              <span className="text-xs text-rose-700 dark:text-rose-400">{t.health.critical}</span>
              <p className="mt-1 text-2xl font-bold font-mono-nums text-rose-900 dark:text-rose-200">{criticalTrees}</p>
            </div>
          </div>
        )}

        {/* 3. REGISTERED PLANT LOG */}
        {activeReport === 'monthly' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-500">{t.analytics.newlyPlantedSaplings}</span>
                <p className="text-2xl font-bold font-mono-nums text-sky-700 dark:text-sky-400 mt-1">{newlyPlantedTrees}</p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-500">{t.analytics.existingEstablished}</span>
                <p className="text-2xl font-bold font-mono-nums text-emerald-700 dark:text-emerald-400 mt-1">
                  {totalTrees - newlyPlantedTrees}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {PLANT_CATEGORY_ORDER.map((cat) => {
                const meta = PLANT_CATEGORIES[cat];
                const catLoc = t.categories[cat];
                const count = plants.filter((p) => (p.plantCategory || 'tree') === cat).length;
                return (
                  <div key={cat} className={`p-4 rounded-xl border ${meta.surfaceClass}`}>
                    <span className={`flex items-center gap-1.5 text-xs font-semibold ${meta.textClass}`}>
                      <PlantCategoryIcon category={cat} className="h-3.5 w-3.5" />
                      <span>{catLoc.plural}</span>
                    </span>
                    <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100 mt-1">
                      {count}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. WATERING SUMMARY */}
        {activeReport === 'water' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900">
              <span className="text-xs text-blue-800 dark:text-blue-400">{t.analytics.wateringEvents}</span>
              <p className="text-2xl font-bold font-mono-nums text-blue-950 dark:text-blue-100 mt-1">{totalWateringEvents}</p>
              <span className="text-[11px] text-blue-700">{t.analytics.acrossPlants}</span>
            </div>
            <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900">
              <span className="text-xs text-amber-800 dark:text-amber-400">{t.analytics.fertEvents}</span>
              <p className="text-2xl font-bold font-mono-nums text-amber-950 dark:text-amber-100 mt-1">{totalFertEvents}</p>
              <span className="text-[11px] text-amber-700">{t.analytics.organicCycles}</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-400">{t.analytics.reservoirCapacity}</span>
              <p className="text-2xl font-bold font-mono-nums text-emerald-700 dark:text-emerald-400 mt-1">
                {devices.reduce((s, d) => s + d.currentReading.waterLevelLitres, 0).toLocaleString()} L
              </p>
              <span className="text-[11px] text-slate-500">{t.analytics.liveTankNodes}</span>
            </div>
          </div>
        )}

        {/* 5. SOIL MOISTURE PROFILE */}
        {activeReport === 'moisture' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {zones.map((z) => (
              <div key={z.zoneId} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">{z.label}</h4>
                <p className="text-xl font-bold font-mono-nums text-emerald-700 mt-1">{z.moisture}{t.analytics.livePct}</p>
                <span className="text-[11px] text-slate-500">{z.total} {t.analytics.plantsInZone}</span>
              </div>
            ))}
          </div>
        )}

        {/* 6. PEST & CRITICAL WATCH */}
        {activeReport === 'pest' && (
          <div className="space-y-3">
            {plants.filter((p) => p.healthStatus === 'critical' || p.healthStatus === 'attention').length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-500">{t.analytics.zeroFlagged}</p>
              </div>
            ) : (
              plants
                .filter((p) => p.healthStatus === 'critical' || p.healthStatus === 'attention')
                .map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800">
                    <div className="flex items-center justify-between font-bold">
                      <span>{p.species} ({p.id})</span>
                      <span className={p.healthStatus === 'critical' ? 'text-rose-600' : 'text-amber-600'}>
                        {getHealthLabel(p.healthStatus)}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-500">{p.inspectorNotes}</p>
                  </div>
                ))
            )}
          </div>
        )}

        {/* 7. ZONE-WISE HEALTH */}
        {activeReport === 'area_health' && (
          <div className="space-y-4">
            {zones.map((z) => {
              const healthyPct = z.total > 0 ? (z.healthy / z.total) * 100 : 0;
              return (
                <div key={z.zoneId} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">{z.label}</h4>
                    <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                      {t.analytics.registeredCount} {z.total}
                    </span>
                  </div>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="bg-emerald-600" style={{ width: `${healthyPct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="text-emerald-700 font-semibold">{t.health.healthy}: {z.healthy}</span>
                    <span className="text-amber-700 font-semibold">{t.health.attention}: {z.attention}</span>
                    <span className="text-rose-700 font-semibold">{t.health.critical}: {z.critical}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 8. ENVIRONMENTAL TELEMETRY */}
        {activeReport === 'environmental' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40">
              <span className="text-[10px] text-slate-400">{t.analytics.meanTemp}</span>
              <p className="text-lg font-bold font-mono-nums text-slate-800 dark:text-slate-100">{meanTemp}°C</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40">
              <span className="text-[10px] text-slate-400">{t.analytics.meanHumidity}</span>
              <p className="text-lg font-bold font-mono-nums text-slate-800 dark:text-slate-100">{meanHumidity}%</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40">
              <span className="text-[10px] text-slate-400">{t.analytics.cumulativeRain}</span>
              <p className="text-lg font-bold font-mono-nums text-slate-800 dark:text-slate-100">{totalRain} mm</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40">
              <span className="text-[10px] text-slate-400">{t.analytics.nodesOnline}</span>
              <p className="text-lg font-bold font-mono-nums text-emerald-700 dark:text-emerald-400">
                {devices.filter((d) => d.status === 'online').length} / {devices.length}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
