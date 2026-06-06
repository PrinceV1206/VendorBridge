import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft, ArrowRight, Check, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';

const UNITS = ['Pcs', 'Kg', 'Litre', 'Box', 'Set', 'MT', 'Hours', 'L', 'm²'];
const PRIORITIES = [{ v: 'low', c: 'border-gray-500 text-gray-400' }, { v: 'medium', c: 'border-blue-500 text-blue-400' }, { v: 'high', c: 'border-amber-500 text-amber-400' }, { v: 'urgent', c: 'border-red-500 text-red-400' }];

export default function CreateRFQ() {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ title: '', category: 'Products', description: '', priority: 'medium', submissionDeadline: '', deliveryDate: '', budgetEstimate: '', specialInstructions: '', terms: '' });
  const [items, setItems] = useState([{ id: 1, name: '', description: '', qty: 1, unit: 'Pcs', estUnitPrice: 0, hsn: '' }]);
  const [selectedVendors, setSelectedVendors] = useState([]);
  const [vendorSearch, setVendorSearch] = useState('');

  useEffect(() => {
    api.get('/vendors')
      .then(res => setVendors(res.filter(v => v.status === 'active')))
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const addItem = () => setItems(i => [...i, { id: Date.now(), name: '', description: '', qty: 1, unit: 'Pcs', estUnitPrice: 0, hsn: '' }]);
  const removeItem = (id) => setItems(i => i.filter(x => x.id !== id));
  const updateItem = (id, k, v) => setItems(i => i.map(x => x.id === id ? { ...x, [k]: v } : x));
  const toggleVendor = (vid) => setSelectedVendors(s => s.includes(vid) ? s.filter(v => v !== vid) : [...s, vid]);
  const totalEst = items.reduce((s, i) => s + (i.qty * i.estUnitPrice), 0);

  const handlePublish = async (status) => {
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    
    try {
      const data = {
        ...form,
        status,
        budgetEstimate: Number(form.budgetEstimate) || 0,
        vendors: selectedVendors,
        lineItems: items.map((it, i) => ({
          id: `li-new-${i}`,
          name: it.name,
          description: it.description,
          qty: Number(it.qty),
          unit: it.unit,
          estUnitPrice: Number(it.estUnitPrice),
          hsn: it.hsn
        }))
      };
      
      await api.post('/rfqs', data);
      toast.success(status === 'open' ? 'RFQ published!' : 'RFQ saved as draft');
      navigate('/rfq');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const STEPS = ['RFQ Details', 'Line Items', 'Vendors & Terms'];

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center gap-3"><button onClick={() => navigate('/rfq')} className="p-2 rounded-lg hover:bg-white/5 text-gray-400"><ArrowLeft className="w-5 h-5" /></button><div><h1 className="text-2xl font-bold text-gray-50">Create RFQ</h1><p className="text-sm text-gray-500">Step {step + 1} of 3 — {STEPS[step]}</p></div></div>

      {/* Progress */}
      <div className="flex gap-2">{STEPS.map((s, i) => <div key={s} className="flex-1 flex items-center gap-2"><div className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${i <= step ? 'bg-brand-500' : 'bg-dark-border'}`} /><span className="text-xs text-gray-500 hidden sm:inline">{s}</span></div>)}</div>

      <div className="card p-6">
        {step === 0 && (
          <div className="space-y-5 animate-fade-in max-w-2xl">
            <div><label className="text-sm font-medium text-gray-300 mb-1 block">RFQ Title *</label><input className="input text-lg" value={form.title} onChange={e => update('title', e.target.value)} placeholder="e.g., Laptop Procurement Q1" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Category *</label><select className="input" value={form.category} onChange={e => update('category', e.target.value)}><option>Products</option><option>Services</option><option>Both</option></select></div>
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Priority *</label><div className="flex gap-2">{PRIORITIES.map(p => <button key={p.v} onClick={() => update('priority', p.v)} className={`flex-1 py-2 rounded-lg border text-xs font-medium capitalize transition-all ${form.priority === p.v ? p.c + ' bg-white/5' : 'border-dark-border text-gray-500'}`}>{p.v}</button>)}</div></div>
            </div>
            <div><label className="text-sm font-medium text-gray-300 mb-1 block">Description *</label><textarea className="input min-h-[100px]" value={form.description} onChange={e => update('description', e.target.value)} placeholder="Detailed requirements..." /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Submission Deadline *</label><input className="input" type="date" value={form.submissionDeadline} onChange={e => update('submissionDeadline', e.target.value)} /></div>
              <div><label className="text-sm font-medium text-gray-300 mb-1 block">Budget Estimate (₹)</label><input className="input" type="number" value={form.budgetEstimate} onChange={e => update('budgetEstimate', e.target.value)} placeholder="Optional" /></div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="animate-fade-in space-y-4">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>#</th><th>Item Name *</th><th>Description</th><th>Qty *</th><th>Unit</th><th>Est. Price</th><th>HSN</th><th></th></tr></thead>
                <tbody>
                  {items.map((item, i) => (
                    <tr key={item.id} className="animate-fade-in">
                      <td className="text-gray-500">{i + 1}</td>
                      <td><input className="input py-1.5 text-sm" value={item.name} onChange={e => updateItem(item.id, 'name', e.target.value)} placeholder="Item name" /></td>
                      <td><input className="input py-1.5 text-sm" value={item.description} onChange={e => updateItem(item.id, 'description', e.target.value)} /></td>
                      <td><input className="input py-1.5 text-sm w-20" type="number" min="1" value={item.qty} onChange={e => updateItem(item.id, 'qty', e.target.value)} /></td>
                      <td><select className="input py-1.5 text-sm w-24" value={item.unit} onChange={e => updateItem(item.id, 'unit', e.target.value)}>{UNITS.map(u => <option key={u}>{u}</option>)}</select></td>
                      <td><input className="input py-1.5 text-sm w-28" type="number" value={item.estUnitPrice} onChange={e => updateItem(item.id, 'estUnitPrice', e.target.value)} /></td>
                      <td><input className="input py-1.5 text-sm w-24" value={item.hsn} onChange={e => updateItem(item.id, 'hsn', e.target.value)} /></td>
                      <td><button onClick={() => removeItem(item.id)} className="p-1 text-gray-500 hover:text-red-400"><Trash2 className="w-4 h-4" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between">
              <button onClick={addItem} className="btn btn-secondary btn-sm"><Plus className="w-4 h-4" /> Add Item</button>
              <div className="text-sm text-gray-400">{items.length} items · Est. Total: <span className="text-gray-200 font-semibold">₹{totalEst.toLocaleString('en-IN')}</span></div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="animate-fade-in grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-gray-300 mb-3">Select Vendors</h3>
              <input className="input mb-3" placeholder="Search vendors..." value={vendorSearch} onChange={e => setVendorSearch(e.target.value)} />
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {vendors.filter(v => v.name.toLowerCase().includes(vendorSearch.toLowerCase())).map(v => (
                  <label key={v.id} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${selectedVendors.includes(v.id) ? 'border-brand-500/30 bg-brand-500/10' : 'border-dark-border hover:bg-white/5'}`}>
                    <input type="checkbox" checked={selectedVendors.includes(v.id)} onChange={() => toggleVendor(v.id)} className="w-4 h-4 rounded text-brand-500" />
                    <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center text-xs font-bold text-brand-300">{v.name[0]}</div>
                    <div><p className="text-sm text-gray-200">{v.name}</p><p className="text-xs text-gray-500">{v.category?.join(', ')}</p></div>
                  </label>
                ))}
              </div>
              {selectedVendors.length > 0 && <p className="text-xs text-gray-500 mt-2">{selectedVendors.length} vendor(s) selected</p>}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-300 mb-3">Terms & Conditions</h3>
              <textarea className="input min-h-[200px]" value={form.terms} onChange={e => update('terms', e.target.value)} placeholder="Payment terms, delivery terms, warranties..." />
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between mt-8 pt-4 border-t border-dark-border">
          <button onClick={() => step > 0 && setStep(s => s - 1)} disabled={step === 0} className="btn btn-secondary disabled:opacity-30"><ArrowLeft className="w-4 h-4" /> Back</button>
          <div className="flex gap-3">
            {step === 2 ? (
              <>
                <button onClick={() => handlePublish('draft')} className="btn btn-secondary"><Save className="w-4 h-4" /> Save Draft</button>
                <button onClick={() => handlePublish('open')} className="btn btn-primary"><Check className="w-4 h-4" /> Publish RFQ</button>
              </>
            ) : (
              <button onClick={() => setStep(s => s + 1)} className="btn btn-primary">Next <ArrowRight className="w-4 h-4" /></button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
