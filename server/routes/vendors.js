import { Router } from 'express';
import { prisma } from '../index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity } from '../lib/helpers.js';

const router = Router();
router.use(authenticate);

// GET /api/vendors
router.get('/', async (req, res) => {
  try {
    const { search, status, category } = req.query;
    let where = {};
    if (status && status !== 'All') where.status = status;
    if (search) where.OR = [
      { name: { contains: search } },
      { code: { contains: search } },
      { email: { contains: search } },
    ];
    const vendors = await prisma.vendor.findMany({ where, orderBy: { createdAt: 'desc' } });
    const parsed = vendors.map(v => ({ ...v, category: JSON.parse(v.category || '[]'), address: JSON.parse(v.address || '{}'), tags: JSON.parse(v.tags || '[]') }));
    res.json(parsed);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/vendors/:id
router.get('/:id', async (req, res) => {
  try {
    const vendor = await prisma.vendor.findUnique({ where: { id: req.params.id } });
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
    res.json({ ...vendor, category: JSON.parse(vendor.category || '[]'), address: JSON.parse(vendor.address || '{}'), tags: JSON.parse(vendor.tags || '[]') });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/vendors
router.post('/', authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const count = await prisma.vendor.count();
    const code = 'VND-' + String(count + 1).padStart(4, '0');
    const { category, address, tags, ...rest } = req.body;
    const vendor = await prisma.vendor.create({
      data: { ...rest, code, category: JSON.stringify(category || []), address: JSON.stringify(address || {}), tags: JSON.stringify(tags || []) }
    });
    await logActivity(req.user.id, 'created', 'Vendor', vendor.name, vendor.id, `Added vendor ${vendor.name}`, req.ip);
    res.status(201).json({ ...vendor, category: JSON.parse(vendor.category), address: JSON.parse(vendor.address), tags: JSON.parse(vendor.tags) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/vendors/:id
router.put('/:id', authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const { category, address, tags, ...rest } = req.body;
    const data = { ...rest };
    if (category) data.category = JSON.stringify(category);
    if (address) data.address = JSON.stringify(address);
    if (tags) data.tags = JSON.stringify(tags);
    const vendor = await prisma.vendor.update({ where: { id: req.params.id }, data });
    await logActivity(req.user.id, 'updated', 'Vendor', vendor.name, vendor.id, `Updated vendor ${vendor.name}`, req.ip);
    res.json({ ...vendor, category: JSON.parse(vendor.category), address: JSON.parse(vendor.address), tags: JSON.parse(vendor.tags) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/vendors/:id
router.delete('/:id', authorize('admin'), async (req, res) => {
  try {
    const vendor = await prisma.vendor.delete({ where: { id: req.params.id } });
    await logActivity(req.user.id, 'deleted', 'Vendor', vendor.name, vendor.id, `Deleted vendor ${vendor.name}`, req.ip);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/vendors/export/csv
router.get('/export/csv', async (req, res) => {
  try {
    const vendors = await prisma.vendor.findMany();
    const header = 'Code,Name,Categories,Status,Rating,Contact,Email,Phone,GST,Total Spend\n';
    const rows = vendors.map(v => `${v.code},${v.name},"${JSON.parse(v.categories || '[]').join('; ')}",${v.status},${v.rating},${v.contactPerson || ''},${v.email},${v.phone},${v.gst || ''},${v.totalSpend}`).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="vendors.csv"');
    res.send(header + rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
