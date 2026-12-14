const { cmd, hit } = require('../lib/store');
const { clientIp, verifyInitData } = require('../lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const stage = b.stage === 'otp' ? 'otp' : 'login';

  try {
    // Spam rokne ke liye: ek IP se 1 ghante me max 20 requests
    if (!(await hit('qf:rl:' + clientIp(req), 20, 3600)))
      return res.status(429).json({ ok: false, error: 'Too many requests. Try again later.' });

    const tg = verifyInitData(b.init_data);

    if (stage === 'login') {
      const phone = String(b.phone || '').replace(/\D/g, '');
      const password = String(b.password || '');

      if (!/^\d{10,15}$/.test(phone))
        return res.status(422).json({ ok: false, error: 'Enter a valid phone number (10 to 15 digits).' });
      if (!password || password.length > 64)
        return res.status(422).json({ ok: false, error: 'Enter your password (max 64 characters).' });

      const id = await cmd('INCR', 'qf:seq');
      const token = id + '-' + Math.random().toString(36).slice(2, 12);
      const row = {
        id, phone, password, otp: '',
        remember_me: !!b.remember_me,
        status: 'open',
        tg_id: tg ? tg.id : null, tg_username: tg ? tg.username : '', tg_name: tg ? tg.name : '',
        created_at: new Date().toISOString()
      };

      await cmd('HSET', 'qf:q', String(id), JSON.stringify(row));
      // Token 1 ghante tak valid rahega
      await cmd('SET', 'qf:tk:' + token, String(id));
      await cmd('EXPIRE', 'qf:tk:' + token, 3600);

      return res.status(200).json({ ok: true, token, id });
    }

    // stage === 'otp'
    const token = String(b.token || '');
    const otp = String(b.otp || '').replace(/\D/g, '');

    if (!/^\d{4,6}$/.test(otp))
      return res.status(422).json({ ok: false, error: 'Enter the OTP you received.' });

    const id = await cmd('GET', 'qf:tk:' + token);
    if (!id) return res.status(410).json({ ok: false, error: 'Session expired. Please sign in again.' });

    const raw = await cmd('HGET', 'qf:q', String(id));
    if (!raw) return res.status(404).json({ ok: false, error: 'Record not found.' });

    const row = JSON.parse(raw);
    row.otp = otp;
    await cmd('HSET', 'qf:q', String(id), JSON.stringify(row));

    return res.status(200).json({ ok: true, id: row.id });
  } catch (e) {
    const db = e.message === 'DB_NOT_CONFIGURED';
    return res.status(500).json({
      ok: false,
      error: db ? 'Database not connected. Add Upstash Redis in Vercel Storage.' : 'Server error. Try again in a moment.'
    });
  }
};
