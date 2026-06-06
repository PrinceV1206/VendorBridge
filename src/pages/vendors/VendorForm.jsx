import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, ArrowLeft, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';

const CATEGORIES = ['IT', 'Electronics', 'Office Supplies', 'Logistics', 'Construction', 'Packaging', 'Printing', 'IT Security', 'Furniture', 'Marketing'];
const STATES = ['Maharashtra', 'Delhi', 'Karnataka', 'Tamil Nadu', 'Telangana', 'Gujarat', 'Rajasthan', 'Uttar Pradesh', 'West Bengal', 'Kerala'];
const TABS = ['Basic Info', 'Contact', 'GST & Finance', 'Notes'];

export default function VendorForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState(0);
  const [form, setForm] = useState({
    name: '', category: [], status: 'active', description: '',
    contactPerson: '', email: '', phone: '', altPhone: '', website: '',
    address: { line1: '', line2: '', city: '', state: '', pin: '' },
    gst: '', pan: '', taxCategory: 'Regular', bankName: '', accountNumber: '', ifsc: '',
    rating: 0, tags: [], notes: '',
  });

  useEffect(() => {
    if (!id) return;
    api.get('/vendors/' + id)
      .then(data => {
        setForm({
          name: data.name || '', category: data.category || [], status: data.status || 'active', description: data.description || '',
          contactPerson: data.contactPerson || '', email: data.email || '', phone: data.phone || '', altPhone: data.altPhone || '', website: data.website || '',
          address: data.address || { line1: '', line2: '', city: '', state: '', pin: '' },
          gst: data.gst || '', pan: data.pan || '', taxCategory: data.taxCategory || 'Regular', bankName: data.bankName || '', accountNumber: data.accountNumber || '', ifsc: data.ifsc || '',
          rating: data.rating || 0, tags: data.tags || [], notes: data.notes || '',
        });
      })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }));
  const updateAddr = (key, val) => setForm(f => ({ ...f, address: { ...f.address, [key]: val } }));
  const toggleCat = (cat) => setForm(f => ({ ...f, category: f.category.includes(cat) ? f.category.filter(c => c !== cat) : [...f.category, cat] }));

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Vendor name is required'); return; }
    setSaving(true);
    try {
      if (id) {
        await api.put('/vendors/' + id, form);
        toast.success('Vendor updated');
      } else {
        await api.post('/vendors', form);
        toast.success('Vendor added');
      }
      navigate('/vendors');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}>
      <div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} />
    </div>
  );

  const initials = form.name ? form.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?';

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/vendors')} className="p-2 rounded-lg hover:bg-white/5 text-gray-400"><ArrowLeft className="w-5 h-5" /></button>
        <div><h1 className="text-2xl font-bold text-gray-50">{id ? 'Edit Vendor' : 'Add Vendor'}</h1><p className="text-sm text-gray-500">Fill in vendor details below</p></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex gap-2 mb-6 border-b border-dark-border pb-3">
            {TABS.map((t, i) => <button key={t} onClick={() => setTab(i)} className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-all ${tab === i ? 'bg-brand-500/20 text-brand-400' : 'text-gray-500 hover:text-gray-300'}`}>{t}</button>)}
          </div>

          {tab === 0 && (
            <div className="space-y-4 animate-fade-in">
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Vendor Name *</label><input className="input" value={form.name} onChange={e => update('name', e.target.value)} placeholder="Company name" /></div>
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Categories</label><div className="flex flex-wrap gap-2">{CATEGORIES.map(c => <button key={c} onClick={() => toggleCat(c)} className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${form.category.includes(c) ? 'bg-brand-500/20 text-brand-400 border-brand-500/30' : 'border-dark-border text-gray-500 hover:text-gray-300'}`}>{c}</button>)}</div></div>
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Status</label><select className="input" value={form.status} onChange={e => update('status', e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option><option value="pending">Pending</option></select></div>
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Description</label><textarea className="input min-h-[80px]" value={form.description} onChange={e => update('description', e.target.value)} placeholder="Brief description..." /></div>
            </div>
          )}
          {tab === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm font-medium text-gray-300 mb-1 block">Contact Person *</label><input className="input" value={form.contactPerson} onChange={e => update('contactPerson', e.target.value)} /></div>
                <div><label className="text-sm font-medium text-gray-300 mb-1 block">Email *</label><input className="input" type="email" value={form.email} onChange={e => update('email', e.target.value)} /></div>
                <div><label className="text-sm font-medium text-gray-300 mb-1 block">Phone *</label><input className="input" value={form.phone} onChange={e => update('phone', e.target.value)} /></div>
                <div><label className="text-sm font-medium text-gray-300 mb-1 block">Website</label><input className="input" value={form.website} onChange={e => update('website', e.target.value)} /></div>
              </div>
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Address Line 1</label><input className="input" value={form.address.line1} onChange={e => updateAddr('line1', e.target.value)} /></div>
              <div className="grid grid-cols-3 gap-4">
                <div><label className="text-sm font-medium text-gray-300 mb-1 block">City</label><input className="input" value={form.address.city} onChange={e => updateAddr('city', e.target.value)} /></div>
                <div><label className="text-sm font-medium text-gray-300 mb-1 block">State</label><select className="input" value={form.address.state} onChange={e => updateAddr('state', e.target.value)}><option value="">Select</option>{STATES.map(s => <option key={s}>{s}</option>)}</select></div>
                <div><label className="text-sm font-medium text-gray-300 mb-1 block">PIN</label><input className="input" value={form.address.pin} onChange={e => updateAddr('pin', e.target.value)} /></div>
              </div>
            </div>
          )}
          {tab === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm font-medium text-gray-300 mb-1 block">GST Number</label><input className="input font-mono" value={form.gst} onChange={e => update('gst', e.target.value)} placeholder="22AAAAA0000A1Z5" /></div>
                <div><label className="text-sm font-medium text-gray-300 mb-1 block">PAN</label><input className="input font-mono" value={form.pan} onChange={e => update('pan', e.target.value)} /></div>
                <div><label className="text-sm font-medium text-gray-300 mb-1 block">Bank Name</label><input className="input" value={form.bankName} onChange={e => update('bankName', e.target.value)} /></div>
                <div><label className="text-sm font-medium text-gray-300 mb-1 block">IFSC Code</label><input className="input font-mono" value={form.ifsc} onChange={e => update('ifsc', e.target.value)} /></div>
              </div>
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Account Number</label><input className="input font-mono" value={form.accountNumber} onChange={e => update('accountNumber', e.target.value)} /></div>
            </div>
          )}
          {tab === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div><label className="text-sm font-medium text-gray-300 mb-2 block">Rating</label><div className="flex gap-1">{[1,2,3,4,5].map(n => <button key={n} onClick={() => update('rating', n)}><Star className={`w-6 h-6 ${n <= form.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-600'}`} /></button>)}</div></div>
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Internal Notes</label><textarea className="input min-h-[100px]" value={form.notes} onChange={e => update('notes', e.target.value)} /></div>
            </div>
          )}

          <div className="flex gap-3 mt-8 pt-4 border-t border-dark-border">
            <button onClick={handleSave} disabled={saving} className="btn btn-primary"><Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Vendor'}</button>
            <button onClick={() => navigate('/vendors')} className="btn btn-secondary">Cancel</button>
          </div>
        </div>

        {/* Preview */}
        <div className="glass p-6 h-fit sticky top-24">
          <h3 className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-4">Live Preview</h3>
          <div className="text-center mb-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-2xl font-bold text-white mx-auto mb-3">{initials}</div>
            <h4 className="text-lg font-bold text-gray-100">{form.name || 'Vendor Name'}</h4>
            <div className="flex flex-wrap gap-1 justify-center mt-2">{form.category.map(c => <span key={c} className="badge badge-brand text-[10px]">{c}</span>)}</div>
          </div>
          <div className="space-y-2 text-sm">
            {form.contactPerson && <p className="text-gray-400">👤 {form.contactPerson}</p>}
            {form.email && <p className="text-gray-400">✉️ {form.email}</p>}
            {form.phone && <p className="text-gray-400">📞 {form.phone}</p>}
            {form.address?.city && <p className="text-gray-400">📍 {form.address.city}, {form.address.state}</p>}
            {form.rating > 0 && <div className="flex items-center gap-1 justify-center mt-2">{[1,2,3,4,5].map(n => <Star key={n} className={`w-4 h-4 ${n <= form.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-600'}`} />)}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
