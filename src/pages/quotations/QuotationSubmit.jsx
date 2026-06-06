import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle, ArrowLeft, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import useStore from '@/stores/useStore';

export default function QuotationSubmit() {
  const { rfqId } = useParams();
  const navigate = useNavigate();
  const currentUser = useStore(s => s.currentUser);
  const [rfq, setRfq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [pricing, setPricing] = useState([]);
  const [form, setForm] = useState({ deliveryTimeline: 'Within 15 days', deliveryTerms: 'Door Delivery', paymentTerms: 'Net 30', warranty: '', notes: '' });

  useEffect(() => {
    api.get(`/rfqs/${rfqId}`)
      .then(res => {
        setRfq(res);
        setPricing(res.lineItems?.map(li => ({ itemId: li.id, unitPrice: 0, gstPercent: 18 })) || []);
      })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [rfqId]);

  const updatePrice = (itemId, field, value) => setPricing(p => p.map(x => x.itemId === itemId ? { ...x, [field]: Number(value) } : x));
  const subtotal = pricing.reduce((s, p) => { const li = rfq?.lineItems?.find(l => l.id === p.itemId); return s + ((li?.qty || 0) * p.unitPrice); }, 0);
  const gstTotal = pricing.reduce((s, p) => { const li = rfq?.lineItems?.find(l => l.id === p.itemId); return s + ((li?.qty || 0) * p.unitPrice * p.gstPercent / 100); }, 0);
  const grandTotal = subtotal + gstTotal;

  const handleSubmit = async () => {
    try {
      const data = { rfqId, vendorId: currentUser?.vendorId || 'vendor-1', status: 'submitted', ...form, lineItems: pricing };
      await api.post('/quotations', data);
      toast.success('Quotation submitted!');
      setSubmitted(true);
    } catch (err) { toast.error(err.message); }
  };

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;
  if (!rfq) return <div className="text-center py-20"><p className="text-gray-400">RFQ not found</p></div>;

  if (submitted) return (
    <div className="animate-fade-in flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-6"><CheckCircle className="w-10 h-10 text-emerald-400" /></div>
        <h2 className="text-2xl font-bold text-gray-50 mb-2">Quotation Submitted!</h2>
        <p className="text-gray-400 mb-6">Your quote has been sent for review.</p>
        <button onClick={() => navigate('/quotations')} className="btn btn-primary">View My Quotations</button>
      </div>
    </div>
  );

  return (
    <div className="animate-fade-in space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"><ArrowLeft className="w-4 h-4" /> Back</button>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* RFQ Details */}
        <div className="lg:col-span-2 card p-5 h-fit lg:sticky lg:top-24">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">RFQ Details</h3>
          <p className="font-mono text-xs text-brand-400">{rfq.number}</p>
          <p className="text-lg font-bold text-gray-100 mt-1">{rfq.title}</p>
          <div className="mt-4 space-y-2">{rfq.lineItems?.map((li, i) => <div key={li.id} className="glass p-3"><p className="text-sm text-gray-200">{li.name}</p><p className="text-xs text-gray-500">{li.qty} {li.unit} · {li.description}</p></div>)}</div>
        </div>

        {/* Form */}
        <div className="lg:col-span-3 space-y-6">
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Pricing</h3>
            <table className="data-table"><thead><tr><th>Item</th><th>Qty</th><th>Unit Price (₹)</th><th>GST %</th><th>Total</th></tr></thead>
              <tbody>{rfq.lineItems?.map(li => { const p = pricing.find(x => x.itemId === li.id) || {}; const total = li.qty * (p.unitPrice || 0) * (1 + (p.gstPercent || 0) / 100); return (
                <tr key={li.id}><td className="text-gray-200">{li.name}</td><td>{li.qty} {li.unit}</td><td><input className="input py-1 w-28 text-sm" type="number" value={p.unitPrice || ''} onChange={e => updatePrice(li.id, 'unitPrice', e.target.value)} /></td><td><select className="input py-1 w-20 text-sm" value={p.gstPercent} onChange={e => updatePrice(li.id, 'gstPercent', e.target.value)}>{[0,5,12,18,28].map(g => <option key={g} value={g}>{g}%</option>)}</select></td><td className="text-gray-200 font-medium">₹{total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td></tr>
              ); })}</tbody>
            </table>
            <div className="mt-4 p-4 glass text-right space-y-1">
              <p className="text-sm text-gray-400">Subtotal: <span className="text-gray-200">₹{subtotal.toLocaleString('en-IN')}</span></p>
              <p className="text-sm text-gray-400">GST: <span className="text-gray-200">₹{gstTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span></p>
              <p className="text-lg font-bold text-brand-400">Grand Total: ₹{grandTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
            </div>
          </div>

          <div className="card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-gray-300">Delivery & Terms</h3>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="text-xs text-gray-500 mb-1 block">Delivery Timeline</label><select className="input" value={form.deliveryTimeline} onChange={e => setForm(f => ({...f, deliveryTimeline: e.target.value}))}>{['Within 7 days','Within 15 days','Within 30 days','Within 60 days'].map(d => <option key={d}>{d}</option>)}</select></div>
              <div><label className="text-xs text-gray-500 mb-1 block">Payment Terms</label><select className="input" value={form.paymentTerms} onChange={e => setForm(f => ({...f, paymentTerms: e.target.value}))}>{['Advance','Net 15','Net 30','Net 45','Net 60'].map(p => <option key={p}>{p}</option>)}</select></div>
            </div>
            <div><label className="text-xs text-gray-500 mb-1 block">Warranty</label><input className="input" value={form.warranty} onChange={e => setForm(f => ({...f, warranty: e.target.value}))} placeholder="e.g., 1 Year on-site warranty" /></div>
            <div><label className="text-xs text-gray-500 mb-1 block">Notes</label><textarea className="input min-h-[80px]" value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} /></div>
          </div>

          <div className="flex gap-3 justify-end">
            <button className="btn btn-secondary">Save as Draft</button>
            <button onClick={handleSubmit} className="btn btn-primary"><Send className="w-4 h-4" /> Submit Quotation</button>
          </div>
        </div>
      </div>
    </div>
  );
}
