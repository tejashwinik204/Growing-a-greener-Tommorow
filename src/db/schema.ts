import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull().default(''),
  phone: text('phone').notNull().default(''),
  organization: text('organization').notNull().default('Sri Sathya Sai Prema Tharu'),
  role: text('role').notNull().default('worker'),
  department: text('department').notNull().default('Daily Plant Care'),
  joinedDate: text('joined_date').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const plants = pgTable('plants', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  ownerUid: text('owner_uid').notNull(),
  plantationId: text('plantation_id').notNull().default(''),
  plantCategory: text('plant_category').notNull().default('tree'),
  plantOrigin: text('plant_origin').notNull().default('new'),
  locationLabel: text('location_label').notNull().default(''),
  soilCondition: text('soil_condition').notNull().default(''),
  previousMaintenance: text('previous_maintenance').notNull().default(''),
  zoneId: text('zone_id').notNull().default('zone-a'),
  species: text('species').notNull(),
  botanicalName: text('botanical_name').notNull().default(''),
  plantedDate: text('planted_date').notNull().default(''),
  ageMonths: integer('age_months').notNull().default(0),
  heightCm: doublePrecision('height_cm').notNull().default(0),
  growthRateCmMonth: doublePrecision('growth_rate_cm_month').notNull().default(0),
  healthStatus: text('health_status').notNull().default('healthy'),
  soilMoisturePct: doublePrecision('soil_moisture_pct').notNull().default(45),
  temperatureC: doublePrecision('temperature_c').notNull().default(28),
  lastInspectionDate: text('last_inspection_date').notNull().default(''),
  inspectorNotes: text('inspector_notes').notNull().default(''),
  photoUrl: text('photo_url').notNull().default(''),
  photosJson: jsonb('photos_json').$type<string[]>().notNull().default([]),
  wateringIntervalDays: integer('watering_interval_days').notNull().default(3),
  lastWateredDate: text('last_watered_date').notNull().default(''),
  nextWateringDate: text('next_watering_date').notNull().default(''),
  fertilizationIntervalDays: integer('fertilization_interval_days').notNull().default(30),
  lastFertilizedDate: text('last_fertilized_date').notNull().default(''),
  nextFertilizationDate: text('next_fertilization_date').notNull().default(''),
  healthHistoryJson: jsonb('health_history_json').$type<any[]>().notNull().default([]),
  careHistoryJson: jsonb('care_history_json').$type<any[]>().notNull().default([]),
  coordinatesJson: jsonb('coordinates_json')
    .$type<{ lat: number; lng: number; xPct: number; yPct: number }>()
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export const alerts = pgTable('alerts', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  ownerUid: text('owner_uid').notNull(),
  plantId: text('plant_id').notNull().default(''),
  zoneId: text('zone_id').notNull().default('zone-a'),
  category: text('category').notNull().default('warning'),
  type: text('type').notNull().default('irrigation'),
  title: text('title').notNull(),
  message: text('message').notNull(),
  careActionType: text('care_action_type').notNull().default(''),
  isResolved: boolean('is_resolved').notNull().default(false),
  resolvedAt: text('resolved_at').notNull().default(''),
  timestamp: text('timestamp').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const tasks = pgTable('tasks', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  ownerUid: text('owner_uid').notNull(),
  title: text('title').notNull(),
  activityType: text('activity_type').notNull().default('watering'),
  plantationId: text('plantation_id').notNull().default(''),
  zoneId: text('zone_id').notNull().default('zone-a'),
  plantId: text('plant_id').notNull().default(''),
  assignedWorkerJson: jsonb('assigned_worker_json')
    .$type<{ name: string; email: string; role: string }>()
    .notNull(),
  dueDate: text('due_date').notNull(),
  priority: text('priority').notNull().default('medium'),
  status: text('status').notNull().default('pending'),
  notes: text('notes').notNull().default(''),
  createdAt: text('created_at').notNull(),
  completedAt: text('completed_at').notNull().default('')
});

export const sensorReadings = pgTable('sensor_readings', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  deviceId: text('device_id').notNull(),
  zoneId: text('zone_id').notNull(),
  soilMoisturePct: doublePrecision('soil_moisture_pct').notNull(),
  temperatureC: doublePrecision('temperature_c').notNull(),
  humidityPct: doublePrecision('humidity_pct').notNull(),
  lightIntensityLux: doublePrecision('light_intensity_lux').notNull(),
  waterLevelPct: doublePrecision('water_level_pct').notNull(),
  rainfallMm: doublePrecision('rainfall_mm').notNull(),
  timestamp: text('timestamp').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const orgSettings = pgTable('org_settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  settingsJson: jsonb('settings_json').$type<Record<string, any>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export const usersRelations = relations(users, ({ many, one }) => ({
  plants: many(plants),
  alerts: many(alerts),
  tasks: many(tasks),
  sensorReadings: many(sensorReadings),
  orgSettings: one(orgSettings)
}));

export const plantsRelations = relations(plants, ({ one }) => ({
  owner: one(users, {
    fields: [plants.userId],
    references: [users.id]
  })
}));
