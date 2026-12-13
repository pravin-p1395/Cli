const { cmd, getSettings, saveSettings, hit } = require('../lib/store');
const { checkPassword, makeCookie, clearCookie, isAdmin, clientIp } = require('../lib/auth');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const act = b.action;

  try {
    if (act === 'login') {
      if (!(await hit('qf:login:' + clientIp(req), 10, 900)))
        return res.status(429).json({ ok: false, error: 'Too many attempts. Wait 15 minutes.' });
      if (!checkPassword(b.password)) return res.status(401).json({ ok: false, error: 'Wrong password.' });
      res.setHeader('Set-Cookie', makeCookie());
      return res.status(200).json({ ok: true });
    }
    if (act === 'logout') {
      res.setHeader('Set-Cookie', clearCookie());
      return res.status(200).json({ ok: true });
    }

    if (!isAdmin(req)) return res.status(401).json({ ok: false, error: 'Not logged in.' });

    if (act === 'me') return res.status(200).json({ ok: true });

    if (act === 'list') {
      const [settings, flat] = await Promise.all([getSettings(), cmd('HGETALL', 'qf:q')]);
      const rows = [];
      for (let i = 1; i < (flat || []).length; i += 2) { try { rows.push(JSON.parse(flat[i])); } catch {} }
      rows.sort((a, c) => c.id - a.id);
      return res.status(200).json({ ok: true, settings, queries: rows.slice(0, 500) });
    }

    if (act === 'save_settings') {
      const s = await getSettings();
      s.store_name = String(b.store_name || '').trim().slice(0, 60) || 'My Store';
      s.tagline = String(b.tagline || '').trim().slice(0, 60);
      if (typeof b.logo === 'string') {
        if (b.logo === '') s.logo = '';
        else if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.logo) && b.logo.length < 400000) s.logo = b.logo;
        else return res.status(422).json({ ok: false, error: 'Logo must be a PNG or JPG image (small size).' });
      }
      await saveSettings(s);
      return res.status(200).json({ ok: true });
    }

    if (act === 'toggle' || act === 'delete') {
      const id = String(parseInt(b.id, 10));
      if (act === 'delete') { await cmd('HDEL', 'qf:q', id); return res.status(200).json({ ok: true }); }
      const raw = await cmd('HGET', 'qf:q', id);
      if (!raw) return res.status(404).json({ ok: false, error: 'Not found.' });
      const row = JSON.parse(raw);
      row.status = row.status === 'open' ? 'solved' : 'open';
      await cmd('HSET', 'qf:q', id, JSON.stringify(row));
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ ok: false, error: 'Unknown action.' });
  } catch (e) {
    const db = e.message === 'DB_NOT_CONFIGURED';
    return res.status(500).json({ ok: false, error: db ? 'Database not connected. Add Upstash Redis in Vercel Storage.' : 'Server error.' });
  }
};
