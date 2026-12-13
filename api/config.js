const { getSettings } = require('../lib/store');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const s = await getSettings();
    res.status(200).json({ store_name: s.store_name, tagline: s.tagline, logo: s.logo });
  } catch (e) {
    res.status(200).json({ store_name: 'My Store', tagline: 'SECURE', logo: '', db_error: true });
  }
};
