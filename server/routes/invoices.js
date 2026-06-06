import { Router } from 'express';
import { prisma } from '../index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity } from '../lib/helpers.js';
import nodemailer from 'nodemailer';

const router = Router();
router.use(authenticate);

// GET /api/invoices
router.get('/', async (req, res) => {
  try {
    const { status, vendorId } = req.query;
    let where = {};
    if (status && status !== 'All') where.status = status;
    if (vendorId) where.vendorId = vendorId;
    if (req.user.role === 'vendor') {
      const user = await prisma.user.findUnique({ where: { id: req.user.id } });
      if (user?.vendorId) where.vendorId = user.vendorId;
    }
    const invoices = await prisma.invoice.findMany({ where, orderBy: { createdAt: 'desc' } });
    // Auto-detect overdue
    const now = new Date();
    const result = invoices.map(i => {
      let status = i.status;
      if (i.dueDate && new Date(i.dueDate) < now && i.status === 'sent') status = 'overdue';
      return { ...i, status, lineItems: i.lineItems ? JSON.parse(i.lineItems) : [] };
    });
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/invoices/:id
router.get('/:id', async (req, res) => {
  try {
    const i = await prisma.invoice.findUnique({ where: { id: req.params.id } });
    if (!i) return res.status(404).json({ error: 'Invoice not found' });
    let status = i.status;
    if (i.dueDate && new Date(i.dueDate) < new Date() && i.status === 'sent') status = 'overdue';
    res.json({ ...i, status, lineItems: i.lineItems ? JSON.parse(i.lineItems) : [] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/invoices/:id/pay
router.post('/:id/pay', authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const i = await prisma.invoice.update({
      where: { id: req.params.id },
      data: { status: 'paid', paidAt: new Date() }
    });
    await logActivity(req.user.id, 'updated', 'Invoice', i.number, i.id, `Marked invoice ${i.number} as paid`, req.ip);
    res.json({ ...i, lineItems: i.lineItems ? JSON.parse(i.lineItems) : [] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/invoices/:id/send-email — Real email via Nodemailer
router.post('/:id/send-email', authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const invoice = await prisma.invoice.findUnique({ where: { id: req.params.id } });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const { to, subject, message } = req.body;
    if (!to) return res.status(400).json({ error: 'Recipient email required' });

    // Create transporter — uses Ethereal (free test SMTP) by default
    // In production, replace with real SMTP (Gmail, SendGrid, etc.)
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || testAccount.smtp.host,
      port: process.env.SMTP_PORT || testAccount.smtp.port,
      secure: process.env.SMTP_SECURE === 'true' || testAccount.smtp.secure,
      auth: {
        user: process.env.SMTP_USER || testAccount.user,
        pass: process.env.SMTP_PASS || testAccount.pass,
      },
    });

    const info = await transporter.sendMail({
      from: `"VendorBridge" <${process.env.SMTP_FROM || testAccount.user}>`,
      to,
      subject: subject || `Invoice ${invoice.number} from VendorBridge Corp`,
      text: message || `Please find attached Invoice ${invoice.number} for ₹${invoice.amount.toLocaleString('en-IN')}.\n\nDue Date: ${invoice.dueDate || 'N/A'}\n\nThank you for your business.\n\nBest regards,\nVendorBridge Corp`,
      html: `<h2>Invoice ${invoice.number}</h2><p>Amount: <strong>₹${invoice.amount.toLocaleString('en-IN')}</strong></p><p>Due Date: ${invoice.dueDate || 'N/A'}</p><p>${message || 'Please find the invoice details above.'}</p><hr><p><small>Sent via VendorBridge</small></p>`,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    await logActivity(req.user.id, 'sent_email', 'Invoice', invoice.number, invoice.id, `Sent invoice ${invoice.number} to ${to}`, req.ip);

    res.json({
      success: true,
      messageId: info.messageId,
      previewUrl: previewUrl || null, // Ethereal preview URL for testing
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/invoices/export/csv
router.get('/export/csv', async (req, res) => {
  try {
    const invoices = await prisma.invoice.findMany();
    const header = 'Invoice #,PO ID,Vendor ID,Status,Amount,Invoice Date,Due Date\n';
    const rows = invoices.map(i => `${i.number},${i.poId || ''},${i.vendorId},${i.status},${i.amount},${i.invoiceDate || ''},${i.dueDate || ''}`).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="invoices.csv"');
    res.send(header + rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
