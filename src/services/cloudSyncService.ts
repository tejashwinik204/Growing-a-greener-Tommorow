import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  authFetch,
  db,
  handleFirestoreError,
  OperationType
} from '../lib/firebase';
import type {
  AlertNotification,
  OrganizationSettings,
  Plant,
  SensorHistoryPoint,
  Task,
  User
} from '../types';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export async function ensureFirestoreUserProfile(firebaseUser: FirebaseUser): Promise<void> {
  const uid = firebaseUser.uid;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        email: (firebaseUser.email || `${uid}@users.prematharu.org`).slice(0, 200),
        name: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'GreenTrack User').slice(0, 120),
        role: 'user',
        joinedDate: new Date().toISOString().split('T')[0],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else if (firebaseUser.displayName) {
      const existingData = snap.data();
      if (existingData?.name !== firebaseUser.displayName.slice(0, 120)) {
        await updateDoc(ref, {
          name: firebaseUser.displayName.slice(0, 120),
          updatedAt: serverTimestamp()
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateFirestoreUserProfile(
  uid: string,
  updates: { name?: string; phone?: string; organization?: string; department?: string }
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const path = `users/${uid}`;
  try {
    await ensureFirestoreUserProfile(auth.currentUser);
    const ref = doc(db, 'users', uid);
    const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name) patch.name = updates.name.slice(0, 120);
    if (updates.phone !== undefined) patch.phone = updates.phone.slice(0, 40);
    if (updates.organization !== undefined) patch.organization = updates.organization.slice(0, 160);
    if (updates.department !== undefined) patch.department = updates.department.slice(0, 120);
    await updateDoc(ref, patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncPlantToCloud(plant: Plant): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const uid = currentUser.uid;
  const safeId = sanitizeId(plant.id);
  const path = `users/${uid}/plants/${safeId}`;

  // 1. Firestore compact sync (strips heavy base64 photos)
  try {
    await ensureFirestoreUserProfile(currentUser);
    const ref = doc(db, 'users', uid, 'plants', safeId);
    const snap = await getDoc(ref);

    const payload: Record<string, unknown> = {
      id: safeId,
      ownerUid: uid,
      plantCategory: plant.plantCategory || 'tree',
      plantOrigin: plant.plantOrigin || 'new',
      species: (plant.species || 'Plant').slice(0, 120),
      healthStatus: plant.healthStatus || 'healthy',
      heightCm: clamp(Number(plant.heightCm) || 0, 0, 100000),
      soilMoisturePct: clamp(Number(plant.soilMoisturePct) || 45, 0, 100),
      wateringIntervalDays: clamp(Number(plant.wateringIntervalDays) || 3, 1, 365),
      fertilizationIntervalDays: clamp(Number(plant.fertilizationIntervalDays) || 30, 1, 365),
      updatedAt: serverTimestamp()
    };

    if (plant.botanicalName) payload.botanicalName = plant.botanicalName.slice(0, 120);
    if (plant.locationLabel) payload.locationLabel = plant.locationLabel.slice(0, 160);
    if (plant.zoneId) payload.zoneId = plant.zoneId.slice(0, 32);
    if (plant.nextWateringDate) payload.nextWateringDate = plant.nextWateringDate.slice(0, 32);
    if (plant.nextFertilizationDate) payload.nextFertilizationDate = plant.nextFertilizationDate.slice(0, 32);
    if (plant.inspectorNotes) payload.inspectorNotes = plant.inspectorNotes.slice(0, 1000);

    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp()
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  // 2. Cloud SQL full record sync (includes photos & full history JSONB)
  try {
    const res = await authFetch('/api/plants', {
      method: 'POST',
      body: JSON.stringify(plant)
    });
    if (!res.ok) {
      console.warn('Cloud SQL plant sync returned:', res.status);
    }
  } catch (err) {
    console.warn('Cloud SQL plant sync failed:', err);
  }
}

export async function deletePlantFromCloud(plantId: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const uid = currentUser.uid;
  const safeId = sanitizeId(plantId);
  const path = `users/${uid}/plants/${safeId}`;

  try {
    await deleteDoc(doc(db, 'users', uid, 'plants', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  try {
    await authFetch(`/api/plants/${encodeURIComponent(plantId)}`, {
      method: 'DELETE'
    });
  } catch (err) {
    console.warn('Cloud SQL plant delete failed:', err);
  }
}

export async function syncAlertToCloud(alert: AlertNotification): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const uid = currentUser.uid;
  const safeId = sanitizeId(alert.id);
  const path = `users/${uid}/alerts/${safeId}`;

  try {
    await ensureFirestoreUserProfile(currentUser);
    const ref = doc(db, 'users', uid, 'alerts', safeId);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        id: safeId,
        ownerUid: uid,
        category: alert.category,
        type: (alert.type || 'system').slice(0, 40),
        title: (alert.title || 'Plant Alert').slice(0, 200),
        message: (alert.message || 'Check your plant').slice(0, 500),
        isResolved: Boolean(alert.isResolved),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (alert.plantId) payload.plantId = alert.plantId.slice(0, 128);
      await setDoc(ref, payload);
    } else {
      await updateDoc(ref, {
        isResolved: Boolean(alert.isResolved),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  try {
    await authFetch('/api/alerts', {
      method: 'POST',
      body: JSON.stringify(alert)
    });
  } catch (err) {
    console.warn('Cloud SQL alert sync failed:', err);
  }
}

export async function clearResolvedAlertsInCloud(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  try {
    await authFetch('/api/alerts/resolved', { method: 'DELETE' });
  } catch (err) {
    console.warn('Cloud SQL clear resolved alerts failed:', err);
  }
}

export async function syncTaskToCloud(task: Task): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const uid = currentUser.uid;
  const safeId = sanitizeId(task.id);
  const path = `users/${uid}/tasks/${safeId}`;

  try {
    await ensureFirestoreUserProfile(currentUser);
    const ref = doc(db, 'users', uid, 'tasks', safeId);
    const snap = await getDoc(ref);

    const payload: Record<string, unknown> = {
      id: safeId,
      ownerUid: uid,
      title: (task.title || 'Plant Care').slice(0, 200),
      activityType: (task.activityType || 'watering').slice(0, 40),
      priority: task.priority || 'medium',
      status: task.status || 'pending',
      dueDate: (task.dueDate || new Date().toISOString().split('T')[0]).slice(0, 32),
      updatedAt: serverTimestamp()
    };
    if (task.notes) payload.notes = task.notes.slice(0, 1000);

    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp()
      });
    } else if (snap.data()?.status !== 'completed') {
      await updateDoc(ref, {
        title: payload.title,
        priority: payload.priority,
        status: payload.status,
        dueDate: payload.dueDate,
        ...(task.notes !== undefined ? { notes: task.notes.slice(0, 1000) } : {}),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  try {
    await authFetch('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(task)
    });
  } catch (err) {
    console.warn('Cloud SQL task sync failed:', err);
  }
}

export async function deleteTaskFromCloud(taskId: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const uid = currentUser.uid;
  const safeId = sanitizeId(taskId);
  const path = `users/${uid}/tasks/${safeId}`;

  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  try {
    await authFetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'DELETE'
    });
  } catch (err) {
    console.warn('Cloud SQL task delete failed:', err);
  }
}

export async function syncSensorReadingToCloud(point: SensorHistoryPoint): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await authFetch('/api/sensor-readings', {
      method: 'POST',
      body: JSON.stringify(point)
    });
  } catch (err) {
    console.warn('Cloud SQL sensor sync failed:', err);
  }
}

export async function syncSettingsToCloud(settings: OrganizationSettings): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await authFetch('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings)
    });
  } catch (err) {
    console.warn('Cloud SQL settings sync failed:', err);
  }
}

export async function fetchCloudBootstrap(): Promise<{
  user?: User;
  plants?: Plant[];
  alerts?: AlertNotification[];
  tasks?: Task[];
  settings?: OrganizationSettings | null;
} | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;

  await ensureFirestoreUserProfile(currentUser);

  // Read Firestore plants list (safe ownerUid filter + bounded limit)
  const plantsPath = `users/${currentUser.uid}/plants`;
  try {
    const q = query(
      collection(db, 'users', currentUser.uid, 'plants'),
      where('ownerUid', '==', currentUser.uid),
      limit(50)
    );
    await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, plantsPath);
  }

  // Fetch full structured records from Cloud SQL Express endpoint
  const res = await authFetch('/api/bootstrap');
  if (!res.ok) {
    throw new Error(`Cloud bootstrap failed (${res.status})`);
  }
  return res.json();
}
