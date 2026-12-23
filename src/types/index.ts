export type Role = 'admin' | 'manager' | 'worker' | 'user';

export type Language = 'en' | 'kn' | 'hi' | 'ta' | 'te';

export type HealthStatus = 'healthy' | 'attention' | 'critical' | 'newly_planted';

export type PlantationType = 'new' | 'existing';

export type PlantCategory = 'flower' | 'fruit' | 'vegetable' | 'tree';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone: string;
  organization?: string;
  avatarUrl?: string;
  department: string;
  joinedDate: string;
  passwordHash?: string;
}

export interface PlantationHealthRecord {
  id: string;
  date: string;
  recordedBy: string;
  leafCondition: string;
  treeGrowth: string;
  averageHeightCm?: number;
  soilMoisturePct: number;
  temperatureC: number;
  humidityPct: number;
  pestSymptoms: string;
  waterRequirement: 'low' | 'moderate' | 'high' | 'urgent';
  healthStatus: 'healthy' | 'attention' | 'critical';
  notes: string;
  photos?: string[];
}

export interface PlantationCareLog {
  id: string;
  date: string;
  type: 'watering' | 'fertilization' | 'maintenance';
  performedBy: string;
  details: string;
  notes?: string;
  photoUrl?: string;
}

export interface Plantation {
  id: string;
  name: string;
  plantationType?: PlantationType;
  location: string;
  areaSizeAcres: number;
  plantationDate: string;
  originalPlantingDate?: string;
  estimatedAge?: string;
  averageHeightCm?: number;
  healthCondition?: HealthStatus;
  soilCondition?: string;
  previousMaintenance?: string;
  treeSpecies: string[];
  numberOfPlants: number;
  gpsCoordinates: {
    latitude: number;
    longitude: number;
  };
  photoUrl: string;
  photos?: string[];
  description: string;
  zone: string;
  healthyCount: number;
  attentionCount: number;
  criticalCount: number;
  // Care & Irrigation Notification Schedules
  wateringIntervalDays?: number;
  lastWateredDate?: string;
  nextWateringDate?: string;
  fertilizationIntervalDays?: number;
  lastFertilizedDate?: string;
  nextFertilizationDate?: string;
  // Longitudinal Monitoring History
  healthHistory?: PlantationHealthRecord[];
  careHistory?: PlantationCareLog[];
}

export interface Plant {
  id: string; // e.g. PT-FLW-047
  plantationId: string;
  plantCategory?: PlantCategory; // 'flower' | 'fruit' | 'vegetable' | 'tree'
  plantOrigin?: PlantationType; // 'new' | 'existing'
  locationLabel?: string;
  soilCondition?: string;
  previousMaintenance?: string;
  zoneId: string;
  species: string;
  botanicalName: string;
  plantedDate: string;
  ageMonths: number;
  heightCm: number;
  growthRateCmMonth: number;
  healthStatus: HealthStatus;
  soilMoisturePct: number;
  temperatureC: number;
  lastInspectionDate: string;
  inspectorNotes: string;
  photoUrl: string;
  photos?: string[];
  wateringIntervalDays?: number;
  lastWateredDate?: string;
  nextWateredDate?: string;
  nextWateringDate?: string;
  fertilizationIntervalDays?: number;
  lastFertilizedDate?: string;
  nextFertilizationDate?: string;
  healthHistory?: PlantationHealthRecord[];
  careHistory?: PlantationCareLog[];
  coordinates: {
    lat: number;
    lng: number;
    xPct: number; // 0-100 on visual map
    yPct: number; // 0-100 on visual map
  };
}

export interface SensorReading {
  timestamp: string;
  soilMoisturePct: number;
  temperatureC: number;
  humidityPct: number;
  lightIntensityLux: number;
  waterLevelPct: number;
  waterLevelLitres: number;
  rainfallMm: number;
}

export interface SensorHistoryPoint {
  id: string;
  timestamp: string;
  deviceId: string;
  zoneId: string;
  soilMoisturePct: number;
  temperatureC: number;
  humidityPct: number;
  lightIntensityLux: number;
  waterLevelPct: number;
  rainfallMm: number;
}

export interface ESP32Device {
  id: string;
  deviceId: string;
  name: string;
  zoneId: string;
  macAddress: string;
  ipAddress: string;
  firmwareVersion: string;
  batteryPct: number;
  status: 'online' | 'offline' | 'warning';
  lastPing: string;
  isDemoData: boolean;
  currentReading: SensorReading;
}

export type AlertCategory = 'normal' | 'warning' | 'critical';
export type AlertType =
  | 'soil_moisture'
  | 'temperature'
  | 'water_level'
  | 'plant_health'
  | 'pest_disease'
  | 'inspection_reminder'
  | 'irrigation'
  | 'fertilization';

export interface AlertNotification {
  id: string;
  timestamp: string;
  category: AlertCategory;
  type: AlertType;
  title: string;
  message: string;
  plantationId?: string;
  plantId?: string;
  zoneId?: string;
  careActionType?: 'watering' | 'fertilization';
  isResolved: boolean;
  resolvedAt?: string;
}

export type TaskActivityType =
  | 'watering'
  | 'fertilization'
  | 'weed_removal'
  | 'pest_control'
  | 'plant_inspection'
  | 'pruning'
  | 'replanting';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export interface Task {
  id: string;
  title: string;
  activityType: TaskActivityType;
  plantationId: string;
  zoneId: string;
  plantId?: string;
  assignedWorker: {
    name: string;
    email: string;
    role: string;
  };
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  notes?: string;
  photoUrl?: string;
  createdAt: string;
  completedAt?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  designation: string;
  phone: string;
  status: 'active' | 'inactive';
}

export interface OrganizationSettings {
  name: string;
  subtitle: string;
  trustName: string;
  registrationNumber: string;
  headquarters: string;
  contactEmail: string;
  contactPhone: string;
  defaultZone: string;
  telemetryIntervalSec: number;
  soilMoistureLowThreshold: number;
  temperatureHighThreshold: number;
  waterLevelLowThreshold: number;
  defaultWateringIntervalDays: number;
  defaultFertilizationIntervalDays: number;
}
