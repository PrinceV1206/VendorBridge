import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, FileText, Download } from 'lucide-react';
import { differenceInDays } from 'date-fns';
import api from '@/lib/api';
import toast from 'react-hot-toast';

import { useAuthStore } from '@/store/authStore';

const STATUSES = ['All', 'draft', 'open', 'closed', 'awarded'];
const priBadge = (p) => { const m = { low: 'badge-gray', medium: 'badge-info', high: 'badge-warning', urgent: 'badge-danger' }; return <span className={`badge ${m[p]} capitalize`}>{p}</span>; };
const stsBadge = (s) => { const m = { draft: 'badge-gray', open: 'badge-info', closed: 'badge-gray', awarded: 'badge-success' }; return <span className={`badge ${m[s]} capitalize`}>{s}</span>; };

export default function RFQList() {
  const { user } = useAuthStore();
  const isVendor = user?.role === 'vendor';
  
  const [rfqs, setRfqs] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    Promise.all([api.get('/rfqs'), api.get('/vendors'), api.get('/quotations')])
      .then(([r, v, q]) => { setRfqs(r); setVendors(v); setQuotations(q); })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = rfqs.filter(r => {
    const matchSearch = r.title.toLowerCase().includes(search.toLowerCase()) || r.number.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'All' || r.status === filter;
    return matchSearch && matchFilter;
  });

  const deadlineChip = (deadline) => {
    if (!deadline) return null;
    const days = differenceInDays(new Date(deadline), new Date());
    const color = days > 7 ? 'text-emerald-400 bg-emerald-500/10' : days > 3 ? 'text-amber-400 bg-amber-500/10' : 'text-red-400 bg-red-500/10';
    return <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${color}`}>{days > 0 ? `${days}d left` : 'Expired'}</span>;
  };

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-50">RFQs</h1>
          {isVendor ? (
            <p style={{ color: '#888', fontSize: 13 }}>RFQs you have been invited to respond to.</p>
          ) : (
            <p className="text-sm text-gray-500">Request for Quotations</p>
          )}
        </div>
        {!isVendor && (
          <Link to="/rfq/create" className="btn btn-primary"><Plus className="w-4 h-4" /> Create RFQ</Link>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" /><input className="input pl-9" placeholder="Search RFQs..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="flex gap-2">{STATUSES.map(s => <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === s ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'text-gray-400 border border-transparent hover:text-gray-200'}`}>{s === 'All' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}</button>)}</div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <FileText className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-400">No RFQs found</h3>
          {!isVendor && (
            <Link to="/rfq/create" className="btn btn-primary btn-sm mt-4"><Plus className="w-4 h-4" /> Create First RFQ</Link>
          )}
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead><tr><th>RFQ #</th><th>Title</th><th>Category</th><th>Deadline</th><th>Vendors</th><th>Quotes</th><th>Priority</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map(r => {
                const vCount = r.vendors?.length || 0;
                const qCount = quotations.filter(q => q.rfqId === r.id && q.status !== 'draft').length;
                return (
                  <tr key={r.id}>
                    <td><Link to={`/rfq/${r.id}`} className="font-mono text-brand-400 text-xs hover:underline">{r.number}</Link></td>
                    <td className="text-gray-200 font-medium max-w-[200px] truncate">{r.title}</td>
                    <td><span className="badge badge-brand text-[10px]">{r.category}</span></td>
                    <td><div className="flex items-center gap-2"><span className="text-xs text-gray-400">{r.submissionDeadline?.slice(0, 10)}</span>{deadlineChip(r.submissionDeadline)}</div></td>
                    <td><div className="flex -space-x-2">{r.vendors?.slice(0, 3).map((vid, i) => { const v = vendors.find(x => x.id === vid); return <div key={vid} className="w-7 h-7 rounded-full bg-brand-500/20 border-2 border-dark-card flex items-center justify-center text-[10px] font-bold text-brand-300">{v?.name?.[0]}</div>; })}{vCount > 3 && <div className="w-7 h-7 rounded-full bg-dark-surface border-2 border-dark-card flex items-center justify-center text-[10px] text-gray-500">+{vCount - 3}</div>}</div></td>
                    <td><div className="flex items-center gap-2"><span className="text-sm text-gray-300">{qCount}/{vCount}</span><div className="w-16 h-1.5 rounded-full bg-dark-surface overflow-hidden"><div className="h-full bg-brand-500 rounded-full" style={{ width: `${vCount ? (qCount / vCount) * 100 : 0}%` }} /></div></div></td>
                    <td>{priBadge(r.priority)}</td>
                    <td>{stsBadge(r.status)}</td>
                    <td><Link to={`/rfq/${r.id}`} className="text-xs text-brand-400 hover:text-brand-300">View</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
