const { cmd } = require('./store');

// Owner hamesha admin rahega, isse remove nahi kiya ja sakta
const OWNER_ID = '6622288988';
const ADMINS_KEY = 'qf:admins';

async function getAdmins() {
  const list = (await cmd('SMEMBERS', ADMINS_KEY)) || [];
  const set = new Set(list.map(String));
  set.add(OWNER_ID);
  return Array.from(set);
}

async function isAdmin(id) {
  const admins = await getAdmins();
  return admins.includes(String(id));
}

async function addAdmin(id) {
  await cmd('SADD', ADMINS_KEY, String(id));
}

async function removeAdmin(id) {
  if (String(id) === OWNER_ID) return false;
  await cmd('SREM', ADMINS_KEY, String(id));
  return true;
}

module.exports = { OWNER_ID, getAdmins, isAdmin, addAdmin, removeAdmin };
