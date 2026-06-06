import { Router } from 'express';
import { prisma } from '../index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity, addNotification } from '../lib/helpers.js';

const router = Router();
router.use(authenticate);

// GET /api/rfqs
router.get('/', async (req, res) => {
  try {
    const { search, status } = req.query;
    let where = {};
    const { role, vendorId } = req.user;
    if (status && status !== 'All') where.status = status;
    if (search) where.OR = [{ title: { contains: search } }, { number: { contains: search } }];

    let rfqs = await prisma.rFQ.findMany({ where, orderBy: { createdAt: 'desc' } });

    if (role === 'vendor') {
      if (!vendorId) return res.json([]);
      rfqs = rfqs.filter(r => {
        const vendors = JSON.parse(r.vendors || '[]');
        return vendors.includes(vendorId);
      });
    }

    res.json(rfqs.map(r => ({ ...r, lineItems: JSON.parse(r.lineItems || '[]'), vendors: JSON.parse(r.vendors || '[]') })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/rfqs/:id
router.get('/:id', async (req, res) => {
  try {
    const rfq = await prisma.rFQ.findUnique({ where: { id: req.params.id } });
    if (!rfq) return res.status(404).json({ error: 'RFQ not found' });
    res.json({ ...rfq, lineItems: JSON.parse(rfq.lineItems || '[]'), vendors: JSON.parse(rfq.vendors || '[]') });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/rfqs
router.post('/', authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const count = await prisma.rFQ.count();
    const number = 'RFQ-2024-' + String(count + 1).padStart(4, '0');
    const { lineItems, vendors, submissionDeadline, deliveryDate, ...rest } = req.body;
    const rfq = await prisma.rFQ.create({
      data: {
        ...rest, number, createdBy: req.user.id,
        lineItems: JSON.stringify(lineItems || []),
        vendors: JSON.stringify(vendors || []),
        submissionDeadline: submissionDeadline ? new Date(submissionDeadline) : null,
        deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
      }
    });
    await logActivity(req.user.id, 'created', 'RFQ', number, rfq.id, `Created RFQ: ${rest.title}`, req.ip);
    res.status(201).json({ ...rfq, lineItems: JSON.parse(rfq.lineItems), vendors: JSON.parse(rfq.vendors) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/rfqs/:id
router.put('/:id', authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const { lineItems, vendors, submissionDeadline, deliveryDate, ...rest } = req.body;
    const data = { ...rest };
    if (lineItems) data.lineItems = JSON.stringify(lineItems);
    if (vendors) data.vendors = JSON.stringify(vendors);
    if (submissionDeadline) data.submissionDeadline = new Date(submissionDeadline);
    if (deliveryDate) data.deliveryDate = new Date(deliveryDate);
    const rfq = await prisma.rFQ.update({ where: { id: req.params.id }, data });
    await logActivity(req.user.id, 'updated', 'RFQ', rfq.number, rfq.id, `Updated RFQ ${rfq.number}`, req.ip);
    res.json({ ...rfq, lineItems: JSON.parse(rfq.lineItems), vendors: JSON.parse(rfq.vendors) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
