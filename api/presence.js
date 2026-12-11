// "People on the beach": how many tabs of the site are open right now.
// Each open tab sends a heartbeat with a random id (made up per tab, kept only in that tab's sessionStorage: no cookie, no IP stored).
// The ids live in a Redis sorted set scored by time; anything silent for 60 s drops out. The count is what is left.
// Needs a free Upstash Redis database; Vercel adds these env vars when you connect it (either naming works):
//   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN    (or the older KV_REST_API_URL / KV_REST_API_TOKEN)
// Without them this answers 503 and the site simply shows no number.

const KEY = 'beach:presence', WINDOW = 60 * 1000;
const ID = /^[a-z0-9]{8,40}$/;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return res.status(503).json({ error: 'presence is not configured' });
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });

  let id = null, leave = false;
  if (req.method === 'POST') {
    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }       // sendBeacon posts plain text
    id = b && typeof b.id === 'string' ? b.id : null; leave = !!(b && b.leave);
    if (!id || !ID.test(id)) return res.status(400).json({ error: 'bad id' });
  }

  const now = Date.now(), cmds = [];
  if (id) cmds.push(leave ? ['ZREM', KEY, id] : ['ZADD', KEY, now, id]);
  cmds.push(['ZREMRANGEBYSCORE', KEY, '-inf', now - WINDOW]);
  cmds.push(['ZCARD', KEY]);
  cmds.push(['EXPIRE', KEY, 300]);                                                      // an unused site cleans itself up
  try {
    const r = await fetch(url.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
    if (!r.ok) throw new Error('upstash ' + r.status);
    const out = await r.json(), count = Number(out[cmds.length - 2]?.result);
    if (!Number.isFinite(count)) throw new Error('no count');
    return res.status(200).json({ count: Math.max(0, count) });
  } catch {
    return res.status(502).json({ error: 'counter unavailable' });
  }
}
