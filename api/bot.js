const { sendMessage } = require('../lib/telegram');
const { OWNER_ID, getAdmins, isAdmin, addAdmin, removeAdmin } = require('../lib/admins');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(200).json({ ok: true });

  const update = req.body || {};
  const msg = update.message;
  if (!msg || !msg.text) return res.status(200).json({ ok: true });

  const chatId = msg.chat.id;
  const fromId = String(msg.from.id);
  const text = msg.text.trim();

  try {
    if (text === '/start') {
      // TODO: apna /start ka asli message/logic yahan likho
      await sendMessage(chatId, 'Welcome!');
      return res.status(200).json({ ok: true });
    }

    if (text === '/admin' || text.startsWith('/admin ')) {
      if (!(await isAdmin(fromId))) {
        await sendMessage(chatId, 'Aap is command ke liye authorized nahi ho.');
        return res.status(200).json({ ok: true });
      }

      const parts = text.split(/\s+/);
      const sub = parts[1];

      if (!sub || sub === 'list') {
        const admins = await getAdmins();
        const lines = admins.map(a => a === OWNER_ID ? `${a} (owner)` : a);
        await sendMessage(chatId, '<b>Admins:</b>\n' + lines.join('\n'));
      } else if (sub === 'add' && parts[2]) {
        await addAdmin(parts[2]);
        await sendMessage(chatId, `${parts[2]} ko admin add kar diya.`);
      } else if (sub === 'remove' && parts[2]) {
        const removed = await removeAdmin(parts[2]);
        await sendMessage(chatId, removed ? `${parts[2]} ko remove kar diya.` : 'Owner ko remove nahi kar sakte.');
      } else {
        await sendMessage(chatId,
          'Commands:\n' +
          '/admin list\n' +
          '/admin add &lt;telegram_id&gt;\n' +
          '/admin remove &lt;telegram_id&gt;'
        );
      }
      return res.status(200).json({ ok: true });
    }

    // Future commands yahan niche add kar sakte ho
    return res.status(200).json({ ok: true });
  } catch (e) {
    try { await sendMessage(chatId, 'Kuch error aa gaya, dobara try karo.'); } catch (_) {}
    return res.status(200).json({ ok: true });
  }
};
