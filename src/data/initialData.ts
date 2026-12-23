import {
  Plantation,
  Plant,
  ESP32Device,
  AlertNotification,
  Task,
  TeamMember,
  OrganizationSettings,
  User,
  SensorHistoryPoint
} from '../types';

export const initialUser: User = {
  id: 'usr-admin-01',
  name: 'Dr. Sai Prakash Rao',
  email: 'admin@prematharu.org',
  role: 'admin',
  phone: '+91 94481 23456',
  avatarUrl: '',
  department: 'Agroforestry & IoT Operations',
  joinedDate: '2023-01-15'
};

export const sampleFieldOfficer: User = {
  id: 'usr-worker-02',
  name: 'Kavitha Narayanan',
  email: 'worker@prematharu.org',
  role: 'user',
  phone: '+91 98862 76543',
  avatarUrl: '',
  department: 'Field Plantation & Monitoring',
  joinedDate: '2023-06-20'
};

const todayISO = () => new Date().toISOString().split('T')[0];
const offsetDaysISO = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export const initialPlantations: Plantation[] = [
  {
    id: 'pl-01',
    name: 'Prasanthi Prema Tharu Sacred Grove',
    plantationType: 'existing',
    location: 'Puttaparthi, Sri Sathya Sai District, Andhra Pradesh',
    areaSizeAcres: 0,
    plantationDate: '2023-03-23',
    originalPlantingDate: '2023-03-23',
    estimatedAge: '3 Years 8 Months',
    averageHeightCm: 0,
    healthCondition: 'healthy',
    soilCondition: 'Red Loamy with Organic Compost',
    previousMaintenance: 'Solar micro-drip flushing & organic mulching',
    treeSpecies: ['Neem', 'Banyan', 'Peepal', 'Sandalwood', 'Amla', 'Jamun'],
    numberOfPlants: 0,
    gpsCoordinates: {
      latitude: 14.1652,
      longitude: 77.8105
    },
    photoUrl: '/src/assets/images/prema_tharu_grove_1794401245843.jpg',
    photos: ['/src/assets/images/prema_tharu_grove_1794401245843.jpg'],
    description: 'Flagship sacred grove established to regenerate indigenous dryland canopy, preserve sacred medicinal biodiversity, and recharge subterranean aquifers with solar drip irrigation.',
    zone: 'Zone A - Sacred & Native Species',
    healthyCount: 0,
    attentionCount: 0,
    criticalCount: 0,
    wateringIntervalDays: 3,
    lastWateredDate: offsetDaysISO(-3),
    nextWateringDate: todayISO(),
    fertilizationIntervalDays: 30,
    lastFertilizedDate: offsetDaysISO(-25),
    nextFertilizationDate: offsetDaysISO(5),
    healthHistory: [],
    careHistory: []
  },
  {
    id: 'pl-02',
    name: 'Muddenahalli Bio-Reserve & Fruit Belt',
    plantationType: 'existing',
    location: 'Chikkaballapur District, Karnataka',
    areaSizeAcres: 0,
    plantationDate: '2023-07-15',
    originalPlantingDate: '2023-07-15',
    estimatedAge: '3 Years 4 Months',
    averageHeightCm: 0,
    healthCondition: 'healthy',
    soilCondition: 'Fertile Alluvial Clay-Loam',
    previousMaintenance: 'Vermicompost trenching & seasonal pruning',
    treeSpecies: ['Mahua', 'Tamarind', 'Indian Gooseberry', 'Pongamia', 'Teak'],
    numberOfPlants: 0,
    gpsCoordinates: {
      latitude: 13.4158,
      longitude: 77.7264
    },
    photoUrl: '/src/assets/images/plantation_aerial_zone_1794401246138.jpg',
    photos: ['/src/assets/images/plantation_aerial_zone_1794401246138.jpg'],
    description: 'Community agroforestry plantation providing high ecological value, nectar for native pollinators, and organic fruit yields for community kitchen distribution.',
    zone: 'Zone B - Agroforestry & Bio-Belt',
    healthyCount: 0,
    attentionCount: 0,
    criticalCount: 0,
    wateringIntervalDays: 4,
    lastWateredDate: offsetDaysISO(-2),
    nextWateringDate: offsetDaysISO(2),
    fertilizationIntervalDays: 30,
    lastFertilizedDate: offsetDaysISO(-31),
    nextFertilizationDate: offsetDaysISO(-1),
    healthHistory: [],
    careHistory: []
  },
  {
    id: 'pl-03',
    name: 'Anantapur Greening Corridor - Phase 1',
    plantationType: 'new',
    location: 'Bukkarayasamudram, Anantapur, Andhra Pradesh',
    areaSizeAcres: 0,
    plantationDate: '2024-01-10',
    treeSpecies: ['Neem', 'Subabul', 'Gulmohar', 'Karanja', 'Cassia Fistula'],
    numberOfPlants: 0,
    gpsCoordinates: {
      latitude: 14.6819,
      longitude: 77.6006
    },
    photoUrl: '/src/assets/images/prema_tharu_grove_1794401245843.jpg',
    photos: ['/src/assets/images/prema_tharu_grove_1794401245843.jpg'],
    description: 'Arid restoration strip combatting soil erosion along highway buffer zone with drought-resistant indigenous hardwood species.',
    zone: 'Zone C - Arid Buffer Strip',
    healthyCount: 0,
    attentionCount: 0,
    criticalCount: 0,
    wateringIntervalDays: 2,
    lastWateredDate: offsetDaysISO(-3),
    nextWateringDate: offsetDaysISO(-1),
    fertilizationIntervalDays: 21,
    lastFertilizedDate: offsetDaysISO(-10),
    nextFertilizationDate: offsetDaysISO(11),
    healthHistory: [],
    careHistory: []
  }
];

