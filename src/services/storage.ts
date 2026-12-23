import {
  Plantation,
  Plant,
  ESP32Device,
  AlertNotification,
  Task,
  TeamMember,
  OrganizationSettings,
  User,
  Language,
  SensorHistoryPoint,
  PlantationHealthRecord,
  PlantationCareLog
} from '../types';
import {
  initialPlantations,
  initialPlants,
  initialESP32Devices,
  initialAlerts,
  initialTasks,
  initialTeamMembers,
  initialOrgSettings,
  initialUser,
  sampleFieldOfficer,
  buildInitialSensorHistory
} from '../data/initialData';
import { auth } from '../lib/firebase';
import {
  clearResolvedAlertsInCloud,
  deletePlantFromCloud,
  deleteTaskFromCloud,
  fetchCloudBootstrap,
  syncAlertToCloud,
  syncPlantToCloud,
  syncSensorReadingToCloud,
  syncSettingsToCloud,
  syncTaskToCloud,
  updateFirestoreUserProfile
} from './cloudSyncService';

const STORAGE_KEYS = {
  PLANTATIONS: 'prematharu_plantations_v2',
  PLANTS: 'prematharu_plants_v3',
  DEVICES: 'prematharu_devices_v2',
  SENSOR_HISTORY: 'prematharu_sensor_history_v1',
  ALERTS: 'prematharu_alerts_v2',
  TASKS: 'prematharu_tasks_v2',
  TEAM: 'prematharu_team_v2',
  SETTINGS: 'prematharu_settings_v2',
  CURRENT_USER: 'prematharu_user_v2',
  LANGUAGE: 'prematharu_lang_v2',
  THEME: 'prematharu_theme_v2'
};

type Listener = () => void;

const addDaysISO = (baseDateISO: string, days: number): string => {
  const d = new Date(baseDateISO || Date.now());
  d.setDate(d.getDate() + Math.max(1, days));
  return d.toISOString().split('T')[0];
};

const todayDateISO = (): string => new Date().toISOString().split('T')[0];

const getZoneKeyFromPlantation = (zoneStr: string): string => {
  const lower = (zoneStr || '').toLowerCase();
  if (lower.includes('zone a')) return 'zone-a';
  if (lower.includes('zone b')) return 'zone-b';
  if (lower.includes('zone c')) return 'zone-c';
  if (lower.includes('zone d')) return 'zone-d';
  return 'zone-a';
};

class StorageService {
  private listeners: Set<Listener> = new Set();
  private telemetryIntervalId: number | null = null;
  private tickCounter = 0;
  public isSimulationRunning: boolean = true;

  constructor() {
    this.init();
    this.startTelemetrySimulation();
  }

  private init() {
    if (localStorage.getItem('prematharu_plants_v2')) {
      localStorage.removeItem('prematharu_plants_v2');
    }
    Object.keys(localStorage).forEach(key => {
      if (
        key.startsWith('prematharu_') &&
        !key.includes('_v2') &&
        !key.includes('_v3') &&
        !key.includes('_v1')
      ) {
        localStorage.removeItem(key);
      }
    });

    if (!localStorage.getItem(STORAGE_KEYS.PLANTATIONS)) {
      localStorage.setItem(STORAGE_KEYS.PLANTATIONS, JSON.stringify(initialPlantations));
    } else {
      // Backfill new/existing fields and care schedules onto existing stored plantations
      try {
        const stored: Plantation[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.PLANTATIONS) || '[]');
        const settings = initialOrgSettings;
        const migrated = stored.map((p, idx) => ({
          ...p,
          plantationType: p.plantationType || (idx < 2 ? 'existing' : 'new'),
          wateringIntervalDays: p.wateringIntervalDays ?? settings.defaultWateringIntervalDays,
          lastWateredDate: p.lastWateredDate ?? todayDateISO(),
          nextWateringDate:
            p.nextWateringDate ??
            addDaysISO(p.lastWateredDate ?? todayDateISO(), p.wateringIntervalDays ?? settings.defaultWateringIntervalDays),
          fertilizationIntervalDays: p.fertilizationIntervalDays ?? settings.defaultFertilizationIntervalDays,
          lastFertilizedDate: p.lastFertilizedDate ?? todayDateISO(),
          nextFertilizationDate:
            p.nextFertilizationDate ??
            addDaysISO(
              p.lastFertilizedDate ?? todayDateISO(),
              p.fertilizationIntervalDays ?? settings.defaultFertilizationIntervalDays
            ),
          healthHistory: p.healthHistory || [],
          careHistory: p.careHistory || [],
          photos: p.photos && p.photos.length > 0 ? p.photos : p.photoUrl ? [p.photoUrl] : []
        }));
        localStorage.setItem(STORAGE_KEYS.PLANTATIONS, JSON.stringify(migrated));
      } catch {
        localStorage.setItem(STORAGE_KEYS.PLANTATIONS, JSON.stringify(initialPlantations));
      }
    }

