import { useParams, Link, useNavigate } from 'react-router-dom';
import { Star, Edit, MapPin, Mail, Phone, Globe, Building2, ShoppingCart, Clock, TrendingUp, Package, ArrowLeft } from 'lucide-react';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');
const statusBadge = (s) => { const m = { active: 'badge-success', inactive: 'badge-gray', pending: 'badge-warning' }; return <span className={`badge ${m[s] || 'badge-gray'} capitalize`}>{s}</span>; };

export default function VendorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [vendor, setVendor] = useState(null);
  const [orders, setOrders] = useState([]);
  const [rfqs, setRfqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');

  useEffect(() => {
    Promise.all([
      api.get('/vendors/' + id),
      api.get('/orders?vendorId=' + id),
      api.get('/rfqs?vendorId=' + id),
    ])
      .then(([vendorData, ordersData, rfqsData]) => {
        setVendor(vendorData);
        setOrders(ordersData || []);
        setRfqs(rfqsData || []);
      })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}>
      <div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} />
    </div>
  );

  if (!vendor) return <div className="text-center py-20"><Building2 className="w-12 h-12 text-gray-600 mx-auto mb-4" /><h3 className="text-lg font-semibold text-gray-400">Vendor not found</h3><Link to="/vendors" className="text-brand-400 text-sm mt-2 inline-block">← Back to Vendors</Link></div>;

  const initials = vendor.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const TABS = ['overview', 'rfqs', 'orders', 'activity'];

  return (
    <div className="animate-fade-in space-y-6">
      <button onClick={() => navigate('/vendors')} className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"><ArrowLeft className="w-4 h-4" /> Back to Vendors</button>

      {/* Hero */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row items-start gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-3xl font-bold text-white flex-shrink-0">{initials}</div>
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-50">{vendor.name}</h1>
                <p className="text-sm text-gray-500 font-mono">{vendor.code}</p>
                <div className="flex items-center gap-2 mt-2">
                  {vendor.category?.map(c => <span key={c} className="badge badge-brand text-xs">{c}</span>)}
                  {statusBadge(vendor.status)}
                  <div className="flex items-center gap-1 ml-2"><Star className="w-4 h-4 text-amber-400 fill-amber-400" /><span className="text-sm text-gray-300">{vendor.rating}</span></div>
                </div>
              </div>
              <Link to={`/vendors/${id}/edit`} className="btn btn-secondary btn-sm"><Edit className="w-3.5 h-3.5" /> Edit</Link>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          {[
            { label: 'Total POs', value: vendor.totalPOs, icon: ShoppingCart },
            { label: 'Total Spend', value: fmt(vendor.totalSpend), icon: TrendingUp },
            { label: 'Avg Delivery', value: `${vendor.avgDeliveryDays} days`, icon: Clock },
            { label: 'Win Rate', value: `${vendor.quoteWinRate}%`, icon: Package },
          ].map(s => (
            <div key={s.label} className="glass p-4 text-center">
              <s.icon className="w-5 h-5 text-gray-500 mx-auto mb-2" />
              <p className="text-lg font-bold text-gray-100">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-dark-border pb-2">
        {TABS.map(t => <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium rounded-lg transition-all capitalize ${tab === t ? 'bg-brand-500/20 text-brand-400' : 'text-gray-500 hover:text-gray-300'}`}>{t}</button>)}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
          <div className="card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Contact Information</h3>
            <div className="flex items-center gap-3 text-sm text-gray-400"><Mail className="w-4 h-4 text-gray-600" />{vendor.email}</div>
            <div className="flex items-center gap-3 text-sm text-gray-400"><Phone className="w-4 h-4 text-gray-600" />{vendor.phone}</div>
            {vendor.website && <div className="flex items-center gap-3 text-sm text-gray-400"><Globe className="w-4 h-4 text-gray-600" />{vendor.website}</div>}
            <div className="flex items-start gap-3 text-sm text-gray-400"><MapPin className="w-4 h-4 text-gray-600 mt-0.5" />{vendor.address?.line1}, {vendor.address?.city}, {vendor.address?.state} - {vendor.address?.pin}</div>
          </div>
          <div className="card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Financial Details</h3>
            <p className="text-sm text-gray-400">GST: <span className="font-mono text-gray-300">{vendor.gst}</span></p>
            <p className="text-sm text-gray-400">PAN: <span className="font-mono text-gray-300">{vendor.pan}</span></p>
            <p className="text-sm text-gray-400">Bank: <span className="text-gray-300">{vendor.bankName}</span></p>
            <p className="text-sm text-gray-400">Account: <span className="font-mono text-gray-300">{vendor.accountNumber}</span></p>
            <p className="text-sm text-gray-400">IFSC: <span className="font-mono text-gray-300">{vendor.ifsc}</span></p>
          </div>
          {vendor.description && <div className="card p-5 md:col-span-2"><h3 className="text-sm font-semibold text-gray-300 mb-2">About</h3><p className="text-sm text-gray-400">{vendor.description}</p></div>}
        </div>
      )}

      {tab === 'rfqs' && (
        <div className="card animate-fade-in">
          <table className="data-table">
            <thead><tr><th>RFQ #</th><th>Title</th><th>Status</th><th>Priority</th></tr></thead>
            <tbody>
              {rfqs.length === 0 ? <tr><td colSpan={4} className="text-center text-gray-500 py-8">No RFQs found for this vendor</td></tr> : rfqs.map(r => (
                <tr key={r.id}><td><Link to={`/rfq/${r.id}`} className="font-mono text-brand-400 text-xs">{r.number}</Link></td><td className="text-gray-300">{r.title}</td><td><span className="badge badge-info capitalize">{r.status}</span></td><td><span className="badge badge-warning capitalize">{r.priority}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'orders' && (
        <div className="card animate-fade-in">
          <table className="data-table">
            <thead><tr><th>PO #</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {orders.length === 0 ? <tr><td colSpan={4} className="text-center text-gray-500 py-8">No purchase orders found</td></tr> : orders.map(o => (
                <tr key={o.id}><td><Link to={`/orders/${o.id}`} className="font-mono text-brand-400 text-xs">{o.number}</Link></td><td className="text-gray-300">{fmt(o.amount)}</td><td><span className={`badge ${o.status === 'delivered' ? 'badge-success' : o.status === 'cancelled' ? 'badge-danger' : 'badge-info'} capitalize`}>{o.status}</span></td><td className="text-gray-500 text-xs">{o.createdAt?.slice(0, 10)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'activity' && <div className="card p-8 text-center text-gray-500"><Activity className="w-8 h-8 mx-auto mb-2 text-gray-600" /><p>Activity timeline coming soon</p></div>}
    </div>
  );
}

function Activity(props) { return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/></svg>; }
