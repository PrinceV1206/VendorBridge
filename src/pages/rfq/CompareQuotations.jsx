import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Award, Star, Zap, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import useStore from '@/stores/useStore';

const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');

export default function CompareQuotations() {
  const { id } = useParams();
  const currentUser = useStore(s => s.currentUser);
  const [rfq, setRfq] = useState(null);
  const [quotations, setQuotations] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [showAward, setShowAward] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [highlight, setHighlight] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/rfqs/' + id), api.get('/quotations?rfqId=' + id), api.get('/vendors')])
      .then(([r, q, v]) => { setRfq(r); setQuotations(q.filter(x => x.status !== 'draft')); setVendors(v); })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}><div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} /></div>;
  if (!rfq) return <div className="text-center py-20 text-gray-400">RFQ not found</div>;
  if (quotations.length === 0) return <div className="text-center py-20"><h3 className="text-lg text-gray-400">No quotations to compare</h3><Link to={`/rfq/${id}`} className="text-brand-400 text-sm mt-2 inline-block">← Back to RFQ</Link></div>;

  const calcTotals = (q) => {
    let subtotal = 0, gst = 0;
    q.lineItems?.forEach(li => {
      const rli = rfq.lineItems?.find(r => r.id === li.itemId);
      const qty = rli?.qty || 0;
      subtotal += qty * li.unitPrice;
      gst += qty * li.unitPrice * li.gstPercent / 100;
    });
    return { subtotal, gst, grand: subtotal + gst };
  };

  const totals = quotations.map(q => ({ ...q, vendor: vendors.find(v => v.id === q.vendorId), ...calcTotals(q) }));
  const lowestTotal = Math.min(...totals.map(t => t.grand));
  const highestTotal = Math.max(...totals.map(t => t.grand));
  const fastestDelivery = totals.reduce((best, t) => { const d = parseInt(t.deliveryTimeline) || 999; return d < best ? d : best; }, 999);
  const savings = selectedVendor ? highestTotal - (totals.find(t => t.vendorId === selectedVendor)?.grand || 0) : 0;

  const handleAward = async () => {
    try {
      const t = totals.find(x => x.vendorId === selectedVendor);
      await api.post('/quotations/' + t.id + '/award', { remarks });
      toast.success('Sent for approval!');
      setShowAward(false);
    } catch (err) { toast.error(err.message); }
  };

  const maxRating = Math.max(...totals.map(t => t.vendor?.rating || 0));
  const scored = totals.map(t => {
    const priceScore = lowestTotal > 0 ? (lowestTotal / t.grand) * 50 : 50;
    const delDays = parseInt(t.deliveryTimeline) || 30;
    const delScore = fastestDelivery > 0 ? (fastestDelivery / delDays) * 30 : 30;
    const ratingScore = maxRating > 0 ? ((t.vendor?.rating || 0) / maxRating) * 20 : 20;
    return { ...t, score: Math.round(priceScore + delScore + ratingScore) };
  }).sort((a, b) => b.score - a.score);

  const canAward = ['admin', 'procurement_officer'].includes(currentUser?.role);

  return (
    <div className="animate-fade-in space-y-6">
      <Link to={`/rfq/${id}`} className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"><ArrowLeft className="w-4 h-4" /> Back to RFQ</Link>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-gray-50">Compare Quotations</h1><p className="text-sm text-gray-500">{rfq.number} — {rfq.title}</p></div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
            <input type="checkbox" checked={highlight} onChange={e => setHighlight(e.target.checked)} className="w-4 h-4 rounded text-brand-500" />
            Highlight Best
          </label>
          {canAward && <button onClick={() => setShowAward(true)} disabled={!selectedVendor} className="btn btn-primary disabled:opacity-40"><Award className="w-4 h-4" /> Award Vendor</button>}
        </div>
      </div>

      {selectedVendor && savings > 0 && (
        <div className="glass p-4 border-l-4 border-emerald-500 animate-fade-in">
          <p className="text-sm text-emerald-400">💰 By selecting <strong>{totals.find(t => t.vendorId === selectedVendor)?.vendor?.name}</strong>, you save <strong>{fmt(savings)}</strong> vs highest quote ({Math.round((savings / highestTotal) * 100)}% savings)</p>
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-dark-border">
              <th className="p-4 text-left text-gray-500 font-medium w-[200px] min-w-[200px] sticky left-0 bg-dark-card z-10">Criteria</th>
              {scored.map(t => (
                <th key={t.id} className={`p-4 text-center min-w-[200px] ${selectedVendor === t.vendorId ? 'bg-brand-500/10' : ''}`}>
                  <div className="flex flex-col items-center gap-2">
                    <label className="cursor-pointer">
                      <input type="radio" name="vendor" value={t.vendorId} checked={selectedVendor === t.vendorId} onChange={() => setSelectedVendor(t.vendorId)} className="sr-only" />
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold border-2 transition-all ${selectedVendor === t.vendorId ? 'border-brand-500 bg-brand-500/20 text-brand-400' : 'border-dark-border bg-dark-surface text-gray-400'}`}>{t.vendor?.name?.[0]}</div>
                    </label>
                    <p className="font-semibold text-gray-200">{t.vendor?.name}</p>
                    <div className="flex items-center gap-1"><Star className="w-3 h-3 text-amber-400 fill-amber-400" /><span className="text-xs text-gray-400">{t.vendor?.rating}</span></div>
                    <div className="flex gap-1 flex-wrap justify-center">
                      {highlight && t.grand === lowestTotal && <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-medium">💰 Best Price</span>}
                      {highlight && parseInt(t.deliveryTimeline) === fastestDelivery && <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-medium">⚡ Fastest</span>}
                      {highlight && t.score === scored[0].score && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-medium">⭐ Recommended</span>}
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="bg-dark-surface/50"><td colSpan={scored.length + 1} className="p-3 text-xs uppercase tracking-wider text-gray-500 font-semibold sticky left-0">Pricing</td></tr>
            {rfq.lineItems?.map(li => (
              <tr key={li.id} className="border-b border-dark-border/50">
                <td className="p-3 text-gray-400 sticky left-0 bg-dark-card">{li.name} <span className="text-gray-600">({li.qty} {li.unit})</span></td>
                {scored.map(t => {
                  const qli = t.lineItems?.find(x => x.itemId === li.id);
                  const unitPrice = qli?.unitPrice || 0;
                  const rowTotal = li.qty * unitPrice * (1 + (qli?.gstPercent || 0) / 100);
                  const lowestUP = Math.min(...scored.map(s => { const x = s.lineItems?.find(l => l.itemId === li.id); return x?.unitPrice || Infinity; }));
                  const highestUP = Math.max(...scored.map(s => { const x = s.lineItems?.find(l => l.itemId === li.id); return x?.unitPrice || 0; }));
                  const isLowest = highlight && unitPrice === lowestUP && unitPrice > 0;
                  const isHighest = highlight && unitPrice === highestUP && scored.length > 1;
                  return (
                    <td key={t.id} className={`p-3 text-center ${isLowest ? 'bg-emerald-500/5' : isHighest ? 'bg-red-500/5' : ''} ${selectedVendor === t.vendorId ? 'bg-brand-500/5' : ''}`}>
                      <p className="text-gray-200">{fmt(unitPrice)} <span className="text-gray-600 text-xs">+{qli?.gstPercent}%</span></p>
                      <p className="text-xs text-gray-500">{fmt(rowTotal)}</p>
                      {isLowest && <span className="text-[10px] text-emerald-400 font-medium">Lowest</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr className="border-t-2 border-dark-border">
              <td className="p-3 font-semibold text-gray-300 sticky left-0 bg-dark-card">Subtotal</td>
              {scored.map(t => <td key={t.id} className={`p-3 text-center text-gray-200 ${selectedVendor === t.vendorId ? 'bg-brand-500/5' : ''}`}>{fmt(t.subtotal)}</td>)}
            </tr>
            <tr><td className="p-3 text-gray-400 sticky left-0 bg-dark-card">GST</td>{scored.map(t => <td key={t.id} className={`p-3 text-center text-gray-400 ${selectedVendor === t.vendorId ? 'bg-brand-500/5' : ''}`}>{fmt(t.gst)}</td>)}</tr>
            <tr className="bg-dark-surface/50">
              <td className="p-4 font-bold text-gray-200 text-base sticky left-0 bg-dark-card">GRAND TOTAL</td>
              {scored.map(t => (
                <td key={t.id} className={`p-4 text-center ${t.grand === lowestTotal && highlight ? 'bg-emerald-500/10' : ''} ${selectedVendor === t.vendorId ? 'bg-brand-500/10' : ''}`}>
                  <p className="text-lg font-bold text-gray-100">{fmt(t.grand)}</p>
                  {highlight && t.grand === lowestTotal && <span className="badge badge-success text-[10px] mt-1">Best Price</span>}
                </td>
              ))}
            </tr>
            <tr className="bg-dark-surface/50"><td colSpan={scored.length + 1} className="p-3 text-xs uppercase tracking-wider text-gray-500 font-semibold sticky left-0">Terms</td></tr>
            <tr className="border-b border-dark-border/50"><td className="p-3 text-gray-400 sticky left-0 bg-dark-card">Delivery</td>{scored.map(t => <td key={t.id} className="p-3 text-center text-gray-300">{t.deliveryTimeline} {highlight && parseInt(t.deliveryTimeline) === fastestDelivery && <span className="text-blue-400 text-[10px]">⚡</span>}</td>)}</tr>
            <tr className="border-b border-dark-border/50"><td className="p-3 text-gray-400 sticky left-0 bg-dark-card">Payment</td>{scored.map(t => <td key={t.id} className="p-3 text-center text-gray-300">{t.paymentTerms}</td>)}</tr>
            <tr><td className="p-3 text-gray-400 sticky left-0 bg-dark-card">Warranty</td>{scored.map(t => <td key={t.id} className="p-3 text-center text-gray-300">{t.warranty || 'N/A'}</td>)}</tr>
          </tbody>
        </table>
      </div>

      <div className="card p-6">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">Vendor Scoring <span className="text-xs text-gray-500 font-normal ml-2">Price 50% · Delivery 30% · Rating 20%</span></h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {scored.map((t, i) => (
            <div key={t.id} className={`glass p-5 text-center transition-all ${i === 0 ? 'ring-2 ring-amber-500/40 border-amber-500/30' : ''} ${selectedVendor === t.vendorId ? 'ring-2 ring-brand-500' : ''}`}>
              <div className="w-14 h-14 rounded-full mx-auto mb-3 flex items-center justify-center relative">
                <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56"><circle cx="28" cy="28" r="24" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" /><circle cx="28" cy="28" r="24" fill="none" stroke={i === 0 ? '#F59E0B' : '#6366F1'} strokeWidth="4" strokeDasharray={`${(t.score / 100) * 150.8} 150.8`} strokeLinecap="round" /></svg>
                <span className="absolute text-lg font-bold text-gray-100">{t.score}</span>
              </div>
              <p className="font-semibold text-gray-200">{t.vendor?.name}</p>
              {i === 0 && <span className="badge badge-warning text-[10px] mt-2">Recommended</span>}
            </div>
          ))}
        </div>
      </div>

      {showAward && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowAward(false)}>
          <div className="glass p-6 w-full max-w-md animate-scale-in" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-50 mb-4">Award to Vendor</h3>
            <div className="glass p-4 mb-4">
              <p className="text-gray-200 font-medium">{totals.find(t => t.vendorId === selectedVendor)?.vendor?.name}</p>
              <p className="text-xl font-bold text-brand-400 mt-1">{fmt(totals.find(t => t.vendorId === selectedVendor)?.grand)}</p>
            </div>
            <div className="mb-4"><label className="text-sm text-gray-400 mb-1 block">Remarks</label><textarea className="input min-h-[80px]" value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Justification for selection..." /></div>
            <div className="flex gap-3"><button onClick={() => setShowAward(false)} className="btn btn-secondary flex-1">Cancel</button><button onClick={handleAward} className="btn btn-primary flex-1"><Award className="w-4 h-4" /> Send for Approval</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
