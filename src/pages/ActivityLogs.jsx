import { useState, useEffect } from 'react';
import { Activity, FileText, Building2, ShoppingCart, Receipt, CheckSquare, Bell, CheckCheck, Download } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const MODULE_ICONS = { RFQ: FileText, Vendor: Building2, PO: ShoppingCart, Invoice: Receipt, Approval: CheckSquare, User: Activity };
const MODULE_COLORS = { RFQ: 'text-blue-400 bg-blue-500/20', Vendor: 'text-emerald-400 bg-emerald-500/20', PO: 'text-indigo-400 bg-indigo-500/20', Invoice: 'text-amber-400 bg-amber-500/20', Approval: 'text-purple-400 bg-purple-500/20', User: 'text-gray-400 bg-gray-500/20' };
const MODULES = ['All', 'RFQ', 'Vendor', 'PO', 'Invoice', 'Approval'];

export default function ActivityLogs() {
  const [activities, setActivities] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState('All');
  const [showCount, setShowCount] = useState(20);

  useEffect(() => {
    Promise.all([api.get('/activities'), api.get('/notifications'), api.get('/settings/users')])
      .then(([a, n, u]) => { setActivities(a); setNotifications(n); setUsers(u); })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const markNotificationRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (err) { toast.error(err.message); }
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (err) { toast.error(err.message); }
  };

  const handleExport = async () => {
    try {
      await api.download('/activities/export/csv', 'activity_logs.csv');
    } catch (err) { toast.error('Export failed: ' + err.message); }
  };

  const filtered = activities.filter(a => moduleFilter === 'All' || a.module === moduleFilter).slice(0, showCount);
  const unreadCount = notifications.filter(n => !n.read).length;

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-gray-50">Activity Logs</h1><p className="text-sm text-gray-500">Track all system activity</p></div>
        <button onClick={handleExport} className="btn btn-secondary"><Download className="w-4 h-4" /> Export Logs CSV</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timeline */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center gap-2 mb-4 flex-wrap">{MODULES.map(m => <button key={m} onClick={() => setModuleFilter(m)} className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${moduleFilter === m ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'text-gray-500 border border-dark-border hover:text-gray-300'}`}>{m}</button>)}</div>

          <div className="space-y-0">
            {filtered.length === 0 ? <p className="text-center text-gray-500 py-8">No activity found</p> : filtered.map((a, i) => {
              const Icon = MODULE_ICONS[a.module] || Activity;
              const color = MODULE_COLORS[a.module] || MODULE_COLORS.User;
              const user = users.find(u => u.id === a.userId);
              return (
                <div key={a.id || i} className="flex gap-3 py-3 border-b border-dark-border/50 last:border-0 group hover:bg-white/[0.02] px-2 rounded-lg transition-colors">
                  <div className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${color}`}><Icon className="w-4 h-4" /></div>
                    {i < filtered.length - 1 && <div className="w-0.5 flex-1 bg-dark-border/50 mt-1" />}
                  </div>
                  <div className="flex-1 min-w-0 pb-1">
                    <div className="flex items-center gap-2">
                      {user && <span className="text-sm font-medium text-gray-200">{user.name}</span>}
                      <span className="text-sm text-gray-400">{a.action}</span>
                      <span className="text-sm text-brand-400 font-medium truncate">{a.entityName}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="badge badge-brand text-[9px]">{a.module}</span>
                      <span className="text-[11px] text-gray-600">{a.timestamp ? formatDistanceToNow(new Date(a.timestamp), { addSuffix: true }) : ''}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {filtered.length >= showCount && <button onClick={() => setShowCount(c => c + 20)} className="btn btn-secondary btn-sm mt-4 w-full">Load More</button>}
        </div>

        {/* Notifications */}
        <div className="card p-5 h-fit">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-300">Notifications {unreadCount > 0 && <span className="badge badge-brand text-[10px] ml-1">{unreadCount}</span>}</h3>
            {unreadCount > 0 && <button onClick={markAllNotificationsRead} className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1"><CheckCheck className="w-3 h-3" /> Mark all read</button>}
          </div>
          <div className="space-y-2 max-h-[500px] overflow-y-auto">
            {notifications.length === 0 ? <p className="text-center text-gray-500 text-sm py-8">No notifications</p> : notifications.slice(0, 20).map(n => (
              <button key={n.id} onClick={() => markNotificationRead(n.id)} className={`w-full text-left p-3 rounded-lg transition-all hover:bg-white/5 ${!n.read ? 'border-l-2 border-l-brand-500 bg-brand-500/5' : 'border-l-2 border-l-transparent'}`}>
                <div className="flex items-start gap-2">
                  <Bell className={`w-4 h-4 mt-0.5 flex-shrink-0 ${!n.read ? 'text-brand-400' : 'text-gray-600'}`} />
                  <div>
                    <p className={`text-sm font-medium ${!n.read ? 'text-gray-200' : 'text-gray-400'}`}>{n.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{n.description}</p>
                    <p className="text-[10px] text-gray-600 mt-1">{n.createdAt ? formatDistanceToNow(new Date(n.createdAt), { addSuffix: true }) : ''}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
