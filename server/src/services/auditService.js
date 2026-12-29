const prisma = require('../config/prisma');

async function logAdminActivity({ adminId, action, entityType, entityId = null, details = null, req = null }) {
  try {
    const ipAddress = req
      ? String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').slice(0, 100)
      : '';
    await prisma.adminActivityLog.create({
      data: {
        adminId: adminId || null,
        action,
        entityType,
        entityId: entityId ? String(entityId) : null,
        details: details || undefined,
        ipAddress,
      },
    });
  } catch (err) {
    console.error('[AUDIT LOG ERROR]', err.message);
  }
}

module.exports = { logAdminActivity };
