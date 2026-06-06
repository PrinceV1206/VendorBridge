import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, Bell, ChevronDown, User, Settings, LogOut, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import useStore from '@/stores/useStore';
import api from '@/lib/api';

const ROUTE_TITLES = {
  '/dashboard': 'Dashboard', '/vendors': 'Vendors', '/vendors/new': 'Add Vendor', '/rfq': 'RFQs', '/rfq/create': 'Create RFQ',
  '/quotations': 'Quotations', '/approvals': 'Approvals', '/orders': 'Purchase Orders', '/invoices': 'Invoices',
  '/logs': 'Activity Logs', '/reports': 'Reports & Analytics', '/settings': 'Settings',
};

const COMMAND_ITEMS = [
  { label: 'Go to Dashboard', path: '/dashboard', section: 'Navigation' },
  { label: 'Go to Vendors', path: '/vendors', section: 'Navigation' },
  { label: 'Go to RFQs', path: '/rfq', section: 'Navigation' },
  { label: 'Go to Approvals', path: '/approvals', section: 'Navigation' },
  { label: 'Go to Purchase Orders', path: '/orders', section: 'Navigation' },
  { label: 'Create New RFQ', path: '/rfq/create', section: 'Actions' },
  { label: 'Add New Vendor', path: '/vendors/new', section: 'Actions' },
  { label: 'View Reports', path: '/reports', section: 'Actions' },
];

