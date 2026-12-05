// Vercel serverless function. The Gemini key stays on the server.
import { handle } from '../server/handler.js';

export const config = { maxDuration: 60 };

export default async function ai(req, res) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const out = await handle({ method: req.method, headers: req.headers, body: req.body, ip }, process.env);
  res.status(out.status).json(out.json);
}