    if (!localStorage.getItem(STORAGE_KEYS.PLANTS)) {
      localStorage.setItem(STORAGE_KEYS.PLANTS, JSON.stringify([]));
    } else {
      try {
        const storedPlants: Plant[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.PLANTS) || '[]');
        const settings = initialOrgSettings;
        const migratedPlants = storedPlants.map((p) => ({
          ...p,
          plantCategory: p.plantCategory || 'tree',
          plantOrigin: p.plantOrigin || (p.healthStatus === 'newly_planted' ? 'new' : 'existing'),
          wateringIntervalDays: p.wateringIntervalDays ?? settings.defaultWateringIntervalDays,
          lastWateredDate: p.lastWateredDate ?? p.plantedDate ?? todayDateISO(),
          nextWateringDate:
            p.nextWateringDate ??
            addDaysISO(p.lastWateredDate ?? p.plantedDate ?? todayDateISO(), p.wateringIntervalDays ?? settings.defaultWateringIntervalDays),
          fertilizationIntervalDays: p.fertilizationIntervalDays ?? settings.defaultFertilizationIntervalDays,
          lastFertilizedDate: p.lastFertilizedDate ?? p.plantedDate ?? todayDateISO(),
          nextFertilizationDate:
            p.nextFertilizationDate ??
            addDaysISO(
              p.lastFertilizedDate ?? p.plantedDate ?? todayDateISO(),
              p.fertilizationIntervalDays ?? settings.defaultFertilizationIntervalDays
            ),
          healthHistory: p.healthHistory || [],
          careHistory: p.careHistory || [],
          photos: p.photos && p.photos.length > 0 ? p.photos : p.photoUrl ? [p.photoUrl] : []
        }));
        localStorage.setItem(STORAGE_KEYS.PLANTS, JSON.stringify(migratedPlants));
      } catch {
        localStorage.setItem(STORAGE_KEYS.PLANTS, JSON.stringify([]));
      }
    }

    // Ensure devices have active live environmental values
    const storedDev = localStorage.getItem(STORAGE_KEYS.DEVICES);
    if (!storedDev) {
      localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(initialESP32Devices));
    } else {
      try {
        const parsed = JSON.parse(storedDev);
        if (!parsed.length || (parsed[0].currentReading.soilMoisturePct === 0 && parsed[0].currentReading.temperatureC === 0)) {
          localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(initialESP32Devices));
        }
      } catch {
        localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(initialESP32Devices));
      }
    }

    if (!localStorage.getItem(STORAGE_KEYS.SENSOR_HISTORY)) {
      localStorage.setItem(STORAGE_KEYS.SENSOR_HISTORY, JSON.stringify(buildInitialSensorHistory()));
    }

    if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(initialOrgSettings));
    } else {
      try {
        const s = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}');
        const patched: OrganizationSettings = {
          ...initialOrgSettings,
          ...s,
          soilMoistureLowThreshold: s.soilMoistureLowThreshold > 0 ? s.soilMoistureLowThreshold : 25,
          temperatureHighThreshold: s.temperatureHighThreshold > 0 ? s.temperatureHighThreshold : 35,
          waterLevelLowThreshold: s.waterLevelLowThreshold > 0 ? s.waterLevelLowThreshold : 20,
          defaultWateringIntervalDays: s.defaultWateringIntervalDays > 0 ? s.defaultWateringIntervalDays : 3,
          defaultFertilizationIntervalDays:
            s.defaultFertilizationIntervalDays > 0 ? s.defaultFertilizationIntervalDays : 30
        };
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(patched));
      } catch {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(initialOrgSettings));
      }
    }

    if (!localStorage.getItem(STORAGE_KEYS.ALERTS)) {
      localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(initialAlerts));
    } else {
      // Strip legacy plantation-only alerts so notifications apply strictly to registered plants
      try {
        const storedAlerts: AlertNotification[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.ALERTS) || '[]');
        const plantsNow: Plant[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.PLANTS) || '[]');
        const plantIds = new Set(plantsNow.map((p) => p.id));
        const filtered = storedAlerts.filter(
          (a) =>
            Boolean(a.plantId) &&
            plantIds.has(a.plantId!) &&
            !a.id.startsWith('alt-pw-') &&
            !a.id.startsWith('alt-pf-') &&
            !a.id.startsWith('alt-devw-') &&
            !a.id.startsWith('alt-water-') &&
            !a.id.startsWith('alt-fert-')
        );
        localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(filtered));
      } catch {
        localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(initialAlerts));
      }
    }

    if (!localStorage.getItem(STORAGE_KEYS.TASKS)) {
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(initialTasks));
    }
    if (!localStorage.getItem(STORAGE_KEYS.TEAM)) {
      localStorage.setItem(STORAGE_KEYS.TEAM, JSON.stringify(initialTeamMembers));
    }
    if (!localStorage.getItem(STORAGE_KEYS.CURRENT_USER)) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(initialUser));
    }
    if (!localStorage.getItem(STORAGE_KEYS.LANGUAGE)) {
      localStorage.setItem(STORAGE_KEYS.LANGUAGE, 'en');
    }

    // Run initial care schedule check for user-registered plants
    this.checkCareSchedulesAndThresholds(false);
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  // --- CURRENT USER & AUTH ---
  public getCurrentUser(): User {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    return raw ? JSON.parse(raw) : initialUser;
  }

  public setCurrentUser(user: User) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    if (auth.currentUser) {
      void updateFirestoreUserProfile(auth.currentUser.uid, {
        name: user.name,
        phone: user.phone,
        organization: user.organization,
        department: user.department
      }).catch((e) => console.warn('Firestore profile sync skipped:', e));
    }
    this.notify();
  }

  public async hydrateFromCloud(): Promise<User | null> {
    if (!auth.currentUser) return null;
    try {
      const data = await fetchCloudBootstrap();
      if (!data) return null;

      if (data.user) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(data.user));
      }

      if (Array.isArray(data.plants) && data.plants.length > 0) {
        localStorage.setItem(STORAGE_KEYS.PLANTS, JSON.stringify(data.plants));
      } else {
        const localPlants = this.getPlants();
        localPlants.forEach((p) => {
          void syncPlantToCloud(p).catch((e) => console.warn('Initial plant cloud push skipped:', e));
        });
      }

      if (Array.isArray(data.alerts) && data.alerts.length > 0) {
        localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(data.alerts));
      }

      if (Array.isArray(data.tasks) && data.tasks.length > 0) {
        localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(data.tasks));
      }

      if (data.settings) {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(data.settings));
      }

      this.checkCareSchedulesAndThresholds(false);
      this.notify();
      return data.user || null;
    } catch (err) {
      console.warn('Cloud hydration skipped:', err);
      return null;
    }
  }

  public switchDemoRole(role: 'admin' | 'user') {
    if (role === 'admin') {
      this.setCurrentUser(initialUser);
    } else {
      this.setCurrentUser(sampleFieldOfficer);
    }
  }

  // --- LANGUAGE ---
  public getLanguage(): Language {
    const raw = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
    return (raw as Language) || 'en';
  }

  public setLanguage(lang: Language) {
    localStorage.setItem(STORAGE_KEYS.LANGUAGE, lang);
    this.notify();
  }

  // --- PLANTATIONS ---
  public getPlantations(): Plantation[] {
    const raw = localStorage.getItem(STORAGE_KEYS.PLANTATIONS);
    return raw ? JSON.parse(raw) : initialPlantations;
  }

  public savePlantation(plantation: Plantation) {
    const settings = this.getSettings();
    const wInt = plantation.wateringIntervalDays ?? settings.defaultWateringIntervalDays ?? 3;
    const fInt = plantation.fertilizationIntervalDays ?? settings.defaultFertilizationIntervalDays ?? 30;
    const baseDate = plantation.lastWateredDate || plantation.plantationDate || todayDateISO();
    const baseFertDate = plantation.lastFertilizedDate || plantation.plantationDate || todayDateISO();

    const normalized: Plantation = {
      ...plantation,
      plantationType: plantation.plantationType || 'new',
      wateringIntervalDays: wInt,
      lastWateredDate: plantation.lastWateredDate || baseDate,
      nextWateringDate: plantation.nextWateringDate || addDaysISO(baseDate, wInt),
      fertilizationIntervalDays: fInt,
      lastFertilizedDate: plantation.lastFertilizedDate || baseFertDate,
      nextFertilizationDate: plantation.nextFertilizationDate || addDaysISO(baseFertDate, fInt),
      healthHistory: plantation.healthHistory || [],
      careHistory: plantation.careHistory || [],
      photos:
        plantation.photos && plantation.photos.length > 0
          ? plantation.photos
          : plantation.photoUrl
          ? [plantation.photoUrl]
          : []
    };

    const all = this.getPlantations();
    const idx = all.findIndex((p) => p.id === normalized.id);
    if (idx >= 0) {
      all[idx] = normalized;
    } else {
      all.unshift(normalized);
    }
    localStorage.setItem(STORAGE_KEYS.PLANTATIONS, JSON.stringify(all));
    this.checkCareSchedulesAndThresholds(false);
    this.notify();
  }

  public deletePlantation(id: string) {
    const all = this.getPlantations().filter((p) => p.id !== id);
    localStorage.setItem(STORAGE_KEYS.PLANTATIONS, JSON.stringify(all));
    this.notify();
  }

  // Log Health Assessment (especially for Existing Plantations or ongoing checks)
  public recordPlantationHealthAssessment(plantationId: string, record: PlantationHealthRecord) {
    const all = this.getPlantations();
    const idx = all.findIndex((p) => p.id === plantationId);
    if (idx < 0) return;

    const pl = all[idx];
    const history = [record, ...(pl.healthHistory || [])];
    const photos = [...(pl.photos || [])];
    if (record.photos && record.photos.length > 0) {
      record.photos.forEach((ph) => {
        if (ph && !photos.includes(ph)) photos.unshift(ph);
      });
    }

    const total = pl.numberOfPlants || 0;
    let healthyCount = pl.healthyCount || 0;
    let attentionCount = pl.attentionCount || 0;
    let criticalCount = pl.criticalCount || 0;

    if (total > 0) {
      if (record.healthStatus === 'healthy') {
        healthyCount = total;
        attentionCount = 0;
        criticalCount = 0;
      } else if (record.healthStatus === 'attention') {
        healthyCount = Math.floor(total * 0.65);
        attentionCount = total - healthyCount;
        criticalCount = 0;
      } else {
        healthyCount = Math.floor(total * 0.4);
        attentionCount = Math.floor(total * 0.25);
        criticalCount = Math.max(1, total - healthyCount - attentionCount);
      }
    }

    all[idx] = {
      ...pl,
      healthCondition: record.healthStatus,
      averageHeightCm: record.averageHeightCm ?? pl.averageHeightCm,
      healthyCount,
      attentionCount,
      criticalCount,
      photos,
      healthHistory: history
    };

    localStorage.setItem(STORAGE_KEYS.PLANTATIONS, JSON.stringify(all));

    const zoneId = getZoneKeyFromPlantation(pl.zone);
    if (record.healthStatus === 'critical') {
      this.addAlert({
        id: `alt-hlth-${Date.now()}`,
        timestamp: new Date().toISOString(),
        category: 'critical',
        type: 'plant_health',
        title: `Critical Condition: ${pl.name}`,
        message: `Assessment notes: ${record.leafCondition} · Pest/Disease: ${record.pestSymptoms}. Immediate intervention needed.`,
        plantationId: pl.id,
        zoneId,
        isResolved: false
      });
    } else if (record.healthStatus === 'attention') {
      this.addAlert({
        id: `alt-hlth-${Date.now()}`,
        timestamp: new Date().toISOString(),
        category: 'warning',
        type: 'plant_health',
        title: `Needs Attention: ${pl.name}`,
        message: `Leaf status: ${record.leafCondition} · Moisture: ${record.soilMoisturePct}%. Monitor closely.`,
        plantationId: pl.id,
        zoneId,
        isResolved: false
      });
    }

    if (record.waterRequirement === 'urgent' || record.waterRequirement === 'high' || record.soilMoisturePct < this.getSettings().soilMoistureLowThreshold) {
      this.addAlert({
        id: `alt-wat-assmt-${Date.now()}`,
        timestamp: new Date().toISOString(),
        category: record.waterRequirement === 'urgent' ? 'critical' : 'warning',
        type: 'irrigation',
        title: `Watering Required: ${pl.name}`,
        message: `Assessment flagged ${record.waterRequirement.toUpperCase()} water requirement (Soil moisture ${record.soilMoisturePct}%).`,
        plantationId: pl.id,
        zoneId,
        careActionType: 'watering',
        isResolved: false
      });
    }

    this.notify();
  }

  // Record Watering / Fertilization / Maintenance & Auto-update schedules + resolve alerts
  public recordPlantationCare(
    plantationId: string,
    careInput: Omit<PlantationCareLog, 'id'>
  ) {
    const all = this.getPlantations();
    const idx = all.findIndex((p) => p.id === plantationId);
    if (idx < 0) return;

    const pl = all[idx];
    const settings = this.getSettings();
    const logEntry: PlantationCareLog = {
      ...careInput,
      id: `care-${Date.now()}`
    };

    const dateOnly = (careInput.date || todayDateISO()).split('T')[0];
    const wInt = pl.wateringIntervalDays ?? settings.defaultWateringIntervalDays ?? 3;
    const fInt = pl.fertilizationIntervalDays ?? settings.defaultFertilizationIntervalDays ?? 30;

    const updatedPhotos = [...(pl.photos || [])];
    if (careInput.photoUrl && !updatedPhotos.includes(careInput.photoUrl)) {
      updatedPhotos.unshift(careInput.photoUrl);
    }

    const updatedPl: Plantation = {
      ...pl,
      careHistory: [logEntry, ...(pl.careHistory || [])],
      photos: updatedPhotos,
      ...(careInput.type === 'watering'
        ? {
            lastWateredDate: dateOnly,
            nextWateringDate: addDaysISO(dateOnly, wInt)
          }
        : {}),
      ...(careInput.type === 'fertilization'
        ? {
            lastFertilizedDate: dateOnly,
            nextFertilizationDate: addDaysISO(dateOnly, fInt)
          }
        : {})
    };

    all[idx] = updatedPl;
    localStorage.setItem(STORAGE_KEYS.PLANTATIONS, JSON.stringify(all));

    // Resolve any active alert matching this plantation & care type
    if (careInput.type === 'watering' || careInput.type === 'fertilization') {
      const alerts = this.getAlerts();
      let alertUpdated = false;
      const nowIso = new Date().toISOString();
      alerts.forEach((a) => {
        if (!a.isResolved && a.plantationId === plantationId) {
          if (
            (careInput.type === 'watering' && (a.careActionType === 'watering' || a.type === 'irrigation')) ||
            (careInput.type === 'fertilization' && (a.careActionType === 'fertilization' || a.type === 'fertilization'))
          ) {
            a.isResolved = true;
            a.resolvedAt = nowIso;
            alertUpdated = true;
          }
        }
      });
      if (alertUpdated) {
        localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(alerts));
      }
    }

    this.notify();
  }

  // --- PLANTS ---
  public getPlants(): Plant[] {
    const raw = localStorage.getItem(STORAGE_KEYS.PLANTS);
    return raw ? JSON.parse(raw) : [];
  }

  public recalculatePlantationCounts(currentPlants?: Plant[]) {
    const plants = currentPlants || this.getPlants();
    const plantations = this.getPlantations();
    let hasChanges = false;

    const updatedPlantations = plantations.map((pl) => {
      const plPlants = plants.filter((p) => p.plantationId === pl.id);
      if (plPlants.length === 0) {
        // Preserve plantation-level manually registered tree counts
        return pl;
      }

      const healthy = plPlants.filter((p) => p.healthStatus === 'healthy' || p.healthStatus === 'newly_planted').length;
      const attention = plPlants.filter((p) => p.healthStatus === 'attention').length;
      const critical = plPlants.filter((p) => p.healthStatus === 'critical').length;

      // Only override grove total if tagged specimens exceed or match registered plantation bulk count
      const total = Math.max(pl.numberOfPlants || 0, plPlants.length);

      if (pl.numberOfPlants <= plPlants.length) {
        if (
          pl.numberOfPlants !== total ||
          pl.healthyCount !== healthy ||
          pl.attentionCount !== attention ||
          pl.criticalCount !== critical
        ) {
          hasChanges = true;
          return {
            ...pl,
            numberOfPlants: total,
            healthyCount: healthy,
            attentionCount: attention,
            criticalCount: critical
          };
        }
      } else {
        // Preserve bulk plantation count while reflecting tagged specimen alerts
        const remaining = total - plPlants.length;
        const baseHealthy =
          pl.healthCondition === 'critical'
            ? Math.floor(remaining * 0.4)
            : pl.healthCondition === 'attention'
            ? Math.floor(remaining * 0.65)
            : remaining;
        const baseAttention =
          pl.healthCondition === 'attention' ? remaining - baseHealthy : pl.healthCondition === 'critical' ? Math.floor(remaining * 0.25) : 0;
        const baseCritical = pl.healthCondition === 'critical' ? remaining - baseHealthy - baseAttention : 0;

        const nextH = healthy + baseHealthy;
        const nextA = attention + baseAttention;
        const nextC = critical + baseCritical;
        if (pl.healthyCount !== nextH || pl.attentionCount !== nextA || pl.criticalCount !== nextC) {
          hasChanges = true;
          return {
            ...pl,
            healthyCount: nextH,
            attentionCount: nextA,
            criticalCount: nextC
          };
        }
      }
      return pl;
    });

    if (hasChanges) {
      localStorage.setItem(STORAGE_KEYS.PLANTATIONS, JSON.stringify(updatedPlantations));
    }
  }

  public savePlant(plant: Plant) {
    const settings = this.getSettings();
    const wInt = plant.wateringIntervalDays ?? settings.defaultWateringIntervalDays ?? 3;
    const fInt = plant.fertilizationIntervalDays ?? settings.defaultFertilizationIntervalDays ?? 30;
    const baseW = plant.lastWateredDate || plant.plantedDate || todayDateISO();
    const baseF = plant.lastFertilizedDate || plant.plantedDate || todayDateISO();

    const normalizedPlant: Plant = {
      ...plant,
      plantCategory: plant.plantCategory || 'tree',
      plantOrigin: plant.plantOrigin || (plant.healthStatus === 'newly_planted' ? 'new' : 'existing'),
      wateringIntervalDays: wInt,
      lastWateredDate: baseW,
      nextWateringDate: plant.nextWateringDate || addDaysISO(baseW, wInt),
      fertilizationIntervalDays: fInt,
      lastFertilizedDate: baseF,
      nextFertilizationDate: plant.nextFertilizationDate || addDaysISO(baseF, fInt),
      healthHistory: plant.healthHistory || [],
      careHistory: plant.careHistory || [],
      photos:
        plant.photos && plant.photos.length > 0
          ? plant.photos
          : plant.photoUrl
          ? [plant.photoUrl]
          : []
    };

    const all = this.getPlants();
    const idx = all.findIndex((p) => p.id === normalizedPlant.id);
    if (idx >= 0) {
      all[idx] = normalizedPlant;
    } else {
      all.unshift(normalizedPlant);
    }
    localStorage.setItem(STORAGE_KEYS.PLANTS, JSON.stringify(all));
    void syncPlantToCloud(normalizedPlant).catch((e) => console.warn('Cloud plant save skipped:', e));
    this.checkCareSchedulesAndThresholds(false);
    this.notify();
  }

  public recordPlantHealthAssessment(plantId: string, record: PlantationHealthRecord) {
    const all = this.getPlants();
    const idx = all.findIndex((p) => p.id === plantId);
    if (idx < 0) return;

    const plant = all[idx];
    const history = [record, ...(plant.healthHistory || [])];
    const photos = [...(plant.photos || (plant.photoUrl ? [plant.photoUrl] : []))];
    if (record.photos && record.photos.length > 0) {
      record.photos.forEach((ph) => {
        if (ph && !photos.includes(ph)) photos.unshift(ph);
      });
    }

    const updatedHeight = record.averageHeightCm ?? plant.heightCm;
    const heightDiff = updatedHeight - plant.heightCm;
    const growthRate = heightDiff > 0 ? parseFloat(heightDiff.toFixed(1)) : plant.growthRateCmMonth;

    all[idx] = {
      ...plant,
      healthStatus: record.healthStatus,
      heightCm: updatedHeight,
      growthRateCmMonth: growthRate,
      soilMoisturePct: record.soilMoisturePct,
      temperatureC: record.temperatureC,
      lastInspectionDate: record.date.split('T')[0],
      inspectorNotes: record.notes || `${record.leafCondition} · ${record.treeGrowth}`,
      photos,
      healthHistory: history
    };

    localStorage.setItem(STORAGE_KEYS.PLANTS, JSON.stringify(all));
    void syncPlantToCloud(all[idx]).catch((e) => console.warn('Cloud assessment sync skipped:', e));

    if (record.healthStatus === 'critical') {
      this.addAlert({
        id: `alt-hlth-${Date.now()}`,
        timestamp: new Date().toISOString(),
        category: 'critical',
        type: 'plant_health',
        title: `Needs Urgent Help: ${plant.species} (${plant.id})`,
        message: `Leaves: ${record.leafCondition} · Bugs/Spots: ${record.pestSymptoms}. Please check this plant soon.`,
        plantId: plant.id,
        zoneId: plant.zoneId,
        isResolved: false
      });
    } else if (record.healthStatus === 'attention') {
      this.addAlert({
        id: `alt-hlth-${Date.now()}`,
        timestamp: new Date().toISOString(),
        category: 'warning',
        type: 'plant_health',
        title: `Needs Care: ${plant.species} (${plant.id})`,
        message: `Leaves: ${record.leafCondition} · Soil water: ${record.soilMoisturePct}%.`,
        plantId: plant.id,
        zoneId: plant.zoneId,
        isResolved: false
      });
    }

    if (
      record.waterRequirement === 'urgent' ||
      record.waterRequirement === 'high' ||
      record.soilMoisturePct < this.getSettings().soilMoistureLowThreshold
    ) {
      this.addAlert({
        id: `alt-plw-assmt-${plant.id}-${Date.now()}`,
        timestamp: new Date().toISOString(),
        category: record.waterRequirement === 'urgent' ? 'critical' : 'warning',
        type: 'irrigation',
        title: `Needs Water: ${plant.species} (${plant.id})`,
        message: `Health check marked ${record.waterRequirement} water needed (Soil water ${record.soilMoisturePct}%).`,
        plantId: plant.id,
        zoneId: plant.zoneId,
        careActionType: 'watering',
        isResolved: false
      });
    }

    this.notify();
  }

  public recordPlantCare(
    plantId: string,
    careType: 'watering' | 'fertilization' | 'maintenance',
    customDetails?: string,
    customNotes?: string,
    photoUrl?: string
  ) {
    const all = this.getPlants();
    const idx = all.findIndex((p) => p.id === plantId);
    if (idx < 0) return;

    const plant = all[idx];
    const settings = this.getSettings();
    const today = todayDateISO();
    const wInt = plant.wateringIntervalDays ?? settings.defaultWateringIntervalDays ?? 3;
    const fInt = plant.fertilizationIntervalDays ?? settings.defaultFertilizationIntervalDays ?? 30;

    const logEntry: PlantationCareLog = {
      id: `care-${Date.now()}`,
      date: new Date().toISOString(),
      type: careType,
      performedBy: this.getCurrentUser().name,
      details:
        customDetails ||
        (careType === 'watering'
          ? `Watered ${plant.species} (${plant.id})`
          : careType === 'fertilization'
          ? `Added fertilizer to ${plant.species} (${plant.id})`
          : `Checked care for ${plant.species} (${plant.id})`),
      notes: customNotes,
      photoUrl
    };

    const updatedPhotos = [...(plant.photos || (plant.photoUrl ? [plant.photoUrl] : []))];
    if (photoUrl && !updatedPhotos.includes(photoUrl)) {
      updatedPhotos.unshift(photoUrl);
    }

    all[idx] = {
      ...plant,
      careHistory: [logEntry, ...(plant.careHistory || [])],
      photos: updatedPhotos,
      ...(careType === 'watering'
        ? {
            lastWateredDate: today,
            nextWateringDate: addDaysISO(today, wInt),
            soilMoisturePct: Math.max(plant.soilMoisturePct, 48.0)
          }
        : careType === 'fertilization'
        ? {
            lastFertilizedDate: today,
            nextFertilizationDate: addDaysISO(today, fInt)
          }
        : {})
    };

    localStorage.setItem(STORAGE_KEYS.PLANTS, JSON.stringify(all));
    void syncPlantToCloud(all[idx]).catch((e) => console.warn('Cloud care sync skipped:', e));

    // Resolve matching plant care alerts
    if (careType === 'watering' || careType === 'fertilization') {
      const alerts = this.getAlerts();
      const nowIso = new Date().toISOString();
      let changed = false;
      alerts.forEach((a) => {
        if (!a.isResolved && a.plantId === plantId) {
          if (
            (careType === 'watering' && (a.careActionType === 'watering' || a.type === 'irrigation' || a.type === 'soil_moisture')) ||
            (careType === 'fertilization' && (a.careActionType === 'fertilization' || a.type === 'fertilization'))
          ) {
            a.isResolved = true;
            a.resolvedAt = nowIso;
            changed = true;
            void syncAlertToCloud(a).catch((e) => console.warn('Cloud alert resolve skipped:', e));
          }
        }
      });
      if (changed) {
        localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(alerts));
      }
    }

    this.notify();
  }

  public deletePlant(id: string) {
    const all = this.getPlants().filter((p) => p.id !== id);
    localStorage.setItem(STORAGE_KEYS.PLANTS, JSON.stringify(all));
    // Remove alerts tied to the deleted plant
    const remainingAlerts = this.getAlerts().filter((a) => a.plantId !== id);
    localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(remainingAlerts));
    // Remove tasks tied specifically to the deleted plant
    const remainingTasks = this.getTasks().filter((t) => t.plantId !== id);
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(remainingTasks));
    void deletePlantFromCloud(id).catch((e) => console.warn('Cloud plant delete skipped:', e));
    this.notify();
  }

  // --- SENSOR DEVICES & HISTORY (ESP32) ---
  public getDevices(): ESP32Device[] {
    const raw = localStorage.getItem(STORAGE_KEYS.DEVICES);
    return raw ? JSON.parse(raw) : initialESP32Devices;
  }

  public saveDevice(device: ESP32Device) {
    const all = this.getDevices();
    const idx = all.findIndex((d) => d.id === device.id);
    if (idx >= 0) {
      all[idx] = device;
    } else {
      all.push(device);
    }
    localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(all));
    this.notify();
  }

  public getSensorHistory(deviceId?: string): SensorHistoryPoint[] {
    const raw = localStorage.getItem(STORAGE_KEYS.SENSOR_HISTORY);
    const list: SensorHistoryPoint[] = raw ? JSON.parse(raw) : [];
    if (deviceId) {
      return list.filter((pt) => pt.deviceId === deviceId);
    }
    return list;
  }

  public appendSensorHistoryPoint(point: SensorHistoryPoint) {
    const history = this.getSensorHistory();
    history.push(point);
    const trimmed = history.slice(-180); // Keep last 180 timestamped records across nodes
    localStorage.setItem(STORAGE_KEYS.SENSOR_HISTORY, JSON.stringify(trimmed));
  }

  public recordSensorSnapshot(device?: ESP32Device) {
    const targets = device ? [device] : this.getDevices();
    const now = new Date().toISOString();
    targets.forEach((dev) => {
      const pt: SensorHistoryPoint = {
        id: `sh-${dev.deviceId}-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        timestamp: now,
        deviceId: dev.deviceId,
        zoneId: dev.zoneId,
        soilMoisturePct: dev.currentReading.soilMoisturePct,
        temperatureC: dev.currentReading.temperatureC,
        humidityPct: dev.currentReading.humidityPct,
        lightIntensityLux: dev.currentReading.lightIntensityLux,
        waterLevelPct: dev.currentReading.waterLevelPct,
        rainfallMm: dev.currentReading.rainfallMm
      };
      this.appendSensorHistoryPoint(pt);
      void syncSensorReadingToCloud(pt).catch((e) => console.warn('Cloud sensor snapshot skipped:', e));
    });
    this.notify();
  }

  // Ingest incoming telemetry packet from ESP32 via HTTP REST or Web Serial
  public ingestESP32Telemetry(payload: {
    deviceId: string;
    soilMoisturePct?: number;
    temperatureC?: number;
    humidityPct?: number;
    lightIntensityLux?: number;
    waterLevelPct?: number;
    waterLevelLitres?: number;
    rainfallMm?: number;
    isRealHardware?: boolean;
  }) {
    const devices = this.getDevices();
    let device = devices.find((d) => d.deviceId === payload.deviceId || d.id === payload.deviceId);
    const nowIso = new Date().toISOString();

    if (!device) {
      device = {
        id: `esp-${payload.deviceId.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        deviceId: payload.deviceId,
        name: `ESP32 Node (${payload.deviceId})`,
        zoneId: 'zone-a',
        macAddress: '24:6F:28:' + Math.random().toString(16).substring(2, 6).toUpperCase(),
        ipAddress: '192.168.1.' + Math.floor(100 + Math.random() * 100),
        firmwareVersion: 'v2.4.2-Direct',
        batteryPct: 92,
        status: 'online',
        lastPing: 'Just now',
        isDemoData: !payload.isRealHardware,
        currentReading: {
          timestamp: nowIso,
          soilMoisturePct: payload.soilMoisturePct ?? 0,
          temperatureC: payload.temperatureC ?? 0,
          humidityPct: payload.humidityPct ?? 0,
          lightIntensityLux: payload.lightIntensityLux ?? 0,
          waterLevelPct: payload.waterLevelPct ?? 0,
          waterLevelLitres: payload.waterLevelLitres ?? 0,
          rainfallMm: payload.rainfallMm ?? 0
        }
      };
      devices.push(device);
    } else {
      device.lastPing = 'Just now';
      device.status = 'online';
      if (payload.isRealHardware !== undefined) {
        device.isDemoData = !payload.isRealHardware;
      }
      device.currentReading = {
        timestamp: nowIso,
        soilMoisturePct: payload.soilMoisturePct ?? device.currentReading.soilMoisturePct,
        temperatureC: payload.temperatureC ?? device.currentReading.temperatureC,
        humidityPct: payload.humidityPct ?? device.currentReading.humidityPct,
        lightIntensityLux: payload.lightIntensityLux ?? device.currentReading.lightIntensityLux,
        waterLevelPct: payload.waterLevelPct ?? device.currentReading.waterLevelPct,
        waterLevelLitres: payload.waterLevelLitres ?? device.currentReading.waterLevelLitres,
        rainfallMm: payload.rainfallMm ?? device.currentReading.rainfallMm
      };
    }

    localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(devices));

    // Save into timestamped historical sensor log
    const snapshotPoint: SensorHistoryPoint = {
      id: `sh-${device.deviceId}-${Date.now()}`,
      timestamp: nowIso,
      deviceId: device.deviceId,
      zoneId: device.zoneId,
      soilMoisturePct: device.currentReading.soilMoisturePct,
      temperatureC: device.currentReading.temperatureC,
      humidityPct: device.currentReading.humidityPct,
      lightIntensityLux: device.currentReading.lightIntensityLux,
      waterLevelPct: device.currentReading.waterLevelPct,
      rainfallMm: device.currentReading.rainfallMm
    };
    this.appendSensorHistoryPoint(snapshotPoint);
    void syncSensorReadingToCloud(snapshotPoint).catch((e) => console.warn('Cloud ESP32 sync skipped:', e));

    const settings = this.getSettings();
    const zonePlants = this.getPlants().filter((p) => p.zoneId === device!.zoneId);

    if (
      zonePlants.length > 0 &&
      settings.soilMoistureLowThreshold > 0 &&
      device.currentReading.soilMoisturePct < settings.soilMoistureLowThreshold
    ) {
      zonePlants.forEach((plant) => {
        this.addAlert({
          id: `alt-soil-${plant.id}-${Date.now()}`,
          timestamp: nowIso,
          category: 'critical',
          type: 'irrigation',
          title: `Water ${plant.species} (${plant.id}) — Soil Is Dry`,
          message: `Sensor ${device!.deviceId} shows ${device!.currentReading.soilMoisturePct.toFixed(1)}% soil water (below ${settings.soilMoistureLowThreshold}%). Please water this plant now.`,
          plantId: plant.id,
          zoneId: device!.zoneId,
          careActionType: 'watering',
          isResolved: false
        });
      });
    }

    if (
      zonePlants.length > 0 &&
      settings.temperatureHighThreshold > 0 &&
      device.currentReading.temperatureC > settings.temperatureHighThreshold
    ) {
      zonePlants.forEach((plant) => {
        this.addAlert({
          id: `alt-temp-${plant.id}-${Date.now()}`,
          timestamp: nowIso,
          category: 'warning',
          type: 'temperature',
          title: `Too Hot for ${plant.species} (${plant.id}): ${device!.currentReading.temperatureC.toFixed(1)}°C`,
          message: `Sensor ${device!.deviceId} went above ${settings.temperatureHighThreshold}°C. Check if the plant needs water or shade.`,
          plantId: plant.id,
          zoneId: device!.zoneId,
          isResolved: false
        });
      });
    }

    this.notify();
  }

  // --- WATERING & FERTILIZATION NOTIFICATION ENGINE (STRICTLY REGISTERED PLANTS) ---
  public checkCareSchedulesAndThresholds(shouldNotify = true) {
    const today = todayDateISO();
    const plants = this.getPlants();
    const devices = this.getDevices();
    const settings = this.getSettings();
    const existingAlerts = this.getAlerts();

    const hasActiveCareAlert = (plantId: string, careType: 'watering' | 'fertilization') => {
      return existingAlerts.some(
        (a) => !a.isResolved && a.careActionType === careType && a.plantId === plantId
      );
    };

    const newAlerts: AlertNotification[] = [];

    plants.forEach((plant) => {
      const zoneDevice = devices.find((d) => d.zoneId === plant.zoneId && d.status === 'online');
      const effectiveMoisture = zoneDevice
        ? Math.min(plant.soilMoisturePct, zoneDevice.currentReading.soilMoisturePct)
        : plant.soilMoisturePct;

      const isDry = settings.soilMoistureLowThreshold > 0 && effectiveMoisture < settings.soilMoistureLowThreshold;
      const isWaterDue = Boolean(plant.nextWateringDate && plant.nextWateringDate <= today);
      const isWaterOverdue = Boolean(plant.nextWateringDate && plant.nextWateringDate < today);

      if ((isWaterDue || isDry) && !hasActiveCareAlert(plant.id, 'watering')) {
        newAlerts.push({
          id: `alt-plw-${plant.id}-${Date.now()}`,
          timestamp: new Date().toISOString(),
          category: isDry || isWaterOverdue ? 'critical' : 'warning',
          type: 'irrigation',
          title: isDry
            ? `Water Now: ${plant.species} (${plant.id}) — Soil Dry (${effectiveMoisture.toFixed(1)}%)`
            : isWaterOverdue
            ? `Watering Late: ${plant.species} (${plant.id})`
            : `Water Today: ${plant.species} (${plant.id})`,
          message: isDry
            ? `Soil water fell to ${effectiveMoisture.toFixed(1)}% (below ${settings.soilMoistureLowThreshold}%). Please water this plant now.`
            : `Water every ${plant.wateringIntervalDays || settings.defaultWateringIntervalDays} days (${isWaterOverdue ? 'was due on ' + plant.nextWateringDate : 'due today'}).`,
          plantId: plant.id,
          zoneId: plant.zoneId,
          careActionType: 'watering',
          isResolved: false
        });
      }

      const isFertDue = Boolean(plant.nextFertilizationDate && plant.nextFertilizationDate <= today);
      const isFertOverdue = Boolean(plant.nextFertilizationDate && plant.nextFertilizationDate < today);

      if (isFertDue && !hasActiveCareAlert(plant.id, 'fertilization')) {
        newAlerts.push({
          id: `alt-plf-${plant.id}-${Date.now()}`,
          timestamp: new Date().toISOString(),
          category: 'warning',
          type: 'fertilization',
          title: `${isFertOverdue ? 'Fertilizer Late' : 'Add Fertilizer Today'}: ${plant.species} (${plant.id})`,
          message: `Add fertilizer every ${plant.fertilizationIntervalDays || settings.defaultFertilizationIntervalDays} days (${isFertOverdue ? 'was due on ' + plant.nextFertilizationDate : 'due today'}).`,
          plantId: plant.id,
          zoneId: plant.zoneId,
          careActionType: 'fertilization',
          isResolved: false
        });
      }
    });

    if (newAlerts.length > 0) {
      const merged = [...newAlerts, ...existingAlerts].slice(0, 60);
      localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(merged));
      newAlerts.forEach((a) => {
        void syncAlertToCloud(a).catch((e) => console.warn('Cloud alert sync skipped:', e));
      });
      if (shouldNotify) this.notify();
    }
  }

  // --- ALERTS ---
  public getAlerts(): AlertNotification[] {
    const raw = localStorage.getItem(STORAGE_KEYS.ALERTS);
    return raw ? JSON.parse(raw) : initialAlerts;
  }

  public addAlert(alert: AlertNotification) {
    const all = this.getAlerts();
    const exists = all.slice(0, 8).some((a) => a.title === alert.title && !a.isResolved);
    if (!exists) {
      all.unshift(alert);
      localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(all.slice(0, 60)));
      void syncAlertToCloud(alert).catch((e) => console.warn('Cloud alert sync skipped:', e));
      this.notify();
    }
  }

  public resolveAlert(id: string) {
    const all = this.getAlerts();
    const target = all.find((a) => a.id === id);
    if (target) {
      target.isResolved = true;
      target.resolvedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(all));
      void syncAlertToCloud(target).catch((e) => console.warn('Cloud alert resolve skipped:', e));
      this.notify();
    }
  }

  public clearResolvedAlerts() {
    const activeOnly = this.getAlerts().filter((a) => !a.isResolved);
    localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(activeOnly));
    void clearResolvedAlertsInCloud().catch((e) => console.warn('Cloud clear resolved skipped:', e));
    this.notify();
  }

  // --- TASKS ---
  public getTasks(): Task[] {
    const raw = localStorage.getItem(STORAGE_KEYS.TASKS);
    return raw ? JSON.parse(raw) : initialTasks;
  }

  public saveTask(task: Task) {
    const all = this.getTasks();
    const idx = all.findIndex((t) => t.id === task.id);
    if (idx >= 0) {
      all[idx] = task;
    } else {
      all.unshift(task);
    }
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(all));
    void syncTaskToCloud(task).catch((e) => console.warn('Cloud task sync skipped:', e));

    // If a watering or fertilization task linked to a registered plant is marked completed, record care log on that plant
    if (task.status === 'completed' && (task.activityType === 'watering' || task.activityType === 'fertilization') && task.plantId) {
      this.recordPlantCare(task.plantId, task.activityType, task.title, task.notes);
    } else {
      this.notify();
    }
  }

  public deleteTask(id: string) {
    const all = this.getTasks().filter((t) => t.id !== id);
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(all));
    void deleteTaskFromCloud(id).catch((e) => console.warn('Cloud task delete skipped:', e));
    this.notify();
  }

  // --- TEAM MEMBERS ---
  public getTeamMembers(): TeamMember[] {
    const raw = localStorage.getItem(STORAGE_KEYS.TEAM);
    return raw ? JSON.parse(raw) : initialTeamMembers;
  }

  public saveTeamMember(member: TeamMember) {
    const all = this.getTeamMembers();
    const idx = all.findIndex((m) => m.id === member.id);
    if (idx >= 0) {
      all[idx] = member;
    } else {
      all.push(member);
    }
    localStorage.setItem(STORAGE_KEYS.TEAM, JSON.stringify(all));
    this.notify();
  }

  // --- SETTINGS ---
  public getSettings(): OrganizationSettings {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return raw ? JSON.parse(raw) : initialOrgSettings;
  }

  public saveSettings(settings: OrganizationSettings) {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    void syncSettingsToCloud(settings).catch((e) => console.warn('Cloud settings sync skipped:', e));
    this.checkCareSchedulesAndThresholds(false);
    this.notify();
  }

  // Reset database cleanly (only user-registered plants)
  public resetToSampleData() {
    localStorage.setItem(STORAGE_KEYS.PLANTATIONS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.PLANTS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(initialESP32Devices));
    localStorage.setItem(STORAGE_KEYS.SENSOR_HISTORY, JSON.stringify(buildInitialSensorHistory()));
    localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.TEAM, JSON.stringify(initialTeamMembers));
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(initialOrgSettings));
    this.notify();
  }

  // Export full JSON backup
  public exportDataJSON(): string {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        plantations: this.getPlantations(),
        plants: this.getPlants(),
        devices: this.getDevices(),
        sensorHistory: this.getSensorHistory(),
        alerts: this.getAlerts(),
        tasks: this.getTasks(),
        team: this.getTeamMembers(),
        settings: this.getSettings()
      },
      null,
      2
    );
  }

  // Live Telemetry Simulation with 3-second live streaming cadence
  public startTelemetrySimulation() {
    if (this.telemetryIntervalId) return;

    this.telemetryIntervalId = window.setInterval(() => {
      if (!this.isSimulationRunning) return;
      const devices = this.getDevices();
      let changed = false;
      this.tickCounter += 1;

      devices.forEach((dev, idx) => {
        if (dev.status === 'online') {
          if (dev.currentReading.soilMoisturePct === 0) {
            dev.currentReading.soilMoisturePct = idx === 0 ? 42.8 : idx === 1 ? 36.5 : 24.2;
            dev.currentReading.temperatureC = idx === 0 ? 28.4 : idx === 1 ? 30.2 : 33.6;
            dev.currentReading.humidityPct = idx === 0 ? 64.2 : idx === 1 ? 58.4 : 42.0;
            dev.currentReading.lightIntensityLux = idx === 0 ? 48500 : idx === 1 ? 52100 : 67800;
            dev.currentReading.waterLevelPct = idx === 0 ? 82.0 : idx === 1 ? 76.5 : 55.0;
            dev.currentReading.waterLevelLitres = idx === 0 ? 16400 : idx === 1 ? 15300 : 11000;
            dev.batteryPct = idx === 0 ? 94 : idx === 1 ? 88 : 79;
          }

          const dMoist = (Math.random() - 0.5) * 0.3;
          const dTemp = (Math.random() - 0.5) * 0.2;
          const dHum = (Math.random() - 0.5) * 0.4;
          const dLux = (Math.random() - 0.5) * 350;

          dev.currentReading.soilMoisturePct = Math.max(
            12,
            Math.min(85, Number((dev.currentReading.soilMoisturePct + dMoist).toFixed(1)))
          );
          dev.currentReading.temperatureC = Math.max(
            20,
            Math.min(42, Number((dev.currentReading.temperatureC + dTemp).toFixed(1)))
          );
          dev.currentReading.humidityPct = Math.max(
            25,
            Math.min(95, Number((dev.currentReading.humidityPct + dHum).toFixed(1)))
          );
          dev.currentReading.lightIntensityLux = Math.max(
            1000,
            Math.min(90000, Math.round(dev.currentReading.lightIntensityLux + dLux))
          );
          dev.currentReading.timestamp = new Date().toISOString();
          dev.lastPing = 'Just now';
          changed = true;
        }
      });

      if (changed) {
        localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(devices));

        // Append historical snapshot every 5 ticks (~15 seconds) so Sensor History updates continuously
        if (this.tickCounter % 5 === 0) {
          devices.forEach((dev) => {
            if (dev.status === 'online') {
              this.appendSensorHistoryPoint({
                id: `sh-${dev.deviceId}-${Date.now()}`,
                timestamp: dev.currentReading.timestamp,
                deviceId: dev.deviceId,
                zoneId: dev.zoneId,
                soilMoisturePct: dev.currentReading.soilMoisturePct,
                temperatureC: dev.currentReading.temperatureC,
                humidityPct: dev.currentReading.humidityPct,
                lightIntensityLux: dev.currentReading.lightIntensityLux,
                waterLevelPct: dev.currentReading.waterLevelPct,
                rainfallMm: dev.currentReading.rainfallMm
              });
            }
          });
        }

        this.notify();
      }
    }, 3000);
  }

  public toggleSimulation(enable: boolean) {
    this.isSimulationRunning = enable;
    if (enable) {
      this.startTelemetrySimulation();
    }
    this.notify();
  }
}

export const storage = new StorageService();
