import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Building2, FileText, PiggyBank, Star } from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');
const COLORS = ['#6366F1', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];

export default function Reports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState(90);

  useEffect(() => {
    api.get('/reports/analytics')
      .then(res => setData(res))
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [range]);

  if (loading || !data) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;

  const { rfqs, vendors, orders, invoices, monthlySpend, budgetCategories } = data;

  const totalSpend = monthlySpend.reduce((s, m) => s + m.actual, 0);
  const activeVendors = vendors.filter(v => v.status === 'active').length;
  const completedRFQs = rfqs.filter(r => r.status === 'awarded' || r.status === 'closed').length;
  const invoiceStatusData = [
    { name: 'Paid', value: invoices.filter(i => i.status === 'paid').length, color: '#10B981' },
    { name: 'Sent', value: invoices.filter(i => i.status === 'sent').length, color: '#3B82F6' },
    { name: 'Overdue', value: invoices.filter(i => i.status === 'overdue').length, color: '#EF4444' },
    { name: 'Draft', value: invoices.filter(i => i.status === 'draft').length, color: '#6B7280' },
  ].filter(d => d.value > 0);

  const catSpend = budgetCategories.map((c, i) => ({ name: c.category, value: c.spent, color: COLORS[i % COLORS.length] }));
  const topVendors = [...vendors].filter(v => v.status === 'active').sort((a, b) => (b.monthlySpend || 0) - (a.monthlySpend || 0)).slice(0, 8);

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-gray-50">Reports & Analytics</h1><p className="text-sm text-gray-500">Procurement insights</p></div>
        <div className="flex gap-2">{[7, 30, 90].map(d => <button key={d} onClick={() => setRange(d)} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${range === d ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'text-gray-400 border border-transparent'}`}>{d}D</button>)}</div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {[
          { label: 'Total Spend YTD', value: fmt(totalSpend), icon: TrendingUp, color: 'from-indigo-500 to-indigo-600' },
          { label: 'Active Vendors', value: activeVendors, icon: Building2, color: 'from-blue-500 to-blue-600' },
          { label: 'RFQs Completed', value: completedRFQs, icon: FileText, color: 'from-emerald-500 to-emerald-600' },
          { label: 'Est. Savings', value: fmt(245000), icon: PiggyBank, color: 'from-amber-500 to-amber-600' },
        ].map((kpi, i) => (
          <div key={i} className="glass p-5">
            <div className={`h-1 w-12 rounded-full bg-gradient-to-r ${kpi.color} mb-3`} />
            <p className="text-xs text-gray-500 uppercase tracking-wider">{kpi.label}</p>
            <p className="text-2xl font-bold text-gray-50 mt-1">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Monthly Procurement Spend</h3>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <AreaChart data={monthlySpend}>
                <defs><linearGradient id="rptGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} /><stop offset="95%" stopColor="#6366F1" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" /><XAxis dataKey="month" tick={{ fill: '#9CA3AF', fontSize: 12 }} axisLine={false} /><YAxis tick={{ fill: '#9CA3AF', fontSize: 12 }} axisLine={false} tickFormatter={v => `₹${(v/100000).toFixed(0)}L`} />
                <Tooltip contentStyle={{ background: '#1a1f2e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="budget" stroke="#3B82F6" strokeWidth={2} strokeDasharray="5 5" fill="none" name="Budget" />
                <Area type="monotone" dataKey="actual" stroke="#6366F1" strokeWidth={2} fill="url(#rptGrad)" name="Actual" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Spend by Category</h3>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={catSpend} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" hide /><YAxis type="category" dataKey="name" width={90} tick={{ fill: '#9CA3AF', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1a1f2e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, fontSize: 12 }} formatter={v => fmt(v)} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>{catSpend.map((e, i) => <Cell key={i} fill={e.color} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Invoice Status</h3>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <PieChart><Pie data={invoiceStatusData} innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value">{invoiceStatusData.map((e, i) => <Cell key={i} fill={e.color} />)}</Pie><Tooltip contentStyle={{ background: '#1a1f2e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8 }} /></PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">{invoiceStatusData.map(d => <span key={d.name} className="flex items-center gap-1.5 text-xs text-gray-400"><div className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />{d.name} ({d.value})</span>)}</div>
        </div>

        <div className="card p-6">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Vendor Scorecard</h3>
          <div className="overflow-x-auto"><table className="data-table text-sm"><thead><tr><th>Vendor</th><th>Spend</th><th>On-Time</th><th>Rating</th></tr></thead>
            <tbody>{topVendors.map(v => <tr key={v.id}><td><Link to={`/vendors/${v.id}`} className="text-gray-200 hover:text-brand-400">{v.name}</Link></td><td className="text-gray-300">{fmt(v.monthlySpend || 0)}</td><td><span className={(v.onTimeDelivery || 0) >= 90 ? 'text-emerald-400' : 'text-amber-400'}>{v.onTimeDelivery || 0}%</span></td><td className="flex items-center gap-1"><Star className="w-3 h-3 text-amber-400 fill-amber-400" />{v.rating || 0}</td></tr>)}</tbody>
          </table></div>
        </div>
      </div>
    </div>
  );
}
