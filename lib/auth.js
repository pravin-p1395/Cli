const crypto = require('crypto');

const BOT_TOKEN = process.env.BOT_TOKEN || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

function clientIp(req) {
  const f = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return f || (req.socket && req.socket.remoteAddress) || 'unknown';
}

// Telegram Mini App initData verify
function verifyInitData(initData) {
  if (!initData || !BOT_TOKEN) return null;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    params.delete('hash');
    const dataCheckString = [...params.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, v]) => k + '=' + v)
      .join('\n');
    const secret = crypto.createHash('sha256').update(BOT_TOKEN).digest();
    const hmac = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
    if (hmac !== hash) return null;
    const u = JSON.parse(params.get('user') || '{}');
    return { id: u.id, username: u.username || '', name: [u.first_name, u.last_name].filter(Boolean).join(' ') };
  } catch (e) {
    return null;
  }
}

// Admin session cookie (12 ghante)
const SECRET = crypto.createHash('sha256').update('qf-admin-' + (ADMIN_PASSWORD || 'none')).digest('hex');
const sign = (v) => crypto.createHmac('sha256', SECRET).update(v).digest('hex');

function checkPassword(p) {
  return !!ADMIN_PASSWORD && String(p) === ADMIN_PASSWORD;
}

function makeCookie(res) {
  const exp = String(Date.now() + 12 * 3600 * 1000);
  const val = exp + '.' + sign(exp);
  res.setHeader('Set-Cookie', 'qf_admin=' + val + '; HttpOnly; Path=/; Max-Age=43200; SameSite=Lax; Secure');
}

function clearCookie(res) {
  res.setHeader('Set-Cookie', 'qf_admin=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax');
}

function isAdmin(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)qf_admin=([^;]+)/);
  if (!m) return false;
  const parts = m[1].split('.');
  if (parts.length !== 2) return false;
  if (sign(parts[0]) !== parts[1]) return false;
  return Number(parts[0]) > Date.now();
}

module.exports = { clientIp, verifyInitData, checkPassword, makeCookie, clearCookie, isAdmin };
