import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Award, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');

export default function QuotationDetail() {
  const { id } = useParams();
  const [q, setQ] = useState(null);
  const [rfq, setRfq] = useState(null);
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/quotations/${id}`)
      .then(quotation => {
        setQ(quotation);
        return Promise.all([
          api.get(`/rfqs/${quotation.rfqId}`),
          api.get(`/vendors/${quotation.vendorId}`)
        ]);
      })
      .then(([r, v]) => { setRfq(r); setVendor(v); })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;
  if (!q) return <div className="text-center py-20 text-gray-400">Quotation not found</div>;

  const subtotal = q.lineItems?.reduce((s, li) => { const rli = rfq?.lineItems?.find(r => r.id === li.itemId); return s + ((rli?.qty || 0) * li.unitPrice); }, 0) || 0;
  const gstTotal = q.lineItems?.reduce((s, li) => { const rli = rfq?.lineItems?.find(r => r.id === li.itemId); return s + ((rli?.qty || 0) * li.unitPrice * li.gstPercent / 100); }, 0) || 0;

  const handleAward = async () => { 
    try {
      await api.post(`/quotations/${id}/award`, { remarks: '' });
      toast.success('Sent for approval!'); 
      setQ(prev => ({...prev, status: 'awarded'}));
    } catch (err) { toast.error(err.message); }
  };
  
  const handleReject = async () => { 
    try {
      await api.post(`/quotations/${id}/reject`);
      toast.success('Quotation rejected'); 
      setQ(prev => ({...prev, status: 'rejected'}));
    } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <Link to="/quotations" className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"><ArrowLeft className="w-4 h-4" /> Back</Link>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-start justify-between mb-6">
            <div><p className="font-mono text-brand-400 text-sm">{q.ref}</p><h2 className="text-xl font-bold text-gray-50 mt-1">Quotation from {vendor?.name}</h2></div>
            <span className={`badge ${q.status === 'awarded' ? 'badge-success' : q.status === 'rejected' ? 'badge-danger' : 'badge-info'} capitalize`}>{q.status?.replace('_', ' ')}</span>
          </div>
          <div className="border-t border-dark-border pt-4">
            <table className="data-table"><thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>GST %</th><th>Total</th></tr></thead>
              <tbody>{q.lineItems?.map(li => { const rli = rfq?.lineItems?.find(r => r.id === li.itemId); const total = (rli?.qty || 0) * li.unitPrice * (1 + li.gstPercent / 100); return <tr key={li.itemId}><td className="text-gray-200">{rli?.name}</td><td>{rli?.qty} {rli?.unit}</td><td>{fmt(li.unitPrice)}</td><td>{li.gstPercent}%</td><td className="font-medium text-gray-200">{fmt(total)}</td></tr>; })}</tbody>
            </table>
            <div className="text-right mt-4 space-y-1"><p className="text-sm text-gray-400">Subtotal: {fmt(subtotal)}</p><p className="text-sm text-gray-400">GST: {fmt(gstTotal)}</p><p className="text-xl font-bold text-brand-400">Grand Total: {fmt(subtotal + gstTotal)}</p></div>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-dark-border text-sm">
            <div><p className="text-gray-500">Delivery</p><p className="text-gray-200">{q.deliveryTimeline}</p></div>
            <div><p className="text-gray-500">Payment</p><p className="text-gray-200">{q.paymentTerms}</p></div>
            <div><p className="text-gray-500">Warranty</p><p className="text-gray-200">{q.warranty || 'N/A'}</p></div>
            <div><p className="text-gray-500">Submitted</p><p className="text-gray-200">{q.submittedAt ? format(new Date(q.submittedAt), 'MMM d, yyyy') : '-'}</p></div>
          </div>
          {q.notes && <div className="mt-4 pt-4 border-t border-dark-border"><p className="text-gray-500 text-sm mb-1">Notes:</p><p className="text-gray-400 text-sm">{q.notes}</p></div>}
        </div>
        <div className="card p-5 h-fit space-y-4">
          <h3 className="text-sm font-semibold text-gray-300">Actions</h3>
          {q.status === 'submitted' && (
            <>
              <button onClick={handleAward} className="btn btn-primary w-full"><Award className="w-4 h-4" /> Send for Approval</button>
              <button onClick={handleReject} className="btn btn-danger w-full"><XCircle className="w-4 h-4" /> Reject</button>
            </>
          )}
          {q.rfqId && <Link to={`/rfq/${q.rfqId}/compare`} className="btn btn-secondary w-full text-center block">Compare All Quotes</Link>}
        </div>
      </div>
    </div>
  );
}
