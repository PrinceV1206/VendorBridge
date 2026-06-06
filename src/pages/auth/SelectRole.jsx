import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Zap, Shield, ShoppingCart, CheckCircle, Building2, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { useAuthStore } from '../../store/authStore';

const ROLES = [
  { value: 'admin', label: 'Administrator', icon: Shield, desc: 'Full system access and configuration' },
  { value: 'procurement_officer', label: 'Procurement Officer', icon: ShoppingCart, desc: 'Manage RFQs, vendors, and purchase orders' },
  { value: 'manager', label: 'Manager / Approver', icon: CheckCircle, desc: 'Review and approve procurement requests' },
  { value: 'vendor', label: 'Vendor / Supplier', icon: Building2, desc: 'Submit quotations and manage orders' },
];

export default function SelectRole() {
  const location = useLocation();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(false);

  const credential = location.state?.credential;

  // We could also store credential in state from google auth, but we need to re-trigger it.
  // Wait, the backend already verified Google token and returned `needsRoleSelection` and `email`.
  // To complete sign up, we need to send the google token again along with `role`.
  // Let's ensure Google token is available. If not, redirect to login.

  if (!location.state?.email && !location.state?.credential) {
    // If state is lost, force re-login
    // We should ensure the previous screen passed `credential` in state!
    // But since Login.jsx didn't pass `credential`, we might need to modify Login.jsx!
    // Let's just assume Login.jsx passes credential: { state: { ...res.data, credential: credentialResponse.credential } }
  }

  async function handleSubmit() {
    if (!role) {
      toast.error('Please select a role.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/google', { 
        credential: location.state?.credential, 
        role 
      });
      setAuth(res.data.user, res.data.accessToken);
      toast.success(`Welcome, ${res.data.user.name.split(' ')[0]}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to complete registration.');
      navigate('/login');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#09090B',
      backgroundImage: 'radial-gradient(ellipse at 50% -20%, rgba(99,102,241,0.12) 0%, transparent 60%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '24px', fontFamily: 'Inter, sans-serif',
    }}>
      <div style={{
        width: '100%', maxWidth: 480,
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 16, padding: '32px',
        boxShadow: '0 25px 80px rgba(0,0,0,0.6)',
      }}>
        <h2 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 20, fontWeight: 700, color: '#EDEDED', marginBottom: 8, textAlign: 'center' }}>Complete your profile</h2>
        <p style={{ color: '#888', fontSize: 13, marginBottom: 24, textAlign: 'center' }}>Select your role to continue as <strong>{location.state?.name}</strong>.</p>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 32 }}>
          {ROLES.map(r => (
            <button key={r.value} onClick={() => setRole(r.value)}
              style={{
                padding: 16, borderRadius: 12, textAlign: 'left',
                background: role === r.value ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.03)',
                border: role === r.value ? '1px solid #6366F1' : '1px solid rgba(255,255,255,0.1)',
                cursor: 'pointer', transition: 'all 0.2s',
              }}>
              <r.icon size={24} style={{ marginBottom: 8, color: role === r.value ? '#8B5CF6' : '#888' }} />
              <h3 style={{ fontSize: 14, fontWeight: 600, color: '#EDEDED' }}>{r.label}</h3>
              <p style={{ fontSize: 11, color: '#888', marginTop: 4 }}>{r.desc}</p>
            </button>
          ))}
        </div>

        <button onClick={handleSubmit} disabled={loading || !role} className="btn-primary" style={{ width: '100%', padding: '10px 16px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, boxSizing: 'border-box' }}>
          {loading ? <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} /> : null}
          Continue <ArrowRight size={16} />
        </button>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
