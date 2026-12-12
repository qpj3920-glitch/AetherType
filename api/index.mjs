// Vercel serverless entry: every /api/* request is rewritten here (see vercel.json).
import app, { ready } from '../server/index.mjs';

export default async function handler(req, res) {
  try {
    await ready;
  } catch (error) {
    console.error('database not reachable', error);
    res.statusCode = 503;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: 'database_unavailable' }));
    return;
  }
  return app(req, res);
}
