import { prisma } from '../index.js';

export async function logActivity(userId, action, module, entityName, entityId, description, ipAddress) {
  try {
    await prisma.activity.create({
      data: { userId, action, module, entityName, entityId, description, ipAddress: ipAddress || '127.0.0.1' }
    });
  } catch (err) {
    console.error('Failed to log activity:', err.message);
  }
}

export async function addNotification(userId, type, title, description, entityId) {
  try {
    await prisma.notification.create({
      data: { userId, type, title, description, entityId }
    });
  } catch (err) {
    console.error('Failed to add notification:', err.message);
  }
}
