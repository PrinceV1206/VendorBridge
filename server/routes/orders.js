import { Router } from 'express';
import { prisma } from '../index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity, addNotification } from '../lib/helpers.js';

const router = Router();
router.use(authenticate);

// GET /api/orders
router.get('/', async (req, res) => {
  try {
    const { status, vendorId: queryVendorId } = req.query;
    let where = {};
    const { role, vendorId: userVendorId } = req.user;
    
    if (status && status !== 'All') where.status = status;
    if (queryVendorId) where.vendorId = queryVendorId;
    
    if (role === 'vendor') {
      if (!userVendorId) {
        return res.json([]);
      }
      where.vendorId = userVendorId;
    }
    
    const orders = await prisma.purchaseOrder.findMany({ where, orderBy: { createdAt: 'desc' } });
    res.json(orders.map(o => ({ ...o, lineItems: JSON.parse(o.lineItems || '[]') })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/orders/:id
router.get('/:id', async (req, res) => {
  try {
    const o = await prisma.purchaseOrder.findUnique({ where: { id: req.params.id } });
    if (!o) return res.status(404).json({ error: 'Order not found' });
    res.json({ ...o, lineItems: JSON.parse(o.lineItems || '[]') });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/orders/:id/deliver
router.post('/:id/deliver', authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const o = await prisma.purchaseOrder.update({ where: { id: req.params.id }, data: { status: 'delivered' } });
    await logActivity(req.user.id, 'updated', 'PO', o.number, o.id, `Marked PO ${o.number} as delivered`, req.ip);
    res.json({ ...o, lineItems: JSON.parse(o.lineItems || '[]') });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/orders/:id/acknowledge (vendor)
router.post('/:id/acknowledge', async (req, res) => {
  try {
    const o = await prisma.purchaseOrder.update({ where: { id: req.params.id }, data: { status: 'acknowledged' } });
    await logActivity(req.user.id, 'updated', 'PO', o.number, o.id, `Vendor acknowledged PO ${o.number}`, req.ip);
    res.json({ ...o, lineItems: JSON.parse(o.lineItems || '[]') });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/orders/:id/invoice — Generate invoice from PO
router.post('/:id/invoice', authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const po = await prisma.purchaseOrder.findUnique({ where: { id: req.params.id } });
    if (!po) return res.status(404).json({ error: 'PO not found' });

    const { invoiceDate, dueDate, discount, additionalCharges } = req.body;
    let finalAmount = po.amount;
    if (discount) finalAmount -= discount;
    if (additionalCharges) finalAmount += additionalCharges;

    const invCount = await prisma.invoice.count();
    const invNumber = 'INV-2024-' + String(invCount + 1).padStart(4, '0');

    const invoice = await prisma.invoice.create({
      data: {
        number: invNumber,
        poId: po.id,
        vendorId: po.vendorId,
        status: 'sent',
        invoiceDate: invoiceDate || new Date().toISOString().slice(0, 10),
        dueDate: dueDate || null,
        amount: finalAmount,
        lineItems: po.lineItems,
      }
    });

    await logActivity(req.user.id, 'generated', 'Invoice', invNumber, invoice.id, `Generated invoice ${invNumber} from PO ${po.number}`, req.ip);
    await addNotification(null, 'invoice', 'Invoice Generated', `Invoice ${invNumber} generated from ${po.number}`, invoice.id);

    res.status(201).json({ ...invoice, lineItems: JSON.parse(invoice.lineItems || '[]') });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/orders/export/csv
router.get('/export/csv', async (req, res) => {
  try {
    const orders = await prisma.purchaseOrder.findMany();
    const header = 'PO Number,Vendor ID,Status,Amount,Delivery Date,Created At\n';
    const rows = orders.map(o => `${o.number},${o.vendorId},${o.status},${o.amount},${o.deliveryDate || ''},${o.createdAt.toISOString()}`).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="purchase_orders.csv"');
    res.send(header + rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