export const initialPlants: Plant[] = [];

export const initialESP32Devices: ESP32Device[] = [
  {
    id: 'esp-node-01',
    deviceId: 'ESP32-PREMA-Z1',
    name: 'Zone A - Sacred Grove Gateway Node',
    zoneId: 'zone-a',
    macAddress: '24:6F:28:AB:12:4C',
    ipAddress: '192.168.1.142',
    firmwareVersion: 'v2.4.1-IoT-LoRa',
    batteryPct: 94,
    status: 'online',
    lastPing: 'Just now',
    isDemoData: true,
    currentReading: {
      timestamp: new Date().toISOString(),
      soilMoisturePct: 42.8,
      temperatureC: 28.4,
      humidityPct: 64.2,
      lightIntensityLux: 48500,
      waterLevelPct: 82.0,
      waterLevelLitres: 16400,
      rainfallMm: 0.0
    }
  },
  {
    id: 'esp-node-02',
    deviceId: 'ESP32-PREMA-Z2',
    name: 'Zone B - Agroforestry Station Node',
    zoneId: 'zone-b',
    macAddress: '24:6F:28:CD:99:1F',
    ipAddress: '192.168.1.145',
    firmwareVersion: 'v2.4.1-IoT-LoRa',
    batteryPct: 88,
    status: 'online',
    lastPing: 'Just now',
    isDemoData: true,
    currentReading: {
      timestamp: new Date().toISOString(),
      soilMoisturePct: 36.5,
      temperatureC: 30.2,
      humidityPct: 58.4,
      lightIntensityLux: 52100,
      waterLevelPct: 76.5,
      waterLevelLitres: 15300,
      rainfallMm: 0.2
    }
  },
  {
    id: 'esp-node-03',
    deviceId: 'ESP32-PREMA-Z3',
    name: 'Zone C - Arid Corridor Node',
    zoneId: 'zone-c',
    macAddress: '24:6F:28:EF:44:88',
    ipAddress: '192.168.1.148',
    firmwareVersion: 'v2.3.9-Legacy',
    batteryPct: 79,
    status: 'online',
    lastPing: 'Just now',
    isDemoData: true,
    currentReading: {
      timestamp: new Date().toISOString(),
      soilMoisturePct: 24.2,
      temperatureC: 33.6,
      humidityPct: 42.0,
      lightIntensityLux: 67800,
      waterLevelPct: 55.0,
      waterLevelLitres: 11000,
      rainfallMm: 0.0
    }
  }
];

// Generate initial timestamped sensor history points across the 3 nodes for the last few hours
export const buildInitialSensorHistory = (): SensorHistoryPoint[] => {
  const points: SensorHistoryPoint[] = [];
  const now = Date.now();
  initialESP32Devices.forEach((dev, dIdx) => {
    for (let i = 7; i >= 0; i--) {
      const ts = new Date(now - i * 30 * 60 * 1000).toISOString();
      const wave = Math.sin(i * 0.8 + dIdx);
      points.push({
        id: `sh-${dev.deviceId}-${i}`,
        timestamp: ts,
        deviceId: dev.deviceId,
        zoneId: dev.zoneId,
        soilMoisturePct: Number((dev.currentReading.soilMoisturePct + wave * 1.4).toFixed(1)),
        temperatureC: Number((dev.currentReading.temperatureC - wave * 0.9).toFixed(1)),
        humidityPct: Number((dev.currentReading.humidityPct + wave * 2.1).toFixed(1)),
        lightIntensityLux: Math.max(1200, Math.round(dev.currentReading.lightIntensityLux + wave * 2800)),
        waterLevelPct: Number((dev.currentReading.waterLevelPct + i * 0.2).toFixed(1)),
        rainfallMm: dev.currentReading.rainfallMm
      });
    }
  });
  return points.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
};

export const initialAlerts: AlertNotification[] = [];

export const initialTasks: Task[] = [];

export const initialTeamMembers: TeamMember[] = [
  {
    id: 'tm-01',
    name: 'Dr. Sai Prakash Rao',
    email: 'admin@prematharu.org',
    role: 'admin',
    designation: 'Chief Environmental Officer',
    phone: '+91 94481 23456',
    status: 'active'
  },
  {
    id: 'tm-02',
    name: 'Kavitha Narayanan',
    email: 'worker@prematharu.org',
    role: 'user',
    designation: 'Senior Plant Pathologist',
    phone: '+91 98862 76543',
    status: 'active'
  }
];

export const initialOrgSettings: OrganizationSettings = {
  name: 'SRI SATHYA SAI PREMA THARU',
  subtitle: 'Smart Plantation and Monitoring System',
  trustName: 'Sri Sathya Sai Central Trust & Prema Tharu Agroforestry Initiative',
  registrationNumber: 'SSCT/IND/AGRO-2023-889',
  headquarters: 'Prasanthi Nilayam, Puttaparthi, Sri Sathya Sai District, AP - 515134',
  contactEmail: 'prematharu@srisathyasai.org',
  contactPhone: '+91 8555 287236',
  defaultZone: 'Zone A - Sacred & Native Species',
  telemetryIntervalSec: 30,
  soilMoistureLowThreshold: 25,
  temperatureHighThreshold: 35,
  waterLevelLowThreshold: 20,
  defaultWateringIntervalDays: 3,
  defaultFertilizationIntervalDays: 30
};
