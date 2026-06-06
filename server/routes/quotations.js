import { Router } from 'express';
import { prisma } from '../index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity, addNotification } from '../lib/helpers.js';

const router = Router();
router.use(authenticate);

// GET /api/quotations
router.get('/', async (req, res) => {
  try {
    const { rfqId, vendorId, status } = req.query;
    let where = {};
    if (rfqId) where.rfqId = rfqId;
    if (vendorId) where.vendorId = vendorId;
    if (status && status !== 'All') where.status = status;

    // Vendors only see their own quotations
    if (req.user.role === 'vendor') {
      const user = await prisma.user.findUnique({ where: { id: req.user.id } });
      if (user?.vendorId) where.vendorId = user.vendorId;
    }

    const quotations = await prisma.quotation.findMany({ where, orderBy: { createdAt: 'desc' } });
    res.json(quotations.map(q => ({ ...q, lineItems: JSON.parse(q.lineItems || '[]') })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/quotations/:id
router.get('/:id', async (req, res) => {
  try {
    const q = await prisma.quotation.findUnique({ where: { id: req.params.id } });
    if (!q) return res.status(404).json({ error: 'Quotation not found' });
    res.json({ ...q, lineItems: JSON.parse(q.lineItems || '[]') });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/quotations — Submit a quotation (vendor)
router.post('/', async (req, res) => {
  try {
    const count = await prisma.quotation.count();
    const ref = 'QT-2024-' + String(count + 1).padStart(4, '0');
    const { lineItems, ...rest } = req.body;
    const q = await prisma.quotation.create({
      data: {
        ...rest, ref,
        lineItems: JSON.stringify(lineItems || []),
        submittedAt: rest.status === 'submitted' ? new Date() : null,
      }
    });
    await logActivity(req.user.id, 'submitted', 'Quotation', ref, q.id, `Submitted quotation ${ref}`, req.ip);
    await addNotification(null, 'quotation', 'New Quotation Received', `Quotation ${ref} submitted`, q.id);
    res.status(201).json({ ...q, lineItems: JSON.parse(q.lineItems) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/quotations/:id
router.put('/:id', async (req, res) => {
  try {
    const { lineItems, ...rest } = req.body;
    const data = { ...rest };
    if (lineItems) data.lineItems = JSON.stringify(lineItems);
    const q = await prisma.quotation.update({ where: { id: req.params.id }, data });
    res.json({ ...q, lineItems: JSON.parse(q.lineItems || '[]') });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/quotations/:id/award — Create approval request
router.post('/:id/award', authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const q = await prisma.quotation.findUnique({ where: { id: req.params.id } });
    if (!q) return res.status(404).json({ error: 'Quotation not found' });

    const { remarks } = req.body;
    const rfq = await prisma.rFQ.findUnique({ where: { id: q.rfqId } });
    const lineItems = JSON.parse(q.lineItems || '[]');
    const rfqLineItems = JSON.parse(rfq?.lineItems || '[]');
    const total = lineItems.reduce((s, li) => {
      const rli = rfqLineItems.find(r => r.id === li.itemId);
      return s + ((rli?.qty || 0) * li.unitPrice * (1 + (li.gstPercent || 0) / 100));
    }, 0);

    const aprCount = await prisma.approval.count();
    const number = 'APR-' + String(aprCount + 1).padStart(4, '0');
    const approval = await prisma.approval.create({
      data: {
        number, type: 'quotation_award', status: 'pending', priority: 'high',
        amount: total, rfqId: q.rfqId, quotationId: q.id, vendorId: q.vendorId,
        requestedBy: req.user.id, remarks: remarks || '',
        approvalSteps: JSON.stringify([{ step: 1, role: 'manager', userId: null, status: 'pending', remarks: '', timestamp: null }]),
      }
    });
    await prisma.quotation.update({ where: { id: q.id }, data: { status: 'under_review' } });
    await logActivity(req.user.id, 'submitted', 'Approval', number, approval.id, `Award request for ${q.ref}`, req.ip);
    await addNotification(null, 'approval', 'Approval Required', `Quotation award ${number} needs review`, approval.id);
    res.status(201).json({ ...approval, approvalSteps: JSON.parse(approval.approvalSteps) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/quotations/:id/reject
router.post('/:id/reject', authorize('admin', 'procurement_officer', 'manager'), async (req, res) => {
  try {
    const q = await prisma.quotation.update({ where: { id: req.params.id }, data: { status: 'rejected' } });
    await logActivity(req.user.id, 'rejected', 'Quotation', q.ref, q.id, `Rejected quotation ${q.ref}`, req.ip);
    res.json({ ...q, lineItems: JSON.parse(q.lineItems || '[]') });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
