import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');
const FILTERS = ['All', 'submitted', 'under_review', 'awarded', 'rejected', 'draft'];

export default function QuotationList() {
  const [quotations, setQuotations] = useState([]);
  const [rfqs, setRfqs] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    Promise.all([api.get('/quotations'), api.get('/rfqs'), api.get('/vendors')])
      .then(([q, r, v]) => { setQuotations(q); setRfqs(r); setVendors(v); })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const getTotal = (q) => {
    const rfq = rfqs.find(r => r.id === q.rfqId);
    return q.lineItems?.reduce((s, li) => { const rli = rfq?.lineItems?.find(r => r.id === li.itemId); return s + ((rli?.qty || 0) * li.unitPrice * (1 + li.gstPercent / 100)); }, 0) || 0;
  };

  const filtered = quotations.filter(q => {
    const v = vendors.find(x => x.id === q.vendorId);
    const matchSearch = q.ref.toLowerCase().includes(search.toLowerCase()) || v?.name?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'All' || q.status === filter;
    return matchSearch && matchFilter;
  });

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;

  return (
    <div className="animate-fade-in space-y-6">
      <div><h1 className="text-2xl font-bold text-gray-50">Quotations</h1><p className="text-sm text-gray-500">All vendor quotations</p></div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" /><input className="input pl-9" placeholder="Search quotations..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="flex gap-2 flex-wrap">{FILTERS.map(f => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === f ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'text-gray-400 border border-transparent'}`}>{f === 'All' ? 'All' : f.replace('_', ' ')}</button>)}</div>
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-20"><MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-4" /><h3 className="text-lg font-semibold text-gray-400">No quotations found</h3></div>
      ) : (
        <div className="table-container"><table className="data-table"><thead><tr><th>Quote Ref</th><th>RFQ</th><th>Vendor</th><th>Submitted</th><th>Grand Total</th><th>Delivery</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{filtered.map(q => { const v = vendors.find(x => x.id === q.vendorId); const rfq = rfqs.find(r => r.id === q.rfqId); return (
            <tr key={q.id}><td className="font-mono text-xs text-brand-400">{q.ref}</td><td><Link to={`/rfq/${q.rfqId}`} className="text-xs text-blue-400 hover:underline">{rfq?.number}</Link></td><td className="text-gray-200">{v?.name}</td><td className="text-gray-500 text-xs">{q.submittedAt ? format(new Date(q.submittedAt), 'MMM d, yyyy') : '-'}</td><td className="text-gray-200 font-semibold">{fmt(getTotal(q))}</td><td className="text-gray-400 text-xs">{q.deliveryTimeline}</td><td><span className={`badge ${q.status === 'awarded' ? 'badge-success' : q.status === 'rejected' ? 'badge-danger' : q.status === 'draft' ? 'badge-gray' : 'badge-info'} capitalize`}>{q.status?.replace('_', ' ')}</span></td><td><Link to={`/quotations/${q.id}`} className="text-xs text-brand-400">View</Link></td></tr>
          ); })}</tbody></table></div>
      )}
    </div>
  );
}
