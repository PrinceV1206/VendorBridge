import { Router } from 'express';
import { prisma } from '../index.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// GET /api/settings
router.get('/', async (req, res) => {
  try {
    let settings = await prisma.orgSettings.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await prisma.orgSettings.create({ data: { id: 'default' } });
    }
    res.json({ ...settings, address: settings.address ? JSON.parse(settings.address) : {} });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/settings
router.put('/', authorize('admin'), async (req, res) => {
  try {
    const { address, ...rest } = req.body;
    const data = { ...rest };
    if (address) data.address = JSON.stringify(address);
    const settings = await prisma.orgSettings.upsert({
      where: { id: 'default' },
      update: data,
      create: { id: 'default', ...data },
    });
    res.json({ ...settings, address: settings.address ? JSON.parse(settings.address) : {} });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/settings/profile
router.put('/profile', async (req, res) => {
  try {
    const { name, phone, jobTitle } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { name, phone, jobTitle },
    });
    const { password: _, ...safe } = user;
    res.json(safe);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/settings/users
router.get('/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({ select: { id: true, name: true, email: true, role: true, phone: true, jobTitle: true, department: true, company: true } });
    res.json(users);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
