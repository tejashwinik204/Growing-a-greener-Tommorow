import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { alerts, orgSettings, plants, sensorReadings, tasks, users } from './schema.ts';
import type { AlertNotification, OrganizationSettings, Plant, SensorHistoryPoint, Task } from '../types/index.ts';

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string
) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        name: displayName || email.split('@')[0] || 'GreenTrack User',
        joinedDate: today
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(displayName ? { name: displayName } : {})
        }
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { name?: string; phone?: string; organization?: string; department?: string }
) {
  try {
    const result = await db
      .update(users)
      .set({
        ...(updates.name !== undefined ? { name: updates.name } : {}),
        ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
        ...(updates.organization !== undefined ? { organization: updates.organization } : {}),
        ...(updates.department !== undefined ? { department: updates.department } : {})
      })
      .where(eq(users.uid, uid))
      .returning();
    return result[0] || null;
  } catch (error) {
    console.error('Database user update failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

function rowToPlant(row: typeof plants.$inferSelect): Plant {
  return {
    id: row.id,
    plantationId: row.plantationId,
    plantCategory: (row.plantCategory as Plant['plantCategory']) || 'tree',
    plantOrigin: (row.plantOrigin as Plant['plantOrigin']) || 'new',
    locationLabel: row.locationLabel,
    soilCondition: row.soilCondition,
    previousMaintenance: row.previousMaintenance,
    zoneId: row.zoneId,
    species: row.species,
    botanicalName: row.botanicalName,
    plantedDate: row.plantedDate,
    ageMonths: row.ageMonths,
    heightCm: row.heightCm,
    growthRateCmMonth: row.growthRateCmMonth,
    healthStatus: row.healthStatus as Plant['healthStatus'],
    soilMoisturePct: row.soilMoisturePct,
    temperatureC: row.temperatureC,
    lastInspectionDate: row.lastInspectionDate,
    inspectorNotes: row.inspectorNotes,
    photoUrl: row.photoUrl,
    photos: Array.isArray(row.photosJson) ? row.photosJson : [],
    wateringIntervalDays: row.wateringIntervalDays,
    lastWateredDate: row.lastWateredDate,
    nextWateringDate: row.nextWateringDate,
    fertilizationIntervalDays: row.fertilizationIntervalDays,
    lastFertilizedDate: row.lastFertilizedDate,
    nextFertilizationDate: row.nextFertilizationDate,
    healthHistory: Array.isArray(row.healthHistoryJson) ? row.healthHistoryJson : [],
    careHistory: Array.isArray(row.careHistoryJson) ? row.careHistoryJson : [],
    coordinates: row.coordinatesJson
  };
}

export async function getPlantsForUid(uid: string): Promise<Plant[]> {
  try {
    const rows = await db
      .select({ plant: plants })
      .from(plants)
      .innerJoin(users, eq(plants.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(plants.updatedAt));
    return rows.map((r) => rowToPlant(r.plant));
  } catch (error) {
    console.error('Database plants list failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function upsertPlantForUser(userId: number, ownerUid: string, plant: Plant): Promise<Plant> {
  try {
    const photos = plant.photos && plant.photos.length > 0 ? plant.photos : plant.photoUrl ? [plant.photoUrl] : [];
    const rows = await db
      .insert(plants)
      .values({
        id: plant.id,
        userId,
        ownerUid,
        plantationId: plant.plantationId || '',
        plantCategory: plant.plantCategory || 'tree',
        plantOrigin: plant.plantOrigin || 'new',
        locationLabel: plant.locationLabel || '',
        soilCondition: plant.soilCondition || '',
        previousMaintenance: plant.previousMaintenance || '',
        zoneId: plant.zoneId || 'zone-a',
        species: plant.species,
        botanicalName: plant.botanicalName || '',
        plantedDate: plant.plantedDate || '',
        ageMonths: Number(plant.ageMonths) || 0,
        heightCm: Number(plant.heightCm) || 0,
        growthRateCmMonth: Number(plant.growthRateCmMonth) || 0,
        healthStatus: plant.healthStatus || 'healthy',
        soilMoisturePct: Number(plant.soilMoisturePct) || 45,
        temperatureC: Number(plant.temperatureC) || 28,
        lastInspectionDate: plant.lastInspectionDate || '',
        inspectorNotes: plant.inspectorNotes || '',
        photoUrl: plant.photoUrl || photos[0] || '',
        photosJson: photos,
        wateringIntervalDays: Number(plant.wateringIntervalDays) || 3,
        lastWateredDate: plant.lastWateredDate || '',
        nextWateringDate: plant.nextWateringDate || '',
        fertilizationIntervalDays: Number(plant.fertilizationIntervalDays) || 30,
        lastFertilizedDate: plant.lastFertilizedDate || '',
        nextFertilizationDate: plant.nextFertilizationDate || '',
        healthHistoryJson: plant.healthHistory || [],
        careHistoryJson: plant.careHistory || [],
        coordinatesJson: plant.coordinates || { lat: 14.1652, lng: 77.8105, xPct: 50, yPct: 50 },
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: plants.id,
        set: {
          plantCategory: plant.plantCategory || 'tree',
          plantOrigin: plant.plantOrigin || 'new',
          locationLabel: plant.locationLabel || '',
          soilCondition: plant.soilCondition || '',
          previousMaintenance: plant.previousMaintenance || '',
          zoneId: plant.zoneId || 'zone-a',
          species: plant.species,
          botanicalName: plant.botanicalName || '',
          plantedDate: plant.plantedDate || '',
          ageMonths: Number(plant.ageMonths) || 0,
          heightCm: Number(plant.heightCm) || 0,
          growthRateCmMonth: Number(plant.growthRateCmMonth) || 0,
          healthStatus: plant.healthStatus || 'healthy',
          soilMoisturePct: Number(plant.soilMoisturePct) || 45,
          temperatureC: Number(plant.temperatureC) || 28,
          lastInspectionDate: plant.lastInspectionDate || '',
          inspectorNotes: plant.inspectorNotes || '',
          photoUrl: plant.photoUrl || photos[0] || '',
          photosJson: photos,
          wateringIntervalDays: Number(plant.wateringIntervalDays) || 3,
          lastWateredDate: plant.lastWateredDate || '',
          nextWateringDate: plant.nextWateringDate || '',
          fertilizationIntervalDays: Number(plant.fertilizationIntervalDays) || 30,
          lastFertilizedDate: plant.lastFertilizedDate || '',
          nextFertilizationDate: plant.nextFertilizationDate || '',
          healthHistoryJson: plant.healthHistory || [],
          careHistoryJson: plant.careHistory || [],
          coordinatesJson: plant.coordinates || { lat: 14.1652, lng: 77.8105, xPct: 50, yPct: 50 },
          updatedAt: new Date()
        }
      })
      .returning();
    return rowToPlant(rows[0]);
  } catch (error) {
    console.error('Database plant upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deletePlantForUser(userId: number, plantId: string): Promise<void> {
  try {
    await db.delete(alerts).where(and(eq(alerts.userId, userId), eq(alerts.plantId, plantId)));
    await db.delete(tasks).where(and(eq(tasks.userId, userId), eq(tasks.plantId, plantId)));
    await db.delete(plants).where(and(eq(plants.userId, userId), eq(plants.id, plantId)));
  } catch (error) {
    console.error('Database plant delete failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getAlertsForUid(uid: string): Promise<AlertNotification[]> {
  try {
    const rows = await db
      .select({ alert: alerts })
      .from(alerts)
      .innerJoin(users, eq(alerts.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(alerts.createdAt));
    return rows.map(({ alert }) => ({
      id: alert.id,
      timestamp: alert.timestamp,
      category: alert.category as AlertNotification['category'],
      type: alert.type as AlertNotification['type'],
      title: alert.title,
      message: alert.message,
      plantId: alert.plantId || undefined,
      zoneId: alert.zoneId || undefined,
      careActionType: (alert.careActionType as AlertNotification['careActionType']) || undefined,
      isResolved: alert.isResolved,
      resolvedAt: alert.resolvedAt || undefined
    }));
  } catch (error) {
    console.error('Database alerts list failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function upsertAlertForUser(userId: number, ownerUid: string, alert: AlertNotification) {
  try {
    await db
      .insert(alerts)
      .values({
        id: alert.id,
        userId,
        ownerUid,
        plantId: alert.plantId || '',
        zoneId: alert.zoneId || 'zone-a',
        category: alert.category,
        type: alert.type,
        title: alert.title,
        message: alert.message,
        careActionType: alert.careActionType || '',
        isResolved: Boolean(alert.isResolved),
        resolvedAt: alert.resolvedAt || '',
        timestamp: alert.timestamp
      })
      .onConflictDoUpdate({
        target: alerts.id,
        set: {
          isResolved: Boolean(alert.isResolved),
          resolvedAt: alert.resolvedAt || ''
        }
      });
  } catch (error) {
    console.error('Database alert upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function clearResolvedAlertsForUser(userId: number) {
  try {
    await db
      .delete(alerts)
      .where(and(eq(alerts.userId, userId), eq(alerts.isResolved, true)));
  } catch (error) {
    console.error('Database clear resolved alerts failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getTasksForUid(uid: string): Promise<Task[]> {
  try {
    const rows = await db
      .select({ task: tasks })
      .from(tasks)
      .innerJoin(users, eq(tasks.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(tasks.dueDate));
    return rows.map(({ task }) => ({
      id: task.id,
      title: task.title,
      activityType: task.activityType as Task['activityType'],
      plantationId: task.plantationId,
      zoneId: task.zoneId,
      plantId: task.plantId || undefined,
      assignedWorker: task.assignedWorkerJson,
      dueDate: task.dueDate,
      priority: task.priority as Task['priority'],
      status: task.status as Task['status'],
      notes: task.notes || undefined,
      createdAt: task.createdAt,
      completedAt: task.completedAt || undefined
    }));
  } catch (error) {
    console.error('Database tasks list failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function upsertTaskForUser(userId: number, ownerUid: string, task: Task) {
  try {
    await db
      .insert(tasks)
      .values({
        id: task.id,
        userId,
        ownerUid,
        title: task.title,
        activityType: task.activityType,
        plantationId: task.plantationId || '',
        zoneId: task.zoneId || 'zone-a',
        plantId: task.plantId || '',
        assignedWorkerJson: task.assignedWorker,
        dueDate: task.dueDate,
        priority: task.priority,
        status: task.status,
        notes: task.notes || '',
        createdAt: task.createdAt,
        completedAt: task.completedAt || ''
      })
      .onConflictDoUpdate({
        target: tasks.id,
        set: {
          title: task.title,
          status: task.status,
          priority: task.priority,
          notes: task.notes || '',
          completedAt: task.completedAt || ''
        }
      });
  } catch (error) {
    console.error('Database task upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteTaskForUser(userId: number, taskId: string) {
  try {
    await db.delete(tasks).where(and(eq(tasks.userId, userId), eq(tasks.id, taskId)));
  } catch (error) {
    console.error('Database task delete failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function insertSensorReadingForUser(userId: number, point: SensorHistoryPoint) {
  try {
    await db
      .insert(sensorReadings)
      .values({
        id: point.id,
        userId,
        deviceId: point.deviceId,
        zoneId: point.zoneId,
        soilMoisturePct: point.soilMoisturePct,
        temperatureC: point.temperatureC,
        humidityPct: point.humidityPct,
        lightIntensityLux: point.lightIntensityLux,
        waterLevelPct: point.waterLevelPct,
        rainfallMm: point.rainfallMm,
        timestamp: point.timestamp
      })
      .onConflictDoNothing();
  } catch (error) {
    console.error('Database sensor insert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getSettingsForUser(userId: number): Promise<OrganizationSettings | null> {
  try {
    const rows = await db.select().from(orgSettings).where(eq(orgSettings.userId, userId));
    return rows[0] ? (rows[0].settingsJson as OrganizationSettings) : null;
  } catch (error) {
    console.error('Database settings fetch failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function saveSettingsForUser(userId: number, settings: OrganizationSettings) {
  try {
    await db
      .insert(orgSettings)
      .values({
        userId,
        settingsJson: settings,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: orgSettings.userId,
        set: {
          settingsJson: settings,
          updatedAt: new Date()
        }
      });
  } catch (error) {
    console.error('Database settings save failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
