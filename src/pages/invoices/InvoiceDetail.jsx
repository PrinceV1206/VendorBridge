import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Mail, CheckCircle, Send } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');

export default function InvoiceDetail() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [vendor, setVendor] = useState(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEmail, setShowEmail] = useState(false);
  const [emailForm, setEmailForm] = useState({ to: '', subject: '', message: '' });

  useEffect(() => {
    api.get(`/invoices/${id}`)
      .then(i => {
        setInvoice(i);
        setEmailForm(prev => ({ ...prev, subject: `Invoice ${i.number}` }));
        return Promise.all([
          api.get(`/vendors/${i.vendorId}`),
          api.get(`/orders/${i.poId}`)
        ]);
      })
      .then(([v, o]) => { 
        setVendor(v); 
        setOrder(o); 
        setEmailForm(prev => ({ ...prev, to: v.email }));
      })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleMarkPaid = async () => {
    try {
      await api.post(`/invoices/${id}/pay`);
      toast.success('Invoice marked as paid');
      setInvoice(prev => ({ ...prev, status: 'paid' }));
    } catch (err) { toast.error(err.message); }
  };

  const handleSendEmail = async () => {
    try {
      const res = await api.post(`/invoices/${id}/send-email`, emailForm);
      toast.success('Invoice sent! Check Ethereal Mail preview.');
      if (res.previewUrl) {
        window.open(res.previewUrl, '_blank');
      }
      setShowEmail(false);
    } catch (err) { toast.error(err.message); }
  };

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;
  if (!invoice) return <div className="text-center py-20 text-gray-400">Invoice not found</div>;

  return (
    <div className="page-enter space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <Link to="/invoices" className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 transition-colors"><ArrowLeft className="w-4 h-4" /> Back to Invoices</Link>
        <div className="flex gap-2">
          <button onClick={() => window.open(`http://localhost:3001/uploads/${invoice.filePath}`, '_blank')} className="btn-secondary"><Download className="w-4 h-4" /> Download Original</button>
          <button onClick={() => setShowEmail(true)} className="btn-secondary"><Mail className="w-4 h-4" /> Email via Nodemailer</button>
          {invoice.status !== 'paid' && <button onClick={handleMarkPaid} className="btn-primary" style={{ background: 'linear-gradient(135deg, #10B981, #059669)', boxShadow: '0 0 0 1px rgba(16,185,129,0.5), 0 2px 8px rgba(16,185,129,0.3)' }}><CheckCircle className="w-4 h-4" /> Mark Paid</button>}
        </div>
      </div>

      <div className="bg-[#FFFFFF] rounded-2xl overflow-hidden max-w-[900px] mx-auto shadow-[0_20px_80px_rgba(0,0,0,0.8)] print:shadow-none print:m-0 text-[#111827]">
        {/* Header Stripe */}
        <div className="h-4 w-full bg-gradient-accent"></div>
        
        <div className="p-10 sm:p-14">
          <div className="flex justify-between items-start mb-10">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-1" style={{ fontFamily: 'Plus Jakarta Sans', letterSpacing: '-0.02em' }}>VendorBridge Corp</h2>
              <p className="text-[13px] text-gray-600">123 Business Park, Mumbai 400001</p>
            </div>
            <div className="text-right">
              <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-indigo-600 leading-none" style={{ fontFamily: 'Plus Jakarta Sans' }}>INVOICE</h1>
              <p className="font-mono text-xl text-gray-800 mt-3 font-semibold">{invoice.number}</p>
              <p className="text-sm text-gray-500 mt-1">{invoice.invoiceDate}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mb-8">
            <div className="border border-gray-200 rounded-xl p-5 bg-gray-50/50">
              <h3 className="text-[11px] uppercase tracking-[0.06em] text-gray-500 font-bold mb-3" style={{ fontFamily: 'Inter' }}>From</h3>
              <p className="font-bold text-[15px] text-gray-900 mb-1">{vendor?.name}</p>
              <p className="text-[13px] text-gray-600">{vendor?.email}</p>
              {vendor?.gst && <p className="text-[12px] text-gray-600 font-mono mt-2 pt-2 border-t border-gray-200">GST: {vendor.gst}</p>}
            </div>
            <div className="border border-gray-200 rounded-xl p-5 bg-gray-50/50">
              <h3 className="text-[11px] uppercase tracking-[0.06em] text-gray-500 font-bold mb-3" style={{ fontFamily: 'Inter' }}>Bill To</h3>
              <p className="font-bold text-[15px] text-gray-900 mb-1">VendorBridge Corp</p>
              <p className="text-[13px] text-gray-600">Procurement Department, Mumbai</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="border border-gray-200 rounded-lg p-3 bg-gray-50/50">
              <p className="text-[11px] text-gray-500 uppercase font-semibold">PO Reference</p>
              <p className="text-[14px] font-mono text-gray-900 font-medium mt-1">{order?.number || '-'}</p>
            </div>
            <div className="border border-gray-200 rounded-lg p-3 bg-gray-50/50">
              <p className="text-[11px] text-gray-500 uppercase font-semibold">Due Date</p>
              <p className="text-[14px] text-gray-900 font-medium mt-1">{invoice.dueDate}</p>
            </div>
            <div className="border border-gray-200 rounded-lg p-3 bg-gray-50/50">
              <p className="text-[11px] text-gray-500 uppercase font-semibold">Status</p>
              <div className="mt-1">
                <span className={`badge ${invoice.status === 'paid' ? 'badge-success' : invoice.status === 'overdue' ? 'badge-danger' : 'badge-info'} capitalize`} style={{ background: invoice.status === 'paid' ? '#D1FAE5' : invoice.status === 'overdue' ? '#FEE2E2' : '#E0E7FF' }}>{invoice.status}</span>
              </div>
            </div>
          </div>

          {invoice.lineItems ? (
            <div className="rounded-xl border border-gray-200 overflow-hidden mb-8">
              <table className="w-full text-[13px] text-left">
                <thead className="bg-gray-100 text-gray-600">
                  <tr>
                    <th className="py-3 px-4 font-semibold border-b border-gray-200">#</th>
                    <th className="py-3 px-4 font-semibold border-b border-gray-200">Description</th>
                    <th className="py-3 px-4 font-semibold border-b border-gray-200 text-right">Qty</th>
                    <th className="py-3 px-4 font-semibold border-b border-gray-200 text-right">Price</th>
                    <th className="py-3 px-4 font-semibold border-b border-gray-200 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoice.lineItems.map((li, i) => (
                    <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 px-4 text-gray-500">{i+1}</td>
                      <td className="py-3 px-4 font-medium text-gray-900">{li.name}</td>
                      <td className="py-3 px-4 text-right text-gray-700">{li.qty}</td>
                      <td className="py-3 px-4 text-right text-gray-700">{fmt(li.unitPrice)}</td>
                      <td className="py-3 px-4 text-right font-semibold text-gray-900">{fmt(li.qty * li.unitPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          <div className="flex justify-end mb-10">
            <div className="w-[300px] border border-gray-200 rounded-xl p-5 bg-gray-50/50">
              <div className="flex justify-between items-center">
                <span className="text-[16px] font-bold text-gray-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>Total Amount</span>
                <span className="text-[22px] font-bold text-indigo-600" style={{ fontFamily: 'Plus Jakarta Sans', letterSpacing: '-0.02em' }}>{fmt(invoice.amount)}</span>
              </div>
            </div>
          </div>

          {vendor?.bankName && (
            <div className="mb-10 p-5 bg-gray-50 rounded-xl border border-gray-100">
              <h4 className="text-[11px] uppercase tracking-[0.06em] text-gray-500 font-bold mb-3">Payment Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
                <div>
                  <p className="text-gray-500 mb-1">Bank</p>
                  <p className="font-semibold text-gray-900">{vendor.bankName}</p>
                </div>
                <div>
                  <p className="text-gray-500 mb-1">Account Number</p>
                  <p className="font-semibold text-gray-900 font-mono">{vendor.accountNumber}</p>
                </div>
                <div>
                  <p className="text-gray-500 mb-1">IFSC Code</p>
                  <p className="font-semibold text-gray-900 font-mono">{vendor.ifsc}</p>
                </div>
              </div>
            </div>
          )}
          
          <div className="pt-8 border-t border-gray-200 flex justify-center">
             <p className="text-[12px] text-gray-400 font-medium">Generated by VendorBridge</p>
          </div>
        </div>
      </div>

      {showEmail && (
        <div className="modal-overlay" onClick={() => setShowEmail(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="text-lg font-bold text-gray-50">Send Invoice via Email</h3>
            </div>
            <div className="modal-body space-y-4">
              <div>
                <label className="text-[13px] font-medium text-gray-300 mb-1.5 block">To</label>
                <input className="input" value={emailForm.to} onChange={e => setEmailForm(f => ({...f, to: e.target.value}))} />
              </div>
              <div>
                <label className="text-[13px] font-medium text-gray-300 mb-1.5 block">Subject</label>
                <input className="input" value={emailForm.subject} onChange={e => setEmailForm(f => ({...f, subject: e.target.value}))} placeholder={`Invoice ${invoice.number}`} />
              </div>
              <div>
                <label className="text-[13px] font-medium text-gray-300 mb-1.5 block">Message</label>
                <textarea className="input min-h-[100px] resize-none" value={emailForm.message} onChange={e => setEmailForm(f => ({...f, message: e.target.value}))} />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowEmail(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSendEmail} className="btn-primary"><Send className="w-4 h-4" /> Send Email</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
