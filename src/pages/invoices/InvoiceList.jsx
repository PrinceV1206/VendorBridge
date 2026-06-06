import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Receipt, Download } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');
const FILTERS = ['All', 'draft', 'sent', 'paid', 'overdue'];

export default function InvoiceList() {
  const [invoices, setInvoices] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    Promise.all([api.get('/invoices'), api.get('/vendors'), api.get('/orders')])
      .then(([i, v, o]) => { setInvoices(i); setVendors(v); setOrders(o); })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = invoices.filter(i => {
    const v = vendors.find(x => x.id === i.vendorId);
    const matchSearch = i.number.toLowerCase().includes(search.toLowerCase()) || v?.name?.toLowerCase().includes(search.toLowerCase());
    return matchSearch && (filter === 'All' || i.status === filter);
  });

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-gray-50">Invoices</h1><p className="text-sm text-gray-500">Manage invoices and payments</p></div>
        <button onClick={() => toast.success('Export logic omitted for brevity')} className="btn btn-secondary"><Download className="w-4 h-4" /> Export CSV</button>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" /><input className="input pl-9" placeholder="Search invoices..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="flex gap-2 flex-wrap">{FILTERS.map(f => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${filter === f ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'text-gray-400 border border-transparent'}`}>{f === 'All' ? 'All' : f}</button>)}</div>
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-20"><Receipt className="w-12 h-12 text-gray-600 mx-auto mb-4" /><h3 className="text-lg font-semibold text-gray-400">No invoices found</h3></div>
      ) : (
        <div className="table-container"><table className="data-table"><thead><tr><th>Invoice #</th><th>PO #</th><th>Vendor</th><th>Invoice Date</th><th>Due Date</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{filtered.map(inv => { const v = vendors.find(x => x.id === inv.vendorId); const po = orders.find(o => o.id === inv.poId); return (
            <tr key={inv.id} className={inv.status === 'overdue' ? 'bg-red-500/5' : ''}><td><Link to={`/invoices/${inv.id}`} className="font-mono text-brand-400 text-xs hover:underline">{inv.number}</Link></td><td>{po ? <Link to={`/orders/${po.id}`} className="text-blue-400 text-xs">{po.number}</Link> : '-'}</td><td className="text-gray-200">{v?.name}</td><td className="text-gray-500 text-xs">{inv.invoiceDate}</td><td className="text-gray-500 text-xs">{inv.dueDate}</td><td className="text-gray-200 font-medium">{fmt(inv.amount)}</td><td><span className={`badge ${inv.status === 'paid' ? 'badge-success' : inv.status === 'overdue' ? 'badge-danger' : inv.status === 'sent' ? 'badge-info' : 'badge-gray'} capitalize`}>{inv.status}</span></td><td><Link to={`/invoices/${inv.id}`} className="text-xs text-brand-400">View</Link></td></tr>
          ); })}</tbody></table></div>
      )}
    </div>
  );
}
