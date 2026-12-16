// Upstash Redis (Vercel Marketplace) - REST API, koi package install nahi chahiye
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

async function cmd(...args) {
  if (!URL_ || !TOKEN) throw new Error('DB_NOT_CONFIGURED');
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

const DEFAULTS = { store_name: 'My Store', tagline: 'SECURE', logo: '' };

async function getSettings() {
  const raw = await cmd('GET', 'qf:settings');
  if (!raw) return { ...DEFAULTS };
  try { return { ...DEFAULTS, ...JSON.parse(raw) }; } catch { return { ...DEFAULTS }; }
}
async function saveSettings(s) { await cmd('SET', 'qf:settings', JSON.stringify(s)); }

// Rate limit: key par 'limit' se zyada hit ho to false
async function hit(key, limit, seconds) {
  const n = await cmd('INCR', key);
  if (n === 1) await cmd('EXPIRE', key, seconds);
  return n <= limit;
}

module.exports = { cmd, getSettings, saveSettings, hit };
