import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Building2, FileText, MessageSquare, CheckSquare, ShoppingCart, Receipt, Activity, BarChart3, Settings, ChevronLeft, ChevronRight, LogOut, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import useStore from '@/stores/useStore';
import api from '@/lib/api';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'procurement_officer', 'manager', 'vendor'] },
  { path: '/vendors', label: 'Vendors', icon: Building2, roles: ['admin', 'procurement_officer'] },
  { path: '/rfq', label: 'RFQs', icon: FileText, roles: ['admin', 'procurement_officer', 'manager', 'vendor'], vendorLabel: 'My RFQs' },
  { path: '/quotations', label: 'Quotations', icon: MessageSquare, roles: ['admin', 'procurement_officer', 'manager', 'vendor'], vendorLabel: 'My Quotations' },
  { path: '/approvals', label: 'Approvals', icon: CheckSquare, roles: ['admin', 'procurement_officer', 'manager'], showBadge: true },
  { path: '/orders', label: 'Purchase Orders', icon: ShoppingCart, roles: ['admin', 'procurement_officer', 'vendor'], vendorLabel: 'My POs' },
  { path: '/invoices', label: 'Invoices', icon: Receipt, roles: ['admin', 'procurement_officer'] },
  { path: '/logs', label: 'Activity Logs', icon: Activity, roles: ['admin', 'procurement_officer'] },
  { path: '/reports', label: 'Reports', icon: BarChart3, roles: ['admin', 'procurement_officer', 'manager'] },
];

export default function Sidebar({ collapsed, setCollapsed }) {
  const navigate = useNavigate();
  const currentUser = useStore(s => s.currentUser);
  const logout = useStore(s => s.logout);
  const role = currentUser?.role || 'admin';

  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    api.get('/approvals?status=pending')
      .then(data => {
        const count = Array.isArray(data) ? data.length : 0;
        setPendingCount(count);
      })
      .catch(err => toast.error(err.message));
  }, [role]);

  const handleLogout = () => { logout(); navigate('/login'); };
  const initials = currentUser?.name?.split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase() || '?';

  const filteredItems = NAV_ITEMS.filter(item => item.roles.includes(role));

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Logo */}
      <div className={`h-[64px] flex items-center border-b border-white/5 flex-shrink-0 ${collapsed ? 'justify-center px-2' : 'px-5 gap-3'}`}>
        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
          <Zap className="w-4 h-4 text-indigo-400" />
        </div>
        {!collapsed && (
          <span className="text-[17px] tracking-tight whitespace-nowrap" style={{ fontFamily: 'Plus Jakarta Sans', fontWeight: 700 }}>
            <span className="text-gradient">Vendor</span><span className="text-white">Bridge</span>
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 overflow-y-auto space-y-0.5">
        {!collapsed && <div className="nav-label">Main Menu</div>}
        {filteredItems.map((item, i) => {
          // Just injecting a split for visual grouping if wanted, but keeping it simple
          if (!collapsed && item.label === 'Approvals') {
            return (
              <div key="group2">
                <div className="nav-label mt-4">Procurement</div>
                <NavLink to={item.path} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''} ${collapsed ? 'justify-center !px-0' : ''}`}>
                  <span className="nav-icon"><item.icon className="w-4 h-4 flex-shrink-0" /></span>
                  {!collapsed && <span className="truncate flex-1">{role === 'vendor' && item.vendorLabel ? item.vendorLabel : item.label}</span>}
                  {item.showBadge && pendingCount > 0 && !collapsed && (
                    <span className="bg-indigo-500/20 text-indigo-400 text-[10px] px-1.5 py-0.5 rounded font-bold border border-indigo-500/20">{pendingCount}</span>
                  )}
                  {item.showBadge && pendingCount > 0 && collapsed && (
                    <span className="absolute right-2 top-2 w-2 h-2 rounded-full bg-indigo-500"></span>
                  )}
                </NavLink>
              </div>
            );
          }

          return (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''} ${collapsed ? 'justify-center !px-0 relative' : ''}`}>
              <span className="nav-icon"><item.icon className="w-4 h-4 flex-shrink-0" /></span>
              {!collapsed && <span className="truncate flex-1">{role === 'vendor' && item.vendorLabel ? item.vendorLabel : item.label}</span>}
              {item.showBadge && pendingCount > 0 && !collapsed && (
                <span className="bg-indigo-500/20 text-indigo-400 text-[10px] px-1.5 py-0.5 rounded font-bold border border-indigo-500/20">{pendingCount}</span>
              )}
              {item.showBadge && pendingCount > 0 && collapsed && (
                <span className="absolute right-2 top-2 w-2 h-2 rounded-full bg-indigo-500"></span>
              )}
            </NavLink>
          );
        })}

        {!collapsed && role === 'admin' && <div className="nav-label mt-4">System</div>}
        {role === 'admin' && (
          <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''} ${collapsed ? 'justify-center !px-0' : ''}`}>
            <span className="nav-icon"><Settings className="w-4 h-4 flex-shrink-0" /></span>
            {!collapsed && <span>Settings</span>}
          </NavLink>
        )}
      </nav>

      {/* User Info */}
      {!collapsed ? (
        <div className="p-4 border-t border-white/5 mx-2 mb-2 bg-white/5 rounded-xl border border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0 shadow-[0_0_15px_rgba(99,102,241,0.3)]">{initials}</div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-gray-100 truncate" style={{ fontFamily: 'Plus Jakarta Sans' }}>{currentUser?.name}</p>
              <p className="badge badge-neutral text-[9px] mt-1">{role?.replace('_', ' ')}</p>
            </div>
            <button onClick={handleLogout} className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors" title="Sign out">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="p-2 border-t border-white/5 flex justify-center mb-2">
           <button onClick={handleLogout} className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors" title="Sign out">
              <LogOut className="w-4 h-4" />
            </button>
        </div>
      )}

      {/* Collapse Toggle */}
      <button onClick={() => setCollapsed(!collapsed)} className="h-10 flex items-center justify-center border-t border-white/5 text-gray-500 hover:text-gray-300 hover:bg-white/5 transition-colors absolute bottom-[80px] w-full" style={{bottom: collapsed ? '60px' : '90px'}}>
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </aside>
  );
}
