const crypto = require('crypto');

// Admin password: Vercel me ADMIN_PASSWORD env var se set karo. Nahi kiya to ye default chalega.
const PASSWORD = process.env.ADMIN_PASSWORD || 'Zyndx@7391';
const SECRET = crypto.createHash('sha256').update('qf|' + PASSWORD + '|' + (process.env.BOT_TOKEN || '')).digest();
const MAX_AGE = 60 * 60 * 12; // 12 ghante

const sign = (v) => crypto.createHmac('sha256', SECRET).update(v).digest('hex');

function safeEq(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
function checkPassword(p) { return safeEq(p || '', PASSWORD); }

function makeCookie() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  return `adm=${exp}.${sign(String(exp))}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${MAX_AGE}`;
}
function clearCookie() { return 'adm=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'; }

function isAdmin(req) {
  const m = /(?:^|;\s*)adm=(\d+)\.([a-f0-9]+)/.exec(req.headers.cookie || '');
  if (!m) return false;
  if (Number(m[1]) < Date.now() / 1000) return false;
  return safeEq(m[2], sign(m[1]));
}
function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
}

// Telegram Mini App initData verify (BOT_TOKEN set ho tabhi)
function verifyInitData(initData) {
  const token = process.env.BOT_TOKEN;
  if (!token || !initData) return null;
  try {
    const p = new URLSearchParams(initData);
    const hash = p.get('hash');
    if (!hash) return null;
    p.delete('hash');
    const check = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
    const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
    const calc = crypto.createHmac('sha256', secret).update(check).digest('hex');
    if (!safeEq(calc, hash)) return null;
    if (Date.now() / 1000 - Number(p.get('auth_date') || 0) > 86400) return null;
    const u = JSON.parse(p.get('user') || '{}');
    return { id: u.id, username: u.username || '', name: [u.first_name, u.last_name].filter(Boolean).join(' ') };
  } catch { return null; }
}

module.exports = { checkPassword, makeCookie, clearCookie, isAdmin, clientIp, verifyInitData };
