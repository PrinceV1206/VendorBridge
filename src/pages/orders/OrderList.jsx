import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingCart, Download } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');
const FILTERS = ['All', 'draft', 'issued', 'acknowledged', 'delivered', 'cancelled'];

export default function OrderList() {
  const [orders, setOrders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    Promise.all([api.get('/orders'), api.get('/vendors')])
      .then(([o, v]) => { setOrders(o); setVendors(v); })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleExport = async () => {
    try {
      await api.download('/orders/export/csv', 'purchase_orders.csv');
    } catch (err) { toast.error('Export failed: ' + err.message); }
  };

  const filtered = orders.filter(o => {
    const v = vendors.find(x => x.id === o.vendorId);
    const matchSearch = o.number.toLowerCase().includes(search.toLowerCase()) || v?.name?.toLowerCase().includes(search.toLowerCase());
    return matchSearch && (filter === 'All' || o.status === filter);
  });

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-gray-50">Purchase Orders</h1><p className="text-sm text-gray-500">Manage purchase orders</p></div>
        <button onClick={handleExport} className="btn btn-secondary"><Download className="w-4 h-4" /> Export CSV</button>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" /><input className="input pl-9" placeholder="Search orders..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="flex gap-2 flex-wrap">{FILTERS.map(f => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${filter === f ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'text-gray-400 border border-transparent'}`}>{f === 'All' ? 'All' : f}</button>)}</div>
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-20"><ShoppingCart className="w-12 h-12 text-gray-600 mx-auto mb-4" /><h3 className="text-lg font-semibold text-gray-400">No orders found</h3></div>
      ) : (
        <div className="table-container"><table className="data-table"><thead><tr><th>PO #</th><th>Vendor</th><th>RFQ</th><th>Issue Date</th><th>Delivery Date</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{filtered.map(o => { const v = vendors.find(x => x.id === o.vendorId); return (
            <tr key={o.id}><td><Link to={`/orders/${o.id}`} className="font-mono text-brand-400 text-xs hover:underline">{o.number}</Link></td><td className="text-gray-200">{v?.name}</td><td>{o.rfqNumber ? <Link to={`/rfq/${o.rfqId}`} className="text-blue-400 text-xs">{o.rfqNumber}</Link> : '-'}</td><td className="text-gray-500 text-xs">{o.createdAt?.slice(0, 10)}</td><td className="text-gray-500 text-xs">{o.deliveryDate}</td><td className="text-gray-200 font-medium">{fmt(o.amount)}</td><td><span className={`badge ${o.status === 'delivered' ? 'badge-success' : o.status === 'cancelled' ? 'badge-danger' : o.status === 'acknowledged' ? 'badge-brand' : 'badge-info'} capitalize`}>{o.status}</span></td><td><Link to={`/orders/${o.id}`} className="text-xs text-brand-400">View</Link></td></tr>
          ); })}</tbody></table></div>
      )}
    </div>
  );
}
