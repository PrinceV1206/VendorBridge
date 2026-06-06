import { Router } from 'express';
import { prisma } from '../index.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// GET /api/activities
router.get('/', async (req, res) => {
  try {
    const { module, limit } = req.query;
    let where = {};
    if (module && module !== 'All') where.module = module;
    const activities = await prisma.activity.findMany({
      where, orderBy: { timestamp: 'desc' }, take: parseInt(limit) || 50,
    });
    res.json(activities);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/activities/export/csv
router.get('/export/csv', async (req, res) => {
  try {
    const activities = await prisma.activity.findMany({ orderBy: { timestamp: 'desc' } });
    const header = 'Timestamp,User,Action,Module,Entity,Description,IP Address\n';
    const rows = activities.map(a => `${a.timestamp.toISOString()},${a.userId || ''},${a.action},${a.module},${a.entityName || ''},${a.description || ''},${a.ipAddress || ''}`).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="activity_logs.csv"');
    res.send(header + rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
