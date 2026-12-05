// HTTP logic for /api/ai, shared by Vercel (api/ai.js) and the local dev server.
import { AiError, runTask } from './aiCore.js';

const hits = new Map(); // per-instance rate limit: requests per minute per caller
const PER_MINUTE = 15;

function limit(id) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(id) || []).filter((t) => now - t < 60000);
  if (recent.length >= PER_MINUTE) throw new AiError('Too many AI requests. Wait a minute and try again.', 429);
  recent.push(now); hits.set(id, recent);
}

// Verify the caller's Firebase sign-in so strangers cannot spend your AI quota.
async function verify(token, apiKey, fetcher) {
  if (!token) throw new AiError('Sign in to use AI features.', 401);
  const res = await fetcher(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }),
  });
  const data = await res.json().catch(() => ({}));
  const uid = data?.users?.[0]?.localId;
  if (!res.ok || !uid) throw new AiError('Your session expired. Sign in again.', 401);
  return uid;
}

export async function handle({ method, headers = {}, body, ip = 'local' }, env, { dev = false, fetcher = fetch } = {}) {
  const key = env.GEMINI_API_KEY;
  const fbKey = env.VITE_FIREBASE_API_KEY;
  // Without sign-in checks a public server key would be open to anyone, so require Firebase in production.
  const open = dev || env.ALLOW_ANON_AI === 'true';
  const enabled = Boolean(key && (fbKey || open));
  try {
    if (method === 'GET') return { status: 200, json: { enabled } };
    if (method !== 'POST') throw new AiError('Method not allowed.', 405);
    if (!enabled) throw new AiError('AI is not set up on this server yet.', 503);
    let who = ip;
    const token = String(headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (fbKey && !(open && !token)) who = await verify(token, fbKey, fetcher);
    limit(who);
    const input = typeof body === 'string' ? JSON.parse(body || '{}') : body || {};
    const out = await runTask({ task: input.task, payload: input.payload, key, model: env.GEMINI_MODEL, fetcher });
    return { status: 200, json: out };
  } catch (e) {
    const status = e instanceof AiError ? e.status : 500;
    return { status: status >= 400 && status < 600 ? status : 500, json: { error: e instanceof AiError ? e.message : 'The AI request failed.' } };
  }
}
