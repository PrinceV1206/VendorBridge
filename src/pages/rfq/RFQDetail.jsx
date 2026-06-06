import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Clock, FileText, ArrowLeft, Edit, Copy, GitCompare } from 'lucide-react';
import { differenceInDays, differenceInHours, differenceInMinutes, format } from 'date-fns';
import api from '@/lib/api';
import toast from 'react-hot-toast';

import { useAuthStore } from '@/store/authStore';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');
const priBadge = (p) => { const m = { low: 'badge-gray', medium: 'badge-info', high: 'badge-warning', urgent: 'badge-danger' }; return <span className={`badge ${m[p]} capitalize`}>{p}</span>; };
const stsBadge = (s) => { const m = { draft: 'badge-gray', open: 'badge-info', closed: 'badge-gray', awarded: 'badge-success' }; return <span className={`badge ${m[s]} capitalize`}>{s}</span>; };

export default function RFQDetail() {
  const { user } = useAuthStore();
  const { id } = useParams();
  const navigate = useNavigate();
  const [rfq, setRfq] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    Promise.all([
      api.get(`/rfqs/${id}`),
      api.get('/vendors'),
      api.get(`/quotations?rfqId=${id}`),
      api.get('/settings/users')
    ])
    .then(([r, v, q, u]) => {
      setRfq(r);
      setVendors(v);
      setQuotations(q);
      setUsers(u);
    })
    .catch(err => toast.error(err.message))
    .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!rfq?.submissionDeadline || rfq.status !== 'open') return;
    const timer = setInterval(() => {
      const dl = new Date(rfq.submissionDeadline);
      const now = new Date();
      const days = differenceInDays(dl, now);
      const hours = differenceInHours(dl, now) % 24;
      const mins = differenceInMinutes(dl, now) % 60;
      setCountdown(days > 0 ? `${days}d ${hours}h ${mins}m` : hours > 0 ? `${hours}h ${mins}m` : mins > 0 ? `${mins}m` : 'Expired');
    }, 1000);
    return () => clearInterval(timer);
  }, [rfq]);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;
  if (!rfq) return <div className="text-center py-20"><FileText className="w-12 h-12 text-gray-600 mx-auto mb-4" /><h3 className="text-lg font-semibold text-gray-400">RFQ not found</h3><Link to="/rfq" className="text-brand-400 text-sm mt-2 inline-block">← Back to RFQs</Link></div>;

  const creator = users.find(u => u.id === rfq.createdBy);
  const TABS = ['overview', 'vendors', 'quotations'];

  return (
    <div className="animate-fade-in space-y-6">
      <Link to="/rfq" className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"><ArrowLeft className="w-4 h-4" /> Back to RFQs</Link>

      {/* Hero */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
          <div>
            <p className="font-mono text-sm text-brand-400">{rfq.number}</p>
            <h1 className="text-2xl font-bold text-gray-50 mt-1">{rfq.title}</h1>
            <div className="flex items-center gap-2 mt-3">{priBadge(rfq.priority)} {stsBadge(rfq.status)} {rfq.status === 'open' && countdown && <span className="badge badge-warning flex items-center gap-1"><Clock className="w-3 h-3" />{countdown}</span>}</div>
          </div>
          <div className="flex gap-2">
            {user?.role === 'vendor' ? (
              <button
                className="btn-primary"
                onClick={() => navigate(`/quotations/submit/${rfq.id}`)}
              >
                Submit Quotation
              </button>
            ) : (
              <button
                className="btn-secondary"
                onClick={() => navigate(`/rfq/${rfq.id}/compare`)}
                disabled={rfq.quotations?.length < 2}
                title={rfq.quotations?.length < 2 ? 'Need at least 2 quotations to compare' : ''}
              >
                Compare Quotations
                {rfq.quotations?.length > 0 && (
                  <span style={{ marginLeft: 6, background: 'rgba(99,102,241,0.2)', borderRadius: 4, padding: '2px 6px', fontSize: 11 }}>
                    {rfq.quotations.length}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="glass p-3"><p className="text-xs text-gray-500">Created By</p><p className="text-sm text-gray-200">{creator?.name || 'Unknown'}</p></div>
          <div className="glass p-3"><p className="text-xs text-gray-500">Created</p><p className="text-sm text-gray-200">{rfq.createdAt ? format(new Date(rfq.createdAt), 'MMM d, yyyy') : '-'}</p></div>
          <div className="glass p-3"><p className="text-xs text-gray-500">Deadline</p><p className="text-sm text-gray-200">{rfq.submissionDeadline ? format(new Date(rfq.submissionDeadline), 'MMM d, yyyy') : '-'}</p></div>
          <div className="glass p-3"><p className="text-xs text-gray-500">Budget</p><p className="text-sm text-gray-200">{rfq.budgetEstimate ? fmt(rfq.budgetEstimate) : 'Not set'}</p></div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-dark-border pb-2">{TABS.map(t => <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium rounded-lg capitalize transition-all ${tab === t ? 'bg-brand-500/20 text-brand-400' : 'text-gray-500 hover:text-gray-300'}`}>{t}</button>)}</div>

      {tab === 'overview' && (
        <div className="space-y-6 animate-fade-in">
          {rfq.description && <div className="card p-5"><h3 className="text-sm font-semibold text-gray-300 mb-2">Description</h3><p className="text-sm text-gray-400">{rfq.description}</p></div>}
          <div className="card"><h3 className="text-sm font-semibold text-gray-300 p-5 pb-3">Line Items</h3>
            <table className="data-table"><thead><tr><th>#</th><th>Item</th><th>Description</th><th>Qty</th><th>Unit</th><th>Est. Price</th><th>HSN</th></tr></thead>
              <tbody>{rfq.lineItems?.map((li, i) => <tr key={li.id}><td className="text-gray-500">{i + 1}</td><td className="text-gray-200 font-medium">{li.name}</td><td className="text-gray-400 text-xs">{li.description}</td><td>{li.qty}</td><td>{li.unit}</td><td>{fmt(li.estUnitPrice)}</td><td className="font-mono text-xs">{li.hsn}</td></tr>)}</tbody>
            </table>
          </div>
          {rfq.terms && <div className="card p-5"><h3 className="text-sm font-semibold text-gray-300 mb-2">Terms & Conditions</h3><p className="text-sm text-gray-400 whitespace-pre-wrap">{rfq.terms}</p></div>}
        </div>
      )}

      {tab === 'vendors' && (
        <div className="card animate-fade-in">
          <table className="data-table"><thead><tr><th>Vendor</th><th>Status</th><th>Submitted</th></tr></thead>
            <tbody>{rfq.vendors?.length ? rfq.vendors.map(vid => { const v = vendors.find(x => x.id === vid); const q = quotations.find(qt => qt.vendorId === vid); return <tr key={vid}><td><Link to={`/vendors/${vid}`} className="flex items-center gap-2"><div className="w-7 h-7 rounded-full bg-brand-500/20 flex items-center justify-center text-xs font-bold text-brand-300">{v?.name?.[0]}</div><span className="text-gray-200">{v?.name}</span></Link></td><td>{q?.status === 'submitted' ? <span className="badge badge-success">Submitted</span> : <span className="badge badge-warning">Invited</span>}</td><td className="text-gray-500 text-xs">{q?.submittedAt ? format(new Date(q.submittedAt), 'MMM d, yyyy HH:mm') : '-'}</td></tr>; }) : <tr><td colSpan={3} className="text-center text-gray-500 py-8">No vendors invited</td></tr>}</tbody>
          </table>
        </div>
      )}

      {tab === 'quotations' && (
        <div className="card animate-fade-in">
          <table className="data-table"><thead><tr><th>Quote Ref</th><th>Vendor</th><th>Total</th><th>Delivery</th><th>Status</th></tr></thead>
            <tbody>{quotations.length ? quotations.map(q => { const v = vendors.find(x => x.id === q.vendorId); const total = q.lineItems?.reduce((s, li) => { const rli = rfq.lineItems?.find(r => r.id === li.itemId); return s + ((rli?.qty || 0) * li.unitPrice * (1 + li.gstPercent / 100)); }, 0) || 0; return <tr key={q.id}><td className="font-mono text-xs text-brand-400">{q.ref}</td><td className="text-gray-200">{v?.name}</td><td className="text-gray-200 font-semibold">{fmt(total)}</td><td className="text-gray-400 text-xs">{q.deliveryTimeline}</td><td><span className={`badge ${q.status === 'awarded' ? 'badge-success' : q.status === 'rejected' ? 'badge-danger' : 'badge-info'} capitalize`}>{q.status}</span></td></tr>; }) : <tr><td colSpan={5} className="text-center text-gray-500 py-8">No quotations yet</td></tr>}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