export default function Header({ collapsed }) {
  const location = useLocation();
  const navigate = useNavigate();
  const currentUser = useStore(s => s.currentUser);
  const logout = useStore(s => s.logout);
  const switchRole = useStore(s => s.switchRole);

  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const dropdownRef = useRef(null);
  const paletteInputRef = useRef(null);
  const [isAnimatingBell, setIsAnimatingBell] = useState(false);

  useEffect(() => {
    api.get('/notifications')
      .then(data => {
        const unread = Array.isArray(data) ? data.filter(n => !n.read).length : 0;
        if (unread > unreadCount) {
          setIsAnimatingBell(true);
          setTimeout(() => setIsAnimatingBell(false), 400);
        }
        setUnreadCount(unread);
      })
      .catch(err => toast.error(err.message));
  }, [currentUser?.role]);

  const pathKey = Object.keys(ROUTE_TITLES).find(k => location.pathname === k) || Object.keys(ROUTE_TITLES).find(k => location.pathname.startsWith(k));
  const pageTitle = ROUTE_TITLES[pathKey] || 'VendorBridge';

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setShowPalette(true); }
      if (e.key === 'Escape') { setShowPalette(false); setShowDropdown(false); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => { if (showPalette && paletteInputRef.current) paletteInputRef.current.focus(); }, [showPalette]);

  useEffect(() => {
    const handler = (e) => { if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowDropdown(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filteredCommands = COMMAND_ITEMS.filter(c => c.label.toLowerCase().includes(paletteQuery.toLowerCase()));
  const initials = currentUser?.name?.split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase() || '?';

  const handlePaletteSelect = (item) => { navigate(item.path); setShowPalette(false); setPaletteQuery(''); };

  return (
    <>
      <header className="header" style={{ left: collapsed ? '64px' : '240px' }}>
        <h1 className="text-[15px] font-semibold text-gray-100 tracking-tight" style={{ fontFamily: 'Plus Jakarta Sans', letterSpacing: '-0.02em' }}>
          {pageTitle}
        </h1>

        <div className="ml-auto flex items-center gap-4">
          {/* Search Trigger */}
          <button onClick={() => setShowPalette(true)} className="btn-secondary h-8 hidden sm:flex items-center justify-between w-[220px] px-3 !py-0 text-left">
            <div className="flex items-center gap-2 text-gray-400">
              <Search className="w-4 h-4" />
              <span className="text-[13px] font-normal">Search...</span>
            </div>
            <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 border border-white/10 text-gray-400 font-mono">⌘K</kbd>
          </button>
          
          <button onClick={() => setShowPalette(true)} className="btn-ghost sm:hidden">
            <Search className="w-4 h-4" />
          </button>

          {/* Notifications */}
          <button onClick={() => navigate('/logs')} className={`btn-ghost relative ${isAnimatingBell ? 'animate-[wiggle_400ms_ease-in-out]' : ''}`}>
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border-[1.5px] border-[#0A0A0A] shadow-[0_0_10px_rgba(239,68,68,0.6)]"></span>
            )}
          </button>

          {/* User Dropdown */}
          <div ref={dropdownRef} className="relative ml-2">
            <button onClick={() => setShowDropdown(!showDropdown)} className="flex items-center gap-2 p-1 rounded-full hover:bg-white/5 transition-all">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-[11px] font-bold shadow-[0_0_10px_rgba(99,102,241,0.2)]">
                {initials}
              </div>
            </button>

            {showDropdown && (
              <div className="dropdown-menu absolute right-0 top-full mt-2 z-50">
                <div className="px-3 py-2 border-b border-white/10 mb-1">
                  <p className="text-[13px] font-semibold text-gray-200" style={{ fontFamily: 'Plus Jakarta Sans' }}>{currentUser?.name}</p>
                  <p className="text-[11px] text-gray-500">{currentUser?.email}</p>
                  <div className="mt-2"><span className="badge badge-brand">{currentUser?.role?.replace('_', ' ')}</span></div>
                </div>
                <div className="py-1">
                  <button onClick={() => { navigate('/settings'); setShowDropdown(false); }} className="dropdown-item"><User className="w-4 h-4" /> My Profile</button>
                  <button onClick={() => { navigate('/settings'); setShowDropdown(false); }} className="dropdown-item"><Settings className="w-4 h-4" /> Settings</button>
                </div>
                <div className="dropdown-divider"></div>
                <div className="py-1">
                  <p className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-gray-500 font-semibold">Switch Role</p>
                  {['admin', 'procurement_officer', 'manager', 'vendor'].map(r => (
                    <button key={r} onClick={() => { switchRole(r); setShowDropdown(false); }} className={`dropdown-item ${currentUser?.role === r ? '!text-indigo-400 bg-indigo-500/10' : ''}`}>
                      <Users className="w-4 h-4" /> {r.replace('_', ' ')}
                    </button>
                  ))}
                </div>
                <div className="dropdown-divider"></div>
                <div className="py-1">
                  <button onClick={() => { logout(); navigate('/login'); }} className="dropdown-item danger"><LogOut className="w-4 h-4" /> Sign Out</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Command Palette Modal */}
      {showPalette && (
        <div className="modal-overlay" onClick={() => setShowPalette(false)}>
          <div className="modal-content !max-w-2xl !p-0 !mt-[-20vh]" onClick={e => e.stopPropagation()}>
            <div className="p-4 border-b border-white/10 flex items-center gap-3 bg-white/[0.02]">
              <Search className="w-5 h-5 text-indigo-400" />
              <input ref={paletteInputRef} className="flex-1 bg-transparent border-none outline-none text-[15px] text-gray-200 placeholder-gray-500 font-medium" placeholder="Type a command or search..." value={paletteQuery} onChange={e => { setPaletteQuery(e.target.value); setSelectedIdx(0); }}
                onKeyDown={e => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx(i => Math.min(i + 1, filteredCommands.length - 1)); }
                  if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIdx(i => Math.max(i - 1, 0)); }
                  if (e.key === 'Enter' && filteredCommands[selectedIdx]) handlePaletteSelect(filteredCommands[selectedIdx]);
                }} />
              <kbd className="text-[10px] px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-500 font-mono">ESC</kbd>
            </div>
            
            <div className="max-h-[320px] overflow-y-auto py-2">
              {filteredCommands.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-gray-500 text-sm">No results found for "{paletteQuery}"</p>
                </div>
              ) : (
                filteredCommands.map((item, i) => (
                  <button key={item.label} onClick={() => handlePaletteSelect(item)}
                    className={`w-full flex items-center justify-between px-4 py-3 text-sm transition-colors border-l-2 ${i === selectedIdx ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500' : 'text-gray-300 hover:bg-white/5 border-transparent'}`}>
                    <span className="font-medium">{item.label}</span>
                    <span className="text-[11px] text-gray-500">{item.section}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
