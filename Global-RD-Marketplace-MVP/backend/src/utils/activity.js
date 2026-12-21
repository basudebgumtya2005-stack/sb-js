const Activity = require('../models/Activity');
async function logActivity(userId, type, message) {
  try { await Activity.create({ userId, type, message }); } catch (e) { console.warn('Activity log:', e.message); }
}
module.exports = { logActivity };
