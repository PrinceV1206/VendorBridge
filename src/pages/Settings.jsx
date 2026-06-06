import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import useStore from '@/stores/useStore';
import { useAuthStore } from '@/store/authStore';
import api from '@/lib/api';

export default function Settings() {
  const currentUser = useStore(s => s.currentUser);
  // Setting the currentUser in the store is still required for UI state (e.g. name in header)
  // However, we persist the changes in the backend via API
  
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('profile');
  
  const [profile, setProfile] = useState({ name: '', phone: '', jobTitle: '' });
  const [org, setOrg] = useState({ companyName: '', industry: '', gst: '', pan: '', address: '' });
  const [notifs, setNotifs] = useState({ newQuotation: true, approvalRequired: true, invoiceOverdue: true, rfqDeadline: true, poAcknowledged: false });

  useEffect(() => {
    api.get('/settings')
      .then(res => {
        setOrg(res.organization);
        setNotifs(res.notifications);
        setProfile({
          name: currentUser?.name || '',
          phone: currentUser?.phone || '',
          jobTitle: currentUser?.jobTitle || ''
        });
      })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [currentUser]);

  const handleUpdateProfile = async () => {
    try {
      const updated = await api.put('/settings/profile', profile);
      const currentAuthUser = useAuthStore.getState().user;
      useAuthStore.getState().setAuth({ ...currentAuthUser, ...updated }, useAuthStore.getState().accessToken);
      toast.success('Profile updated!');
    } catch (err) { toast.error(err.message); }
  };

  const handleUpdateOrg = async () => {
    try {
      await api.put('/settings', { organization: org });
      toast.success('Organization settings saved!');
    } catch (err) { toast.error(err.message); }
  };
  
  const handleUpdateNotifs = async () => {
    try {
      await api.put('/settings', { notifications: notifs });
      toast.success('Notification preferences saved!');
    } catch (err) { toast.error(err.message); }
  };

  const initials = currentUser?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
  const TABS = ['profile', 'organization', 'notifications'];

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;

  return (
    <div className="animate-fade-in space-y-6">
      <div><h1 className="text-2xl font-bold text-gray-50">Settings</h1><p className="text-sm text-gray-500">Manage your account and preferences</p></div>

      <div className="flex gap-2 border-b border-dark-border pb-2">{TABS.map(t => <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium rounded-lg capitalize transition-all ${tab === t ? 'bg-brand-500/20 text-brand-400' : 'text-gray-500 hover:text-gray-300'}`}>{t}</button>)}</div>

      {tab === 'profile' && (
        <div className="card p-6 max-w-2xl animate-fade-in">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-2xl font-bold text-white">{initials}</div>
            <div><p className="text-lg font-semibold text-gray-100">{currentUser?.name}</p><p className="text-sm text-gray-500">{currentUser?.email}</p><span className="badge badge-brand text-xs capitalize mt-1">{currentUser?.role?.replace('_', ' ')}</span></div>
          </div>
          <div className="space-y-4">
            <div><label className="text-sm font-medium text-gray-300 mb-1 block">Full Name</label><input className="input" value={profile.name} onChange={e => setProfile(p => ({...p, name: e.target.value}))} /></div>
            <div><label className="text-sm font-medium text-gray-300 mb-1 block">Email</label><input className="input opacity-60 cursor-not-allowed" value={currentUser?.email} readOnly /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Phone</label><input className="input" value={profile.phone} onChange={e => setProfile(p => ({...p, phone: e.target.value}))} /></div>
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Job Title</label><input className="input" value={profile.jobTitle} onChange={e => setProfile(p => ({...p, jobTitle: e.target.value}))} /></div>
            </div>
            <button onClick={handleUpdateProfile} className="btn btn-primary">Update Profile</button>
          </div>
        </div>
      )}

      {tab === 'organization' && (
        <div className="card p-6 max-w-2xl animate-fade-in space-y-4">
          <div><label className="text-sm font-medium text-gray-300 mb-1 block">Company Name</label><input className="input" value={org.companyName} onChange={e => setOrg(o => ({...o, companyName: e.target.value}))} /></div>
          <div><label className="text-sm font-medium text-gray-300 mb-1 block">Industry</label><select className="input" value={org.industry} onChange={e => setOrg(o => ({...o, industry: e.target.value}))}>{['Technology', 'Manufacturing', 'Healthcare', 'Retail', 'Construction'].map(i => <option key={i}>{i}</option>)}</select></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-sm font-medium text-gray-300 mb-1 block">GST</label><input className="input font-mono" value={org.gst} onChange={e => setOrg(o => ({...o, gst: e.target.value}))} /></div>
            <div><label className="text-sm font-medium text-gray-300 mb-1 block">PAN</label><input className="input font-mono" value={org.pan} onChange={e => setOrg(o => ({...o, pan: e.target.value}))} /></div>
          </div>
          <div><label className="text-sm font-medium text-gray-300 mb-1 block">Address</label><textarea className="input min-h-[80px]" value={org.address} onChange={e => setOrg(o => ({...o, address: e.target.value}))} /></div>
          <button onClick={handleUpdateOrg} className="btn btn-primary">Save Settings</button>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="card p-6 max-w-2xl animate-fade-in space-y-4">
          {[
            { key: 'newQuotation', label: 'New quotation received', desc: 'Get notified when a vendor submits a quotation' },
            { key: 'approvalRequired', label: 'Approval required', desc: 'Notify when an item needs your approval' },
            { key: 'invoiceOverdue', label: 'Invoice overdue', desc: 'Alert when invoices become overdue' },
            { key: 'rfqDeadline', label: 'RFQ deadline approaching', desc: 'Remind before RFQ deadlines' },
            { key: 'poAcknowledged', label: 'PO acknowledged', desc: 'Notify when vendor acknowledges a PO' },
          ].map(n => (
            <div key={n.key} className="flex items-center justify-between py-3 border-b border-dark-border last:border-0">
              <div><p className="text-sm font-medium text-gray-200">{n.label}</p><p className="text-xs text-gray-500">{n.desc}</p></div>
              <button onClick={() => setNotifs(x => ({...x, [n.key]: !x[n.key]}))} className={`w-11 h-6 rounded-full transition-all duration-200 ${notifs[n.key] ? 'bg-brand-500' : 'bg-dark-surface'}`}>
                <div className={`w-5 h-5 rounded-full bg-white shadow transition-all duration-200 ${notifs[n.key] ? 'translate-x-[22px]' : 'translate-x-[2px]'}`} />
              </button>
            </div>
          ))}
          <button onClick={handleUpdateNotifs} className="btn btn-primary">Save Preferences</button>
        </div>
      )}
    </div>
  );
}
