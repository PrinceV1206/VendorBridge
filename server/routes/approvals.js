import { Router } from 'express';
import { prisma } from '../index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity, addNotification } from '../lib/helpers.js';

const router = Router();
router.use(authenticate);
router.use(authorize('admin', 'manager'));

// GET /api/approvals
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    let where = {};
    if (status && status !== 'All') where.status = status;
    const approvals = await prisma.approval.findMany({ where, orderBy: { createdAt: 'desc' } });
    res.json(approvals.map(a => ({ ...a, approvalSteps: JSON.parse(a.approvalSteps || '[]') })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/approvals/:id
router.get('/:id', async (req, res) => {
  try {
    const a = await prisma.approval.findUnique({ where: { id: req.params.id } });
    if (!a) return res.status(404).json({ error: 'Approval not found' });
    res.json({ ...a, approvalSteps: JSON.parse(a.approvalSteps || '[]') });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/approvals/:id/approve — THE CRITICAL WORKFLOW
router.post('/:id/approve', async (req, res) => {
  try {
    const { remarks } = req.body;
    const approval = await prisma.approval.findUnique({ where: { id: req.params.id } });
    if (!approval) return res.status(404).json({ error: 'Approval not found' });
    if (approval.status !== 'pending') return res.status(400).json({ error: 'Already processed' });

    // Update approval steps
    const steps = JSON.parse(approval.approvalSteps || '[]');
    steps.push({ step: steps.length + 1, role: req.user.role, userId: req.user.id, status: 'approved', remarks: remarks || '', timestamp: new Date().toISOString() });

    await prisma.approval.update({
      where: { id: req.params.id },
      data: { status: 'approved', approvalSteps: JSON.stringify(steps) }
    });

    await logActivity(req.user.id, 'approved', 'Approval', approval.number, approval.id, `Approved ${approval.number}`, req.ip);

    // === AUTO-GENERATE PURCHASE ORDER if quotation_award ===
    let generatedPO = null;
    if (approval.type === 'quotation_award' && approval.quotationId) {
      const quotation = await prisma.quotation.findUnique({ where: { id: approval.quotationId } });
      const rfq = approval.rfqId ? await prisma.rFQ.findUnique({ where: { id: approval.rfqId } }) : null;

      if (quotation) {
        // Update quotation status → awarded
        await prisma.quotation.update({ where: { id: quotation.id }, data: { status: 'awarded' } });

        // Update RFQ status → awarded
        if (rfq) {
          await prisma.rFQ.update({ where: { id: rfq.id }, data: { status: 'awarded' } });
        }

        // Reject all other quotations for this RFQ
        if (rfq) {
          await prisma.quotation.updateMany({
            where: { rfqId: rfq.id, id: { not: quotation.id }, status: { in: ['submitted', 'under_review'] } },
            data: { status: 'rejected' }
          });
        }

        // Build PO line items from quotation + RFQ
        const qtLineItems = JSON.parse(quotation.lineItems || '[]');
        const rfqLineItems = JSON.parse(rfq?.lineItems || '[]');
        const poLineItems = qtLineItems.map(qli => {
          const rli = rfqLineItems.find(r => r.id === qli.itemId);
          return {
            name: rli?.name || 'Item',
            description: rli?.description || '',
            qty: rli?.qty || 0,
            unit: rli?.unit || 'Pcs',
            unitPrice: qli.unitPrice,
            gstPercent: qli.gstPercent || 18,
            hsn: rli?.hsn || '',
          };
        });

        const poCount = await prisma.purchaseOrder.count();
        const poNumber = 'PO-2024-' + String(poCount + 1).padStart(4, '0');

        generatedPO = await prisma.purchaseOrder.create({
          data: {
            number: poNumber,
            rfqId: rfq?.id || null,
            rfqNumber: rfq?.number || null,
            quotationId: quotation.id,
            vendorId: quotation.vendorId,
            status: 'issued',
            issueDate: new Date(),
            deliveryDate: quotation.deliveryTimeline || null,
            amount: approval.amount,
            terms: rfq?.terms || '',
            notes: '',
            lineItems: JSON.stringify(poLineItems),
            createdBy: req.user.id,
          }
        });

        // Update vendor stats
        const vendor = await prisma.vendor.findUnique({ where: { id: quotation.vendorId } });
        if (vendor) {
          await prisma.vendor.update({
            where: { id: vendor.id },
            data: { totalPOs: vendor.totalPOs + 1, totalSpend: vendor.totalSpend + approval.amount }
          });
        }

        await logActivity(req.user.id, 'created', 'PO', poNumber, generatedPO.id, `Auto-generated PO ${poNumber} from approval`, req.ip);
        await addNotification(approval.requestedBy, 'po_created', 'Purchase Order Generated', `PO ${poNumber} created from approved quotation`, generatedPO.id);
      }
    }

    await addNotification(approval.requestedBy, 'approved', 'Approval Approved', `${approval.number} has been approved`, approval.id);

    res.json({
      success: true,
      approval: { ...approval, status: 'approved', approvalSteps: steps },
      generatedPO: generatedPO ? { ...generatedPO, lineItems: JSON.parse(generatedPO.lineItems) } : null,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/approvals/:id/reject
router.post('/:id/reject', async (req, res) => {
  try {
    const { remarks } = req.body;
    const approval = await prisma.approval.findUnique({ where: { id: req.params.id } });
    if (!approval) return res.status(404).json({ error: 'Approval not found' });

    const steps = JSON.parse(approval.approvalSteps || '[]');
    steps.push({ step: steps.length + 1, role: req.user.role, userId: req.user.id, status: 'rejected', remarks: remarks || '', timestamp: new Date().toISOString() });

    await prisma.approval.update({
      where: { id: req.params.id },
      data: { status: 'rejected', approvalSteps: JSON.stringify(steps) }
    });

    // Revert quotation status if quotation_award
    if (approval.quotationId) {
      await prisma.quotation.update({ where: { id: approval.quotationId }, data: { status: 'submitted' } });
    }

    await logActivity(req.user.id, 'rejected', 'Approval', approval.number, approval.id, `Rejected ${approval.number}`, req.ip);
    await addNotification(approval.requestedBy, 'rejected', 'Approval Rejected', `${approval.number} has been rejected`, approval.id);

    res.json({ success: true, approval: { ...approval, status: 'rejected', approvalSteps: steps } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
