import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, ArrowRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');
const FILTERS = ['All', 'pending', 'approved', 'rejected'];

export default function ApprovalQueue() {
  const [approvals, setApprovals] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    Promise.all([api.get('/approvals'), api.get('/settings/users')])
      .then(([a, u]) => { setApprovals(a); setUsers(u); })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const pendingCount = approvals.filter(a => a.status === 'pending').length;
  const filtered = approvals.filter(a => filter === 'All' || a.status === filter);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center gap-3"><h1 className="text-2xl font-bold text-gray-50">Approvals</h1>{pendingCount > 0 && <span className="badge badge-warning">{pendingCount} pending</span>}</div>
      <div className="flex gap-2">{FILTERS.map(f => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === f ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'text-gray-400 border border-transparent'}`}>{f === 'All' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}</button>)}</div>
      {filtered.length === 0 ? (
        <div className="text-center py-20"><ClipboardCheck className="w-12 h-12 text-gray-600 mx-auto mb-4" /><h3 className="text-lg font-semibold text-gray-400">No approvals found</h3></div>
      ) : (
        <div className="space-y-4">{filtered.map(a => {
          const requester = users.find(u => u.id === a.requestedBy);
          return (
            <div key={a.id} className={`glass p-5 hover:scale-[1.01] transition-all ${a.status === 'pending' ? 'border-l-4 border-l-brand-500' : ''}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono text-sm text-brand-400">{a.number}</span>
                    <span className="badge badge-brand text-[10px]">{a.type?.replace('_', ' ')}</span>
                    {a.priority === 'high' && <span className="badge badge-danger text-[10px]">High</span>}
                  </div>
                  <p className="text-lg font-bold text-gray-100">{fmt(a.amount)}</p>
                  <div className="flex items-center gap-2 mt-2">
                    {requester && (<><div className="w-6 h-6 rounded-full bg-brand-500/20 flex items-center justify-center text-[10px] font-bold text-brand-300">{requester.name?.[0]}</div><span className="text-xs text-gray-400">{requester.name}</span></>)}
                    <span className="text-xs text-gray-600">·</span>
                    <span className="text-xs text-gray-500">{a.createdAt ? formatDistanceToNow(new Date(a.createdAt), { addSuffix: true }) : ''}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`badge ${a.status === 'approved' ? 'badge-success' : a.status === 'rejected' ? 'badge-danger' : 'badge-warning'} capitalize`}>{a.status}</span>
                  <Link to={`/approvals/${a.id}`} className="btn btn-sm btn-secondary">Review <ArrowRight className="w-3 h-3" /></Link>
                </div>
              </div>
            </div>
          );
        })}</div>
      )}
    </div>
  );
}
