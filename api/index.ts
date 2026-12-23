import type { Request, Response } from 'express';
import { appPromise } from '../server.ts';

// Vercel serverless entrypoint: all /api/* requests (see vercel.json rewrites)
// are handled by the same Express app that runs locally via `npm run dev`/`npm start`.
export default async function handler(req: Request, res: Response) {
  const app = await appPromise;
  return app(req, res);
}
