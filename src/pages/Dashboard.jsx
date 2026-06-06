import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, FileText, Clock, PiggyBank, IndianRupee, Plus, Building2, ClipboardCheck, BarChart3, X, Star, ArrowRight } from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line } from 'recharts';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import useStore from '@/stores/useStore';
import api from '@/lib/api';

const COLORS = ['#6366F1', '#8B5CF6', '#10B981', '#F59E0B', '#3B82F6'];
const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');

export default function Dashboard() {
  const currentUser = useStore(s => s.currentUser);
  const [loading, setLoading] = useState(true);
  const [rfqs, setRfqs] = useState([]);
  const [orders, setOrders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [monthlySpend, setMonthlySpend] = useState([]);
  const [budgetCategories, setBudgetCategories] = useState([]);
  const [showBanner, setShowBanner] = useState(true);
  const [activityTab, setActivityTab] = useState('pos');

  useEffect(() => {
    api.get('/reports/dashboard')
      .then(data => {
        setRfqs(data.rfqs || []);
        setOrders(data.orders || []);
        setVendors(data.vendors || []);
        setApprovals(data.approvals || []);
        setInvoices(data.invoices || []);
        setMonthlySpend(data.monthlySpend || []);
        setBudgetCategories(data.budgetCategories || []);
      })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}>
      <div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} />
    </div>
  );

  const role = currentUser?.role;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const pendingCount = approvals.filter(a => a.status === 'pending').length;
  const openRFQs = rfqs.filter(r => r.status === 'open').length;
  const totalBudget = budgetCategories.reduce((s, c) => s + c.budget, 0);
  const totalSpent = budgetCategories.reduce((s, c) => s + c.spent, 0);
  const budgetPct = Math.round((totalSpent / totalBudget) * 100) || 0;
  const lastMonthActual = monthlySpend[monthlySpend.length - 2]?.actual || 0;
  const thisMonthActual = monthlySpend[monthlySpend.length - 1]?.actual || 0;
  const spendTrend = lastMonthActual ? Math.round(((thisMonthActual - lastMonthActual) / lastMonthActual) * 100) : 0;

  const categoryData = budgetCategories.map((c, i) => ({ name: c.category, value: c.spent, color: COLORS[i] }));
  const funnelData = [
    { name: 'RFQs Created', value: rfqs.length },
    { name: 'Quotes Received', value: rfqs.filter(r => r.status !== 'draft').length },
    { name: 'Approved', value: approvals.filter(a => a.status === 'approved').length },
    { name: 'PO Issued', value: orders.filter(o => o.status !== 'draft' && o.status !== 'cancelled').length },
  ];

  const topVendors = [...vendors].filter(v => v.status === 'active').sort((a, b) => (b.monthlySpend || 0) - (a.monthlySpend || 0)).slice(0, 5);
  const recentPOs = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
  const recentRFQs = [...rfqs].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
  const pendingApprovals = approvals.filter(a => a.status === 'pending').slice(0, 5);

  const statusBadge = (status) => {
    const map = { open: 'badge-info', draft: 'badge-neutral', closed: 'badge-neutral', awarded: 'badge-success', issued: 'badge-info', delivered: 'badge-success', acknowledged: 'badge-brand', cancelled: 'badge-danger', pending: 'badge-warning', approved: 'badge-success', rejected: 'badge-danger' };
    return <span className={`badge ${map[status] || 'badge-neutral'}`}>{status}</span>;
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload) return null;
    return (
      <div className="glass p-3 text-xs" style={{ background: '#18181B', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}>
        <p className="font-semibold text-gray-200 mb-1" style={{ fontFamily: 'Inter' }}>{label}</p>
        {payload.map((p, i) => <p key={i} style={{ color: p.color, fontFamily: 'Inter' }}>{p.name}: {fmt(p.value)}</p>)}
      </div>
    );
  };

  const dummySparklineData = [ { v: 4 }, { v: 7 }, { v: 2 }, { v: 8 }, { v: 6 }, { v: 9 } ];

  return (
    <div className="page-enter relative overflow-hidden" style={{ minHeight: 'calc(100vh - 80px)' }}>
      <div className="ambient-glow"></div>
      
      <div className="space-y-6 relative z-10">
        {/* Welcome Banner */}
        {showBanner && (
          <div className="glass p-5 flex items-center justify-between animate-slide-up">
            <div>
              <h2 className="text-xl font-bold text-gray-50">{greeting}, {currentUser?.name?.split(' ')[0]} 👋</h2>
              <p className="text-sm text-gray-400 mt-1">{format(new Date(), 'EEEE, MMMM d, yyyy')} · <span className="badge badge-neutral text-[10px]">{role?.replace('_', ' ')}</span></p>
              {role === 'manager' && pendingCount > 0 && (
                <Link to="/approvals" className="text-sm text-amber-400 hover:text-amber-300 mt-2 inline-flex items-center gap-1">You have {pendingCount} approvals waiting. Review now <ArrowRight className="w-3.5 h-3.5" /></Link>
              )}
            </div>
            <button onClick={() => setShowBanner(false)} className="p-1 text-gray-500 hover:text-gray-300"><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: 'Total Spend This Month', value: fmt(thisMonthActual), icon: IndianRupee, trend: spendTrend, colorHex: '#6366F1' },
            { label: 'Active RFQs', value: openRFQs, icon: FileText, sub: `${rfqs.filter(r => r.status === 'open').length} open`, colorHex: '#3B82F6' },
            { label: 'Pending Approvals', value: pendingCount, icon: Clock, sub: pendingCount > 0 ? 'Needs attention' : 'All clear', colorHex: '#F59E0B', isPending: true },
            { label: 'Cost Savings', value: fmt(245000), icon: PiggyBank, sub: 'vs highest quotes', colorHex: '#10B981' },
          ].map((kpi, i) => (
            <div key={i} 
              className={`card p-[20px] transition-all duration-200 group flex flex-col justify-between`}
              style={kpi.isPending && pendingCount > 0 ? {
                background: 'linear-gradient(#111115, #111115) padding-box, linear-gradient(135deg, #6366F1, #8B5CF6) border-box',
                border: '1px solid transparent',
              } : {}}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <p className="text-[11px] text-[#888888] uppercase tracking-[0.06em] font-medium" style={{ fontFamily: 'Inter' }}>{kpi.label}</p>
                  <p className="text-kpi mt-1">{kpi.value}</p>
                  {kpi.trend !== undefined && (
                    <div className={`flex items-center gap-1 mt-1 text-[12px] ${kpi.trend >= 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                      {kpi.trend >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                      <span>{Math.abs(kpi.trend)}% vs last month</span>
                    </div>
                  )}
                  {kpi.sub && !kpi.trend && <p className="text-[12px] text-[#888888] mt-1">{kpi.sub}</p>}
                </div>
                <div className="w-[36px] h-[36px] rounded-full flex items-center justify-center flex-shrink-0" style={{ background: `${kpi.colorHex}26` }}>
                  <kpi.icon className="w-4 h-4" style={{ color: kpi.colorHex }} />
                </div>
              </div>
              
              <div style={{ width: '100%', height: 40, marginTop: 'auto' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dummySparklineData}>
                    <Line type="monotone" dataKey="v" stroke={kpi.colorHex} strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>

        {/* Budget + Funnel */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 card p-6">
            <h3 className="text-[14px] font-semibold text-gray-100 mb-4" style={{ fontFamily: 'Plus Jakarta Sans' }}>Monthly Budget Tracker</h3>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm"><span className="text-gray-400">Overall</span><span className="text-gray-300">{fmt(totalSpent)} / {fmt(totalBudget)}</span></div>
              <div className="h-3 rounded-full bg-white/5 overflow-hidden border border-white/5"><div className={`h-full rounded-full transition-all ${budgetPct > 100 ? 'bg-red-500' : 'bg-indigo-500'}`} style={{ width: `${Math.min(budgetPct, 100)}%` }} /></div>
              <p className="text-xs text-gray-500">{budgetPct}% utilized · Remaining: {fmt(Math.max(totalBudget - totalSpent, 0))}</p>
            </div>
            <div className="space-y-3 mt-6">
              {budgetCategories.slice(0, 4).map((cat, i) => {
                const pct = cat.budget > 0 ? Math.round((cat.spent / cat.budget) * 100) : 0;
                return (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex justify-between text-xs"><span className="text-gray-400">{cat.category}</span><span className={pct > 100 ? 'text-red-400' : 'text-gray-400'}>{fmt(cat.spent)} / {fmt(cat.budget)}</span></div>
                    <div className="h-2 rounded-full bg-white/5 overflow-hidden"><div className="h-full rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%`, background: pct > 100 ? '#EF4444' : COLORS[i] }} /></div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="lg:col-span-2 card p-6">
            <h3 className="text-[14px] font-semibold text-gray-100 mb-4" style={{ fontFamily: 'Plus Jakarta Sans' }}>Procurement Funnel</h3>
            <div style={{ width: '100%', height: 250 }}>
              <ResponsiveContainer>
                <BarChart data={funnelData} layout="vertical" margin={{ left: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={110} tick={{ fill: '#888888', fontSize: 12, fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(255,255,255,0.02)' }} contentStyle={{ background: '#18181B', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 12, fontFamily: 'Inter' }} />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                    {funnelData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 card p-6">
            <h3 className="text-[14px] font-semibold text-gray-100 mb-4" style={{ fontFamily: 'Plus Jakarta Sans' }}>Monthly Spend Trend</h3>
            <div style={{ width: '100%', minHeight: 280 }}>
              <ResponsiveContainer>
                <AreaChart data={monthlySpend} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                  <defs>
                    <linearGradient id="gradActual" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} /><stop offset="95%" stopColor="#6366F1" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: '#888888', fontSize: 12, fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#888888', fontSize: 12, fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/100000).toFixed(0)}L`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="budget" stroke="#8B5CF6" strokeWidth={2} strokeDasharray="5 5" fill="none" name="Budget" />
                  <Area type="monotone" dataKey="actual" stroke="#6366F1" strokeWidth={2} fill="url(#gradActual)" name="Actual" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="lg:col-span-2 card p-6">
            <h3 className="text-[14px] font-semibold text-gray-100 mb-4" style={{ fontFamily: 'Plus Jakarta Sans' }}>Spend by Category</h3>
            <div style={{ width: '100%', minHeight: 220 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={categoryData} innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value" stroke="none">
                    {categoryData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#18181B', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 12, fontFamily: 'Inter' }} formatter={v => fmt(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-3 mt-4 justify-center">
              {categoryData.map(c => (
                <div key={c.name} className="flex items-center gap-1.5 text-xs text-[#888888] font-medium">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />{c.name}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Activity + Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 card p-6">
            <div className="flex items-center gap-4 mb-4 border-b border-white/5 pb-3">
              {[{ key: 'pos', label: 'Recent POs' }, { key: 'rfqs', label: 'Recent RFQs' }, { key: 'approvals', label: 'Pending Approvals' }].map(t => (
                <button key={t.key} onClick={() => setActivityTab(t.key)} className={`text-sm font-medium pb-1 transition-colors ${activityTab === t.key ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-gray-500 hover:text-gray-300'}`}>{t.label}</button>
              ))}
            </div>
            <div className="table-wrapper">
              <table className="table-premium">
                <thead>
                  <tr>
                    <th>{activityTab === 'approvals' ? 'ID' : '#'}</th>
                    <th>{activityTab === 'pos' ? 'Vendor' : activityTab === 'rfqs' ? 'Title' : 'Type'}</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(activityTab === 'pos' ? recentPOs : activityTab === 'rfqs' ? recentRFQs : pendingApprovals).map(item => (
                    <tr key={item.id}>
                      <td className="text-ref text-indigo-400">{item.number}</td>
                      <td className="text-data">{activityTab === 'pos' ? vendors.find(v => v.id === item.vendorId)?.name : activityTab === 'rfqs' ? item.title?.slice(0, 30) : item.type?.replace('_', ' ')}</td>
                      <td className="text-data">{fmt(item.amount || item.budgetEstimate || 0)}</td>
                      <td>{statusBadge(item.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Link to={activityTab === 'pos' ? '/orders' : activityTab === 'rfqs' ? '/rfq' : '/approvals'} className="text-xs text-indigo-400 hover:text-indigo-300 mt-4 inline-flex items-center gap-1 font-medium">View All <ArrowRight className="w-3 h-3" /></Link>
          </div>

          <div className="lg:col-span-2">
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'New RFQ', desc: 'Create a request', icon: Plus, path: '/rfq/create', color: 'text-indigo-400', roles: ['admin', 'procurement_officer'] },
                { label: 'Add Vendor', desc: 'Register supplier', icon: Building2, path: '/vendors/new', color: 'text-blue-400', roles: ['admin', 'procurement_officer'] },
                { label: 'Approvals', desc: 'Review pending', icon: ClipboardCheck, path: '/approvals', color: 'text-amber-400', roles: ['admin', 'manager'] },
                { label: 'Reports', desc: 'View analytics', icon: BarChart3, path: '/reports', color: 'text-emerald-400', roles: ['admin', 'procurement_officer', 'manager'] },
              ].filter(a => a.roles.includes(role)).map(action => (
                <Link key={action.label} to={action.path} className="card p-4 hover:shadow-[0_4px_20px_rgba(0,0,0,0.6)] transition-all duration-200 group border border-white/5">
                  <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-3">
                    <action.icon className={`w-5 h-5 ${action.color}`} />
                  </div>
                  <p className="text-[13px] font-semibold text-gray-200" style={{ fontFamily: 'Plus Jakarta Sans' }}>{action.label}</p>
                  <p className="text-[11px] text-[#888888] mt-0.5">{action.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Vendor Scorecard */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-gray-100" style={{ fontFamily: 'Plus Jakarta Sans' }}>Top Vendors by Spend</h3>
            <Link to="/reports" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-medium">View Full Scorecard <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="table-wrapper">
            <table className="table-premium">
              <thead><tr><th>Vendor</th><th>Category</th><th>Spend</th><th>On-Time %</th><th>Rating</th><th>Trend</th></tr></thead>
              <tbody>
                {topVendors.map(v => (
                  <tr key={v.id}>
                    <td>
                      <Link to={`/vendors/${v.id}`} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-[11px] font-bold text-indigo-400">{v.name[0]}</div>
                        <span className="font-medium text-gray-200">{v.name}</span>
                      </Link>
                    </td>
                    <td>{v.category?.map(c => <span key={c} className="badge badge-brand text-[10px] mr-1">{c}</span>)}</td>
                    <td className="text-data">{fmt(v.monthlySpend || 0)}</td>
                    <td><span className={v.onTimeDelivery >= 90 ? 'text-emerald-400' : v.onTimeDelivery >= 70 ? 'text-amber-400' : 'text-red-400'}>{v.onTimeDelivery}%</span></td>
                    <td className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /><span className="text-gray-300">{v.rating}</span></td>
                    <td>{(v.monthlySpend || 0) > 100000 ? <TrendingUp className="w-4 h-4 text-emerald-400" /> : <TrendingDown className="w-4 h-4 text-red-400" />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
