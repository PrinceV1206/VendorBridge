import { Router } from 'express';
import { prisma } from '../index.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// Hardcoded dashboard data for models that don't exist in schema
const MONTHLY_SPEND = [
  { month: 'Aug', budget: 2000000, actual: 1850000 },
  { month: 'Sep', budget: 2000000, actual: 2100000 },
  { month: 'Oct', budget: 2500000, actual: 2300000 },
  { month: 'Nov', budget: 2500000, actual: 2450000 },
  { month: 'Dec', budget: 3000000, actual: 2800000 },
  { month: 'Jan', budget: 3000000, actual: 3200000 },
];

const BUDGET_CATEGORIES = [
  { category: 'IT Equipment', budget: 2000000, spent: 1650000, color: '#6366F1' },
  { category: 'Cloud Services', budget: 3000000, spent: 2600000, color: '#3B82F6' },
  { category: 'Office Supplies', budget: 500000, spent: 320000, color: '#10B981' },
  { category: 'Furniture', budget: 800000, spent: 435000, color: '#F59E0B' },
  { category: 'Security', budget: 1000000, spent: 760000, color: '#EF4444' },
];

// GET /api/reports/dashboard — Aggregated dashboard data
router.get('/dashboard', async (req, res) => {
  try {
    const [vendors, rfqs, quotations, approvals, orders, invoices] = await Promise.all([
      prisma.vendor.findMany(),
      prisma.rFQ.findMany(),
      prisma.quotation.findMany(),
      prisma.approval.findMany(),
      prisma.purchaseOrder.findMany(),
      prisma.invoice.findMany(),
    ]);

    const activeVendors = vendors.filter(v => v.status === 'active').length;
    const openRFQs = rfqs.filter(r => r.status === 'open').length;
    const pendingApprovals = approvals.filter(a => a.status === 'pending').length;
    const totalSpend = orders.reduce((s, o) => s + o.amount, 0);

    res.json({
      kpis: { activeVendors, openRFQs, pendingApprovals, totalSpend },
      monthlySpend: MONTHLY_SPEND,
      budgetCategories: BUDGET_CATEGORIES,
      recentOrders: orders.slice(0, 5).map(o => ({ ...o, lineItems: JSON.parse(o.lineItems || '[]') })),
      recentRFQs: rfqs.slice(0, 5).map(r => ({ ...r, lineItems: JSON.parse(r.lineItems || '[]'), vendors: JSON.parse(r.vendors || '[]') })),
      vendors: vendors.map(v => ({ ...v, category: JSON.parse(v.category || '[]') })),
      rfqs: rfqs.map(r => ({ ...r, lineItems: JSON.parse(r.lineItems || '[]'), vendors: JSON.parse(r.vendors || '[]') })),
      quotations: quotations.map(q => ({ ...q, lineItems: JSON.parse(q.lineItems || '[]') })),
      approvals,
      orders: orders.map(o => ({ ...o, lineItems: JSON.parse(o.lineItems || '[]') })),
      invoices: invoices.map(i => ({ ...i, lineItems: i.lineItems ? JSON.parse(i.lineItems) : [] })),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/reports/analytics — Full analytics
router.get('/analytics', async (req, res) => {
  try {
    const [vendors, rfqs, orders, invoices] = await Promise.all([
      prisma.vendor.findMany(),
      prisma.rFQ.findMany(),
      prisma.purchaseOrder.findMany(),
      prisma.invoice.findMany(),
    ]);
    res.json({
      vendors: vendors.map(v => ({ ...v, category: JSON.parse(v.category || '[]') })),
      rfqs: rfqs.map(r => ({ ...r, lineItems: JSON.parse(r.lineItems || '[]'), vendors: JSON.parse(r.vendors || '[]') })),
      orders: orders.map(o => ({ ...o, lineItems: JSON.parse(o.lineItems || '[]') })),
      invoices: invoices.map(i => ({ ...i, lineItems: i.lineItems ? JSON.parse(i.lineItems) : [] })),
      monthlySpend: MONTHLY_SPEND,
      budgetCategories: BUDGET_CATEGORIES,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
