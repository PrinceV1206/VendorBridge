import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, MessageSquare, Clock } from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');

export default function ApprovalDetail() {
  const { id } = useParams();
  const [approval, setApproval] = useState(null);
  const [vendor, setVendor] = useState(null);
  const [rfq, setRfq] = useState(null);
  const [quotation, setQuotation] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    api.get(`/approvals/${id}`)
      .then(a => {
        setApproval(a);
        return Promise.all([
          a.vendorId ? api.get(`/vendors/${a.vendorId}`) : Promise.resolve(null),
          a.rfqId ? api.get(`/rfqs/${a.rfqId}`) : Promise.resolve(null),
          a.quotationId ? api.get(`/quotations/${a.quotationId}`) : Promise.resolve(null),
          api.get('/settings/users')
        ]);
      })
      .then(([v, r, q, u]) => {
        setVendor(v); setRfq(r); setQuotation(q); setUsers(u);
      })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;
  if (!approval) return <div className="text-center py-20 text-gray-400">Approval not found</div>;

  const requester = users.find(u => u.id === approval.requestedBy);

  const handleAction = async (status) => {
    try {
      const endpoint = status === 'approved' ? `/approvals/${id}/approve` : `/approvals/${id}/reject`;
      const res = await api.post(endpoint, { remarks });
      toast.success(`Request ${status}!`);
      
      if (res.generatedPO) {
        toast.success(`PO ${res.generatedPO.number} generated automatically!`, { duration: 5000 });
      }
      
      const updatedApproval = await api.get(`/approvals/${id}`);
      setApproval(updatedApproval);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const steps = [
    { label: 'Created', done: true },
    { label: 'Submitted', done: true },
    { label: 'Manager Approval', done: approval.status === 'approved' || approval.status === 'rejected', current: approval.status === 'pending' },
    ...(approval.amount > 100000 ? [{ label: 'Admin Review', done: false }] : []),
    { label: 'Complete', done: approval.status === 'approved' },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <Link to="/approvals" className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"><ArrowLeft className="w-4 h-4" /> Back to Approvals</Link>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-300">Summary</h3>
          <div className="space-y-3 text-sm">
            <div><p className="text-gray-500">ID</p><p className="text-gray-200 font-mono">{approval.number}</p></div>
            <div><p className="text-gray-500">Type</p><p className="text-gray-200 capitalize">{approval.type?.replace('_', ' ')}</p></div>
            <div><p className="text-gray-500">Amount</p><p className="text-xl font-bold text-brand-400">{fmt(approval.amount)}</p></div>
            <div><p className="text-gray-500">Status</p><span className={`badge ${approval.status === 'approved' ? 'badge-success' : approval.status === 'rejected' ? 'badge-danger' : 'badge-warning'} capitalize`}>{approval.status}</span></div>
            <div><p className="text-gray-500">Requested by</p><p className="text-gray-200">{requester?.name}</p></div>
            <div><p className="text-gray-500">Created</p><p className="text-gray-200 text-xs">{approval.createdAt ? format(new Date(approval.createdAt), 'MMM d, yyyy HH:mm') : '-'}</p></div>
          </div>

          <div className="pt-4 border-t border-dark-border">
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-3">Workflow</h4>
            <div className="space-y-0">
              {steps.map((s, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${s.done ? 'bg-emerald-500/20 text-emerald-400' : s.current ? 'bg-amber-500/20 text-amber-400 animate-pulse' : 'bg-dark-surface text-gray-600'}`}>
                      {s.done ? <CheckCircle className="w-3.5 h-3.5" /> : s.current ? <Clock className="w-3.5 h-3.5" /> : <div className="w-2 h-2 rounded-full bg-gray-600" />}
                    </div>
                    {i < steps.length - 1 && <div className={`w-0.5 h-6 ${s.done ? 'bg-emerald-500/30' : 'bg-dark-border'}`} />}
                  </div>
                  <p className={`text-sm pt-0.5 ${s.done ? 'text-emerald-400' : s.current ? 'text-amber-400' : 'text-gray-600'}`}>{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 card p-6">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Document Preview</h3>
          {vendor && <div className="glass p-4 mb-4"><p className="font-semibold text-gray-200">{vendor.name}</p><p className="text-xs text-gray-500">{vendor.email} · {vendor.phone}</p></div>}
          {rfq && <div className="glass p-4 mb-4"><p className="text-xs text-gray-500">RFQ</p><Link to={`/rfq/${rfq.id}`} className="text-brand-400 font-mono text-sm">{rfq.number}</Link><p className="text-gray-200">{rfq.title}</p></div>}
          {quotation && (
            <div>
              <h4 className="text-xs text-gray-500 mb-2">Quotation Line Items</h4>
              <table className="data-table"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>GST</th></tr></thead>
                <tbody>{quotation.lineItems?.map(li => { const rli = rfq?.lineItems?.find(r => r.id === li.itemId); return <tr key={li.itemId}><td className="text-gray-200">{rli?.name || li.name}</td><td>{rli?.qty || li.qty}</td><td>{fmt(li.unitPrice)}</td><td>{li.gstPercent}%</td></tr>; })}</tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card p-5 h-fit space-y-4">
          <h3 className="text-sm font-semibold text-gray-300">Approval History</h3>
          {approval.approvalSteps?.map((s, i) => (
            <div key={i} className="glass p-3 text-sm">
              <div className="flex items-center gap-2"><span className={`badge text-[10px] ${s.status === 'approved' ? 'badge-success' : s.status === 'rejected' ? 'badge-danger' : 'badge-warning'} capitalize`}>{s.status}</span><span className="text-xs text-gray-500">Step {s.step}</span></div>
              {s.remarks && <p className="text-gray-400 text-xs mt-1">{s.remarks}</p>}
              {s.timestamp && <p className="text-[10px] text-gray-600 mt-1">{format(new Date(s.timestamp), 'MMM d, HH:mm')}</p>}
            </div>
          ))}

          {approval.status === 'pending' && (
            <div className="pt-4 border-t border-dark-border space-y-3">
              <div><label className="text-xs text-gray-500 mb-1 block">Remarks <span className="text-gray-600">({remarks.length}/500)</span></label><textarea className="input min-h-[80px]" value={remarks} onChange={e => setRemarks(e.target.value.slice(0, 500))} placeholder="Add your remarks..." /></div>
              <button onClick={() => handleAction('approved')} className="btn w-full bg-emerald-600 hover:bg-emerald-500 text-white"><CheckCircle className="w-4 h-4" /> Approve</button>
              <button onClick={() => handleAction('rejected')} className="btn w-full bg-red-600 hover:bg-red-500 text-white"><XCircle className="w-4 h-4" /> Reject</button>
              <button className="btn btn-secondary w-full"><MessageSquare className="w-4 h-4" /> Request Info</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
