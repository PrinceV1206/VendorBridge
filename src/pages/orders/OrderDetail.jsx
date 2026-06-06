import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Printer, FileText, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [vendor, setVendor] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({ invoiceDate: new Date().toISOString().split('T')[0], dueDate: '' });

  useEffect(() => {
    api.get(`/orders/${id}`)
      .then(o => {
        setOrder(o);
        return Promise.all([
          api.get(`/vendors/${o.vendorId}`),
          api.get('/settings/users')
        ]);
      })
      .then(([v, u]) => { setVendor(v); setUsers(u); })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;
  if (!order) return <div className="text-center py-20 text-gray-400">Order not found</div>;

  const creator = users.find(u => u.id === order.createdBy);

  const handleMarkDelivered = async () => {
    try {
      await api.post(`/orders/${id}/deliver`);
      toast.success('Marked as delivered');
      setOrder(prev => ({ ...prev, status: 'delivered' }));
    } catch (err) { toast.error(err.message); }
  };

  const handleGenerateInvoice = async () => {
    try {
      if (!invoiceForm.dueDate) { toast.error('Due date is required'); return; }
      await api.post(`/orders/${id}/invoice`, invoiceForm);
      toast.success('Invoice generated successfully!');
      setShowInvoiceModal(false);
      navigate('/invoices');
    } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="page-enter space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <Link to="/orders" className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 transition-colors"><ArrowLeft className="w-4 h-4" /> Back to Orders</Link>
        <div className="flex gap-2">
          <button onClick={() => toast.success('PDF downloaded!')} className="btn-secondary"><Download className="w-4 h-4" /> PDF</button>
          <button onClick={() => window.print()} className="btn-secondary"><Printer className="w-4 h-4" /> Print</button>
          {order.status === 'issued' && <button onClick={handleMarkDelivered} className="btn-primary"><CheckCircle className="w-4 h-4" /> Mark Delivered</button>}
          {order.status === 'delivered' && <button onClick={() => setShowInvoiceModal(true)} className="btn-primary" style={{ background: 'linear-gradient(135deg, #10B981, #059669)', boxShadow: '0 0 0 1px rgba(16,185,129,0.5), 0 2px 8px rgba(16,185,129,0.3)' }}><FileText className="w-4 h-4" /> Generate Invoice</button>}
          <Link to={`/invoices`} className="btn-secondary"><FileText className="w-4 h-4" /> Invoices</Link>
        </div>
      </div>

      {/* PO Document - Paper Style */}
      <div className="bg-[#FFFFFF] rounded-2xl overflow-hidden max-w-[900px] mx-auto shadow-[0_20px_80px_rgba(0,0,0,0.8)] print:shadow-none print:m-0 text-[#111827]">
        {/* Header Stripe */}
        <div className="h-4 w-full bg-gradient-accent"></div>
        
        <div className="p-10 sm:p-14">
          <div className="flex justify-between items-start mb-10">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-1" style={{ fontFamily: 'Plus Jakarta Sans', letterSpacing: '-0.02em' }}>VendorBridge Corp</h2>
              <p className="text-[13px] text-gray-600">123 Business Park, Mumbai 400001</p>
              <p className="text-[13px] text-gray-600 font-medium mt-1">GST: 27AAACV1234A1Z5</p>
            </div>
            <div className="text-right">
              <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-indigo-600 leading-none" style={{ fontFamily: 'Plus Jakarta Sans' }}>PURCHASE ORDER</h1>
              <p className="font-mono text-xl text-gray-800 mt-3 font-semibold">{order.number}</p>
              <p className="text-sm text-gray-500 mt-1">{order.createdAt ? format(new Date(order.createdAt), 'MMMM d, yyyy') : ''}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mb-10">
            <div className="border border-gray-200 rounded-xl p-5 bg-gray-50/50">
              <h3 className="text-[11px] uppercase tracking-[0.06em] text-gray-500 font-bold mb-3" style={{ fontFamily: 'Inter' }}>Vendor</h3>
              <p className="font-bold text-[15px] text-gray-900 mb-1">{vendor?.name}</p>
              <p className="text-[13px] text-gray-600">{vendor?.contactPerson}</p>
              <p className="text-[13px] text-gray-600">{vendor?.email}</p>
              <p className="text-[13px] text-gray-600">{vendor?.phone}</p>
              {vendor?.gst && <p className="text-[12px] text-gray-600 font-mono mt-2 pt-2 border-t border-gray-200">GST: {vendor.gst}</p>}
            </div>
            <div className="border border-gray-200 rounded-xl p-5 bg-gray-50/50">
              <h3 className="text-[11px] uppercase tracking-[0.06em] text-gray-500 font-bold mb-3" style={{ fontFamily: 'Inter' }}>Bill To</h3>
              <p className="font-bold text-[15px] text-gray-900 mb-1">VendorBridge Corp</p>
              <p className="text-[13px] text-gray-600">Procurement Department</p>
              <p className="text-[13px] text-gray-600">123 Business Park, Mumbai 400001</p>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 overflow-hidden mb-8">
            <table className="w-full text-[13px] text-left">
              <thead className="bg-gray-100 text-gray-600">
                <tr>
                  <th className="py-3 px-4 font-semibold border-b border-gray-200">#</th>
                  <th className="py-3 px-4 font-semibold border-b border-gray-200">Description</th>
                  <th className="py-3 px-4 font-semibold border-b border-gray-200">HSN</th>
                  <th className="py-3 px-4 font-semibold border-b border-gray-200 text-right">Qty</th>
                  <th className="py-3 px-4 font-semibold border-b border-gray-200 text-right">Unit Price</th>
                  <th className="py-3 px-4 font-semibold border-b border-gray-200 text-right">GST%</th>
                  <th className="py-3 px-4 font-semibold border-b border-gray-200 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {order.lineItems?.map((li, i) => {
                  const total = li.qty * li.unitPrice * (1 + (li.gstPercent || 18) / 100);
                  return (
                    <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 px-4 text-gray-500">{i+1}</td>
                      <td className="py-3 px-4 font-medium text-gray-900">{li.name}</td>
                      <td className="py-3 px-4 text-gray-500 font-mono text-xs">{li.hsn || '-'}</td>
                      <td className="py-3 px-4 text-right text-gray-700">{li.qty} {li.unit}</td>
                      <td className="py-3 px-4 text-right text-gray-700">{fmt(li.unitPrice)}</td>
                      <td className="py-3 px-4 text-right text-gray-500">{li.gstPercent || 18}%</td>
                      <td className="py-3 px-4 text-right font-semibold text-gray-900">{fmt(total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end mb-10">
            <div className="w-[300px] border border-gray-200 rounded-xl p-5 bg-gray-50/50 space-y-3 text-[14px]">
              <div className="flex justify-between text-gray-600"><span>Subtotal</span><span className="font-medium text-gray-900">{fmt(order.lineItems?.reduce((s, l) => s + l.qty * l.unitPrice, 0) || 0)}</span></div>
              <div className="flex justify-between text-gray-600"><span>GST</span><span className="font-medium text-gray-900">{fmt(order.lineItems?.reduce((s, l) => s + l.qty * l.unitPrice * (l.gstPercent || 18) / 100, 0) || 0)}</span></div>
              <div className="border-t border-gray-200 pt-3 mt-3 flex justify-between items-center">
                <span className="text-[16px] font-bold text-gray-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>Grand Total</span>
                <span className="text-xl font-bold text-indigo-600" style={{ fontFamily: 'Plus Jakarta Sans' }}>{fmt(order.amount)}</span>
              </div>
            </div>
          </div>

          {order.terms && (
            <div className="mb-10 p-5 bg-gray-50 rounded-xl border border-gray-100">
              <h4 className="text-[11px] uppercase tracking-[0.06em] text-gray-500 font-bold mb-2">Terms & Conditions</h4>
              <p className="text-[13px] text-gray-600 whitespace-pre-wrap leading-relaxed">{order.terms}</p>
            </div>
          )}

          <div className="flex justify-between items-end mt-12 pt-8 border-t border-gray-200">
            <div>
              <p className="text-[12px] text-gray-500 uppercase tracking-wider font-semibold mb-1">Authorized by</p>
              <p className="text-[15px] font-bold text-gray-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>{creator?.name || 'Admin'}</p>
              <p className="text-[13px] text-gray-500 mt-0.5">{order.createdAt ? format(new Date(order.createdAt), 'MMM d, yyyy') : ''}</p>
            </div>
            <p className="text-[12px] text-gray-400 font-medium">Generated by VendorBridge</p>
          </div>
        </div>
      </div>

      {showInvoiceModal && (
        <div className="modal-overlay" onClick={() => setShowInvoiceModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="text-lg font-bold text-gray-50">Generate Invoice</h3>
            </div>
            <div className="modal-body space-y-4">
              <div>
                <label className="text-[13px] font-medium text-gray-300 mb-1.5 block">Invoice Date</label>
                <input type="date" className="input" value={invoiceForm.invoiceDate} onChange={e => setInvoiceForm(f => ({ ...f, invoiceDate: e.target.value }))} />
              </div>
              <div>
                <label className="text-[13px] font-medium text-gray-300 mb-1.5 block">Due Date</label>
                <input type="date" className="input" value={invoiceForm.dueDate} onChange={e => setInvoiceForm(f => ({ ...f, dueDate: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowInvoiceModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleGenerateInvoice} className="btn-primary" style={{ background: 'linear-gradient(135deg, #10B981, #059669)', boxShadow: '0 0 0 1px rgba(16,185,129,0.5), 0 2px 8px rgba(16,185,129,0.3)' }}>Generate Invoice</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
