import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Grid2X2, List, Star, MoreVertical, Building2, Download, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';

const FILTERS = ['All', 'active', 'inactive', 'pending'];
const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');
const statusBadge = (s) => { const m = { active: 'badge-success', inactive: 'badge-gray', pending: 'badge-warning' }; return <span className={`badge ${m[s] || 'badge-gray'} capitalize`}>{s}</span>; };

export default function VendorList() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [view, setView] = useState('table');

  useEffect(() => {
    api.get('/vendors')
      .then(setVendors)
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleExportCSV = () => {
    api.download('/vendors/export/csv', 'vendors.csv')
      .then(() => toast.success('CSV exported'))
      .catch(err => toast.error(err.message));
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this vendor?')) return;
    try {
      await api.delete('/vendors/' + id);
      setVendors(prev => prev.filter(v => v.id !== id));
      toast.success('Vendor deleted');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}>
      <div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} />
    </div>
  );

  const filtered = vendors.filter(v => {
    const matchSearch = v.name.toLowerCase().includes(search.toLowerCase()) || v.category?.join(' ').toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'All' || v.status === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-gray-50">Vendors</h1><p className="text-sm text-gray-500">Manage your supplier network</p></div>
        <div className="flex items-center gap-2">
          <button onClick={handleExportCSV} className="btn btn-secondary"><Download className="w-4 h-4" /> Export CSV</button>
          <Link to="/vendors/new" className="btn btn-primary"><Plus className="w-4 h-4" /> Add Vendor</Link>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input className="input pl-9" placeholder="Search vendors..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          {FILTERS.map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === f ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'text-gray-400 hover:text-gray-200 border border-transparent'}`}>
              {f === 'All' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 ml-auto">
          <button onClick={() => setView('table')} className={`p-2 rounded-lg ${view === 'table' ? 'bg-brand-500/20 text-brand-400' : 'text-gray-500 hover:text-gray-300'}`}><List className="w-4 h-4" /></button>
          <button onClick={() => setView('card')} className={`p-2 rounded-lg ${view === 'card' ? 'bg-brand-500/20 text-brand-400' : 'text-gray-500 hover:text-gray-300'}`}><Grid2X2 className="w-4 h-4" /></button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20"><Building2 className="w-12 h-12 text-gray-600 mx-auto mb-4" /><h3 className="text-lg font-semibold text-gray-400">No vendors found</h3><p className="text-sm text-gray-600 mt-1">Try adjusting your search or filters</p></div>
      ) : view === 'table' ? (
        <div className="table-container">
          <table className="data-table">
            <thead><tr><th>Vendor</th><th>Category</th><th>GST</th><th>Contact</th><th>Status</th><th>Rating</th><th>Spend</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map(v => (
                <tr key={v.id}>
                  <td><Link to={`/vendors/${v.id}`} className="flex items-center gap-3"><div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-500/30 to-brand-700/30 flex items-center justify-center text-sm font-bold text-brand-300">{v.name[0]}</div><div><p className="font-medium text-gray-200 hover:text-brand-400 transition-colors">{v.name}</p><p className="text-xs text-gray-500">{v.code}</p></div></Link></td>
                  <td>{v.category?.map(c => <span key={c} className="badge badge-brand text-[10px] mr-1">{c}</span>)}</td>
                  <td className="font-mono text-xs text-gray-400">{v.gst}</td>
                  <td><p className="text-sm text-gray-300">{v.contactPerson}</p><p className="text-xs text-gray-500">{v.email}</p></td>
                  <td>{statusBadge(v.status)}</td>
                  <td><div className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /><span className="text-sm text-gray-300">{v.rating}</span></div></td>
                  <td className="text-gray-300">{fmt(v.monthlySpend)}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <Link to={`/vendors/${v.id}`} className="text-xs text-brand-400 hover:text-brand-300">View</Link>
                      <button onClick={() => handleDelete(v.id)} className="text-xs text-red-400 hover:text-red-300"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(v => (
            <div key={v.id} className="glass p-5 hover:scale-[1.02] transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-brand-500/30 to-brand-700/30 flex items-center justify-center text-lg font-bold text-brand-300">{v.name[0]}</div>
                  <div><p className="font-semibold text-gray-200">{v.name}</p><p className="text-xs text-gray-500">{v.code}</p></div>
                </div>
                {statusBadge(v.status)}
              </div>
              <div className="flex flex-wrap gap-1.5 mb-3">{v.category?.map(c => <span key={c} className="badge badge-brand text-[10px]">{c}</span>)}</div>
              <p className="text-xs text-gray-400 mb-1">Contact: {v.contactPerson}</p>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-dark-border">
                <div className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /><span className="text-sm text-gray-300">{v.rating}</span></div>
                <span className="text-sm text-gray-400">{fmt(v.monthlySpend)}/mo</span>
                <Link to={`/vendors/${v.id}`} className="btn btn-sm btn-secondary text-xs">View</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
