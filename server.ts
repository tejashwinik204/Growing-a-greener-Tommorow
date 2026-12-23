import fs from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  clearResolvedAlertsForUser,
  deletePlantForUser,
  deleteTaskForUser,
  getAlertsForUid,
  getOrCreateUser,
  getPlantsForUid,
  getSettingsForUser,
  getTasksForUid,
  insertSensorReadingForUser,
  saveSettingsForUser,
  updateUserProfile,
  upsertAlertForUser,
  upsertPlantForUser,
  upsertTaskForUser
} from './src/db/queries.ts';

async function resolveSqlUser(req: AuthRequest) {
  const uid = req.user?.uid;
  if (!uid) {
    throw new Error('Missing authenticated user UID');
  }
  const email = req.user?.email || `${uid}@users.prematharu.org`;
  const name = typeof req.user?.name === 'string' ? req.user.name : undefined;
  return getOrCreateUser(uid, email, name);
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '4mb' }));

  // Lightweight health endpoint (no startup DB check)
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'prema-tharu-greentrack' });
  });

  // Bootstrap authenticated user's Cloud SQL state
  app.get('/api/bootstrap', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveSqlUser(req);
      const [userPlants, userAlerts, userTasks, userSettings] = await Promise.all([
        getPlantsForUid(dbUser.uid),
        getAlertsForUid(dbUser.uid),
        getTasksForUid(dbUser.uid),
        getSettingsForUser(dbUser.id)
      ]);
      res.json({
        user: {
          id: dbUser.uid,
          name: dbUser.name,
          email: dbUser.email,
          phone: dbUser.phone || '+91 98000 00000',
          role: (dbUser.role as 'admin' | 'manager' | 'worker' | 'user') || 'user',
          organization: dbUser.organization || 'GreenTrack',
          department: dbUser.department || 'Plant Care',
          joinedDate: dbUser.joinedDate || new Date().toISOString().split('T')[0]
        },
        plants: userPlants,
        alerts: userAlerts,
        tasks: userTasks,
        settings: userSettings
      });
    } catch (error) {
      console.error('GET /api/bootstrap error:', error);
      res.status(500).json({ error: 'Failed to load account records' });
    }
  });

  app.put('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveSqlUser(req);
      const { name, phone, organization, department } = req.body ?? {};
      const updated = await updateUserProfile(dbUser.uid, {
        name: typeof name === 'string' ? name.slice(0, 120) : undefined,
        phone: typeof phone === 'string' ? phone.slice(0, 40) : undefined,
        organization: typeof organization === 'string' ? organization.slice(0, 160) : undefined,
        department: typeof department === 'string' ? department.slice(0, 120) : undefined
      });
      res.json({ user: updated });
    } catch (error) {
      console.error('PUT /api/me error:', error);
      res.status(500).json({ error: 'Failed to update profile' });
    }
  });

  // Plants CRUD
  app.post('/api/plants', requireAuth, async (req: AuthRequest, res) => {
    try {
      const plant = req.body;
      if (!plant || typeof plant.id !== 'string' || typeof plant.species !== 'string') {
        res.status(400).json({ error: 'Invalid plant payload' });
        return;
      }
      const dbUser = await resolveSqlUser(req);
      const saved = await upsertPlantForUser(dbUser.id, dbUser.uid, plant);
      res.json({ plant: saved });
    } catch (error) {
      console.error('POST /api/plants error:', error);
      res.status(500).json({ error: 'Failed to save plant' });
    }
  });

  app.put('/api/plants/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const plantId = req.params.id;
      const plant = req.body;
      if (!plantId || !plant || typeof plant.species !== 'string') {
        res.status(400).json({ error: 'Invalid plant payload' });
        return;
      }
      const dbUser = await resolveSqlUser(req);
      const saved = await upsertPlantForUser(dbUser.id, dbUser.uid, { ...plant, id: plantId });
      res.json({ plant: saved });
    } catch (error) {
      console.error('PUT /api/plants/:id error:', error);
      res.status(500).json({ error: 'Failed to update plant' });
    }
  });

  app.delete('/api/plants/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const plantId = req.params.id;
      if (!plantId) {
        res.status(400).json({ error: 'Missing plant ID' });
        return;
      }
      const dbUser = await resolveSqlUser(req);
      await deletePlantForUser(dbUser.id, plantId);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/plants/:id error:', error);
      res.status(500).json({ error: 'Failed to delete plant' });
    }
  });

  // Alerts CRUD
  app.post('/api/alerts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const alert = req.body;
      if (!alert || typeof alert.id !== 'string' || typeof alert.title !== 'string') {
        res.status(400).json({ error: 'Invalid alert payload' });
        return;
      }
      const dbUser = await resolveSqlUser(req);
      await upsertAlertForUser(dbUser.id, dbUser.uid, alert);
      res.json({ ok: true });
    } catch (error) {
      console.error('POST /api/alerts error:', error);
      res.status(500).json({ error: 'Failed to save alert' });
    }
  });

  app.put('/api/alerts/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const alertId = req.params.id;
      const alert = req.body;
      if (!alertId || !alert) {
        res.status(400).json({ error: 'Invalid alert payload' });
        return;
      }
      const dbUser = await resolveSqlUser(req);
      await upsertAlertForUser(dbUser.id, dbUser.uid, { ...alert, id: alertId });
      res.json({ ok: true });
    } catch (error) {
      console.error('PUT /api/alerts/:id error:', error);
      res.status(500).json({ error: 'Failed to update alert' });
    }
  });

  app.delete('/api/alerts/resolved', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveSqlUser(req);
      await clearResolvedAlertsForUser(dbUser.id);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/alerts/resolved error:', error);
      res.status(500).json({ error: 'Failed to clear resolved alerts' });
    }
  });

  // Tasks CRUD
  app.post('/api/tasks', requireAuth, async (req: AuthRequest, res) => {
    try {
      const task = req.body;
      if (!task || typeof task.id !== 'string' || typeof task.title !== 'string') {
        res.status(400).json({ error: 'Invalid task payload' });
        return;
      }
      const dbUser = await resolveSqlUser(req);
      await upsertTaskForUser(dbUser.id, dbUser.uid, task);
      res.json({ ok: true });
    } catch (error) {
      console.error('POST /api/tasks error:', error);
      res.status(500).json({ error: 'Failed to save task' });
    }
  });

  app.put('/api/tasks/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const taskId = req.params.id;
      const task = req.body;
      if (!taskId || !task || typeof task.title !== 'string') {
        res.status(400).json({ error: 'Invalid task payload' });
        return;
      }
      const dbUser = await resolveSqlUser(req);
      await upsertTaskForUser(dbUser.id, dbUser.uid, { ...task, id: taskId });
      res.json({ ok: true });
    } catch (error) {
      console.error('PUT /api/tasks/:id error:', error);
      res.status(500).json({ error: 'Failed to update task' });
    }
  });

  app.delete('/api/tasks/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const taskId = req.params.id;
      if (!taskId) {
        res.status(400).json({ error: 'Missing task ID' });
        return;
      }
      const dbUser = await resolveSqlUser(req);
      await deleteTaskForUser(dbUser.id, taskId);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/tasks/:id error:', error);
      res.status(500).json({ error: 'Failed to delete task' });
    }
  });

  // Sensor snapshots
  app.post('/api/sensor-readings', requireAuth, async (req: AuthRequest, res) => {
    try {
      const point = req.body;
      if (!point || typeof point.id !== 'string' || typeof point.deviceId !== 'string') {
        res.status(400).json({ error: 'Invalid sensor reading payload' });
        return;
      }
      const dbUser = await resolveSqlUser(req);
      await insertSensorReadingForUser(dbUser.id, point);
      res.json({ ok: true });
    } catch (error) {
      console.error('POST /api/sensor-readings error:', error);
      res.status(500).json({ error: 'Failed to save sensor reading' });
    }
  });

  // Settings
  app.put('/api/settings', requireAuth, async (req: AuthRequest, res) => {
    try {
      const settings = req.body;
      if (!settings || typeof settings !== 'object') {
        res.status(400).json({ error: 'Invalid settings payload' });
        return;
      }
      const dbUser = await resolveSqlUser(req);
      await saveSettingsForUser(dbUser.id, settings);
      res.json({ ok: true });
    } catch (error) {
      console.error('PUT /api/settings error:', error);
      res.status(500).json({ error: 'Failed to save settings' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', async (_req, res) => {
      try {
        const html = await fs.readFile(path.join(distDir, 'index.html'), 'utf-8');
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch {
        res.status(404).send('Not found');
      }
    });
  }

  // On Vercel the Express app is handled as a serverless function (see api/index.ts);
  // only bind a port for local / traditional hosting.
  if (!process.env.VERCEL) {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server listening on http://0.0.0.0:${PORT}`);
    });
  }
  return app;
}

export const appPromise = startServer().catch((err) => {
  console.error('Server startup failure:', err);
  if (!process.env.VERCEL) {
    process.exit(1);
  }
  throw err;
});
