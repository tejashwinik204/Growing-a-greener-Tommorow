import { createHash, createPublicKey, verify as cryptoVerify, constants } from 'node:crypto';
import { createRequire } from 'node:module';

// NOTE: firebase-admin is intentionally NOT imported at runtime here.
// Its CJS chain (jwks-rsa -> require('jose')) crashes on Vercel's serverless
// loader with ERR_REQUIRE_ESM (jose v6 is ESM-only), taking down every /api/*
// route including /api/health. Instead we verify Firebase ID tokens directly
// against Google's public certs using only Node built-ins, exposing the same
// `adminAuth.verifyIdToken(token)` surface that src/middleware/auth.ts uses.
// Node ESM (Vercel serverless) also requires an import attribute for JSON
// modules; createRequire loads it without one and works under tsx locally too.
const require = createRequire(import.meta.url);
const firebaseConfig = require('../../firebase-applet-config.json') as { projectId: string };
const PROJECT_ID = firebaseConfig.projectId;
const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

interface Jwk {
  kid: string;
  [key: string]: unknown;
}

interface CertCache {
  keys: Map<string, Jwk>;
  expiresAt: number;
}

let certCache: CertCache | null = null;

async function getCerts(forceRefresh = false): Promise<Map<string, Jwk>> {
  if (!forceRefresh && certCache && certCache.expiresAt > Date.now()) {
    return certCache.keys;
  }
  const res = await fetch(CERTS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Google public certs: ${res.status}`);
  }
  const body = (await res.json()) as { keys: Jwk[] };
  const keys = new Map<string, Jwk>((body.keys ?? []).map((k) => [k.kid, k]));
  const cacheControl = res.headers.get('cache-control') ?? '';
  const maxAgeMatch = /max-age=(\d+)/.exec(cacheControl);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  certCache = { keys, expiresAt: Date.now() + Math.max(0, maxAgeSec - 60) * 1000 };
  return keys;
}

function decodeJsonSegment(segment: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf-8')) as Record<string, unknown>;
}

async function verifyIdToken(token: string): Promise<Record<string, unknown>> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid token format');
  }
  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = decodeJsonSegment(encodedHeader);
  const payload = decodeJsonSegment(encodedPayload);

  if (header.alg !== 'RS256' || typeof header.kid !== 'string') {
    throw new Error('Invalid token header');
  }

  let certs = await getCerts();
  let jwk = certs.get(header.kid);
  if (!jwk) {
    certs = await getCerts(true);
    jwk = certs.get(header.kid);
  }
  if (!jwk) {
    throw new Error('Unknown signing key');
  }

  const publicKey = createPublicKey({ key: jwk as never, format: 'jwk' });
  const signingInput = Buffer.from(`${encodedHeader}.${encodedPayload}`, 'utf-8');
  const signature = Buffer.from(encodedSignature, 'base64url');
  const valid = cryptoVerify(
    'RSA-SHA256',
    signingInput,
    { key: publicKey, padding: constants.RSA_PKCS1_PADDING },
    signature
  );
  if (!valid) {
    throw new Error('Invalid token signature');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const exp = typeof payload.exp === 'number' ? payload.exp : NaN;
  const iat = typeof payload.iat === 'number' ? payload.iat : NaN;
  if (!Number.isFinite(exp) || exp <= nowSec) {
    throw new Error('Token expired');
  }
  if (!Number.isFinite(iat) || iat > nowSec + 300) {
    throw new Error('Token issued in the future');
  }
  if (payload.iss !== `https://securetoken.google.com/${PROJECT_ID}`) {
    throw new Error('Invalid token issuer');
  }
  if (payload.aud !== PROJECT_ID) {
    throw new Error('Invalid token audience');
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
    throw new Error('Invalid token subject');
  }

  // Shape compatible with firebase-admin's DecodedIdToken for our callers
  // (uid/email/name are read in server.ts).
  return { ...payload, uid: payload.sub };
}

export const adminAuth = {
  verifyIdToken: verifyIdToken as (token: string) => Promise<{
    uid: string;
    email?: string;
    name?: string;
    [key: string]: unknown;
  }>,
};

// Kept for debugging parity with the previous firebase-admin based version.
export const _certCacheKey = () => createHash('sha256').update(PROJECT_ID).digest('hex').slice(0, 8);
