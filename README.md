# Growing a Greener Tomorrow — Sri Sathya Sai Prema Tharu

**🌐 Live demo: https://growing-a-greener-tomorrow.vercel.app**

Smart Plantation and Monitoring System: plantation/grove management, individual
plant health tracking, ESP32 IoT sensor telemetry, GIS zone maps, tasks/alerts,
analytics, and multilingual UI (EN/HI/KN/TA/TE).

React 19 + Vite 8 + Tailwind 4 frontend, Express + Drizzle/Postgres + Firebase Auth backend.

## Run locally (fastest)

```bash
npm install
npm run build   # production frontend -> dist/
npm start       # production server on http://localhost:3000
```

Dev mode (hot reload): `npm run dev` → http://localhost:3000

Verify: `npm run lint` (tsc) and open http://localhost:3000/api/health → `{"ok":true,...}`

> No `.env` needed to run: without Cloud SQL / Google Maps keys the UI works on
> built-in demo data + localStorage. Set the vars in `.env.example` for cloud sync.

## Deploy live (public URL)

`render.yaml` is included: on [Render](https://render.com) → *New → Web Service* →
connect this repo → it creates the service automatically
(build: `npm install && npm run build`, start: `npm start`, health: `/api/health`).
Add the optional env vars from `.env.example` in the Render dashboard.

Any Node host works the same: build command `npm run build`, start command `npm start`,
port from `$PORT` (defaults to 3000).

## Fixes applied vs upstream

- `esbuild` bumped `^0.25 → ^0.28.2` (Vite 8 requires `^0.27||^0.28`; install previously failed with ERESOLVE).
- `.npmrc` `legacy-peer-deps=true` (drizzle-kit pins old esbuild) + committed `package-lock.json`.
- `start` script now actually runs production mode (`cross-env NODE_ENV=production tsx server.ts`) and serves `dist/`; added `prod` script (build + start). `clean` is cross-platform.
- `vite.config.ts`: `__dirname` → `import.meta.dirname` (Vite 8 native config loader warning).
