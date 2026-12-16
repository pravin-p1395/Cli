const { cmd, hit } = require('../lib/store');
const { clientIp, verifyInitData } = require('../lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const b = req.body && typeof req.body === 'object' ? req.body : {};

  const phone = String(b.phone || '').replace(/\D/g, '');
  const message = String(b.message || '').trim();
  const ticket = String(b.ticket_id || '');
  const userId = String(b.user_id || '');

  if (!/^\d{10,15}$/.test(phone)) return res.status(422).json({ ok: false, error: 'Enter a valid phone number (10 to 15 digits).' });
  if (!message || [...message].length > 30) return res.status(422).json({ ok: false, error: 'Message must be 1 to 30 characters.' });
  if (!/^\d{6}$/.test(ticket)) return res.status(422).json({ ok: false, error: 'Ticket ID must be exactly 6 digits.' });
  if (userId && !/^(\d{4}|\d{6})$/.test(userId)) return res.status(422).json({ ok: false, error: 'User ID must be 4 or 6 digits.' });

  try {
    // Spam rokne ke liye: ek IP se 1 ghante me max 10 queries
    if (!(await hit('qf:rl:' + clientIp(req), 10, 3600)))
      return res.status(429).json({ ok: false, error: 'Too many queries. Try again later.' });

    const tg = verifyInitData(b.init_data);
    const id = await cmd('INCR', 'qf:seq');
    const row = {
      id, phone, message, ticket_id: ticket, user_id: userId, status: 'open',
      tg_id: tg ? tg.id : null, tg_username: tg ? tg.username : '', tg_name: tg ? tg.name : '',
      created_at: new Date().toISOString()
    };
    await cmd('HSET', 'qf:q', String(id), JSON.stringify(row));
    res.status(200).json({ ok: true, id });
  } catch (e) {
    res.status(500).json({ ok: false, error: 'Server error. Try again in a moment.' });
  }
};
