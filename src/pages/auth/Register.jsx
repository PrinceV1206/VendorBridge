import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, Mail, Lock, User, Building2, Shield, ShoppingCart, CheckCircle, ArrowRight, ArrowLeft } from 'lucide-react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import api from '../../lib/api';

const STEPS = ['Account', 'Organization', 'Role'];
const ROLES = [
  { value: 'admin', label: 'Administrator', icon: Shield, desc: 'Full system access and configuration', color: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-400' },
  { value: 'procurement_officer', label: 'Procurement Officer', icon: ShoppingCart, desc: 'Manage RFQs, vendors, and purchase orders', color: 'border-blue-500/40 bg-blue-500/10 text-blue-400' },
  { value: 'manager', label: 'Manager / Approver', icon: CheckCircle, desc: 'Review and approve procurement requests', color: 'border-amber-500/40 bg-amber-500/10 text-amber-400' },
  { value: 'vendor', label: 'Vendor / Supplier', icon: Building2, desc: 'Submit quotations and manage orders', color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400' },
];

export default function Register() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', organizationName: '', role: '' });
  const [errors, setErrors] = useState({});

  const update = (field, value) => { setForm(f => ({ ...f, [field]: value })); setErrors(e => ({ ...e, [field]: '' })); };

  const validateStep = () => {
    const e = {};
    if (step === 0) {
      if (!form.name.trim()) e.name = 'Name is required';
      if (!form.email.trim()) e.email = 'Email is required';
      else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Invalid email';
      if (!form.password) e.password = 'Password is required';
      else if (form.password.length < 8) e.password = 'Min 8 characters';
      if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    }
    if (step === 1) {
      if (!form.organizationName.trim()) e.organizationName = 'Company name is required';
    }
    if (step === 2) {
      if (!form.role) e.role = 'Select a role';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = async () => {
    if (!validateStep()) return;
    if (step === 2) {
      setLoading(true);
      try {
        const payload = {
          name: form.name,
          email: form.email,
          password: form.password,
          organizationName: form.organizationName,
          role: form.role,
        };
        const res = await api.post('/auth/register', payload);
        toast.success(res.data.message || 'Account created successfully!');
        
        if (res.data.verificationRequired) {
          navigate('/verify-otp', { state: { email: form.email } });
        } else {
          navigate('/login');
        }
      } catch (err) {
        toast.error(err.response?.data?.error || 'Failed to register account.');
      } finally {
        setLoading(false);
      }
    } else {
      setStep(s => s + 1);
    }
  };

  async function handleGoogleSuccess(credentialResponse) {
    setLoading(true);
    try {
      const res = await api.post('/auth/google', { credential: credentialResponse.credential });

      if (res.data.needsRoleSelection) {
        navigate('/select-role', { state: { ...res.data, credential: credentialResponse.credential } });
        return;
      }

      setAuth(res.data.user, res.data.accessToken);
      toast.success(`Welcome, ${res.data.user.name.split(' ')[0]}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || 'dummy'}>
      <div style={{
        minHeight: '100vh',
      background: '#09090B',
      backgroundImage: 'radial-gradient(ellipse at 50% -20%, rgba(99,102,241,0.12) 0%, transparent 60%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      fontFamily: 'Inter, sans-serif',
    }}>

      {/* Logo */}
      <div style={{ marginBottom: '32px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <div style={{
            width: 36, height: 36, borderRadius: 8,
            background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={20} color="white" />
          </div>
          <span style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 22, fontWeight: 700, color: '#EDEDED' }}>
            VendorBridge
          </span>
        </div>
      </div>

      {/* Glass Card */}
      <div style={{
        width: '100%', maxWidth: 480,
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 16,
        padding: '32px',
        boxShadow: '0 25px 80px rgba(0,0,0,0.6)',
      }}>
        {/* Progress bar */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= step ? '#6366F1' : 'rgba(255,255,255,0.1)', transition: 'background 0.3s' }} />
          ))}
        </div>
        <p style={{ fontSize: 13, color: '#888', marginBottom: 24 }}>Step {step + 1} of 3 — {STEPS[step]}</p>

        {step === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 20, fontWeight: 700, color: '#EDEDED', marginBottom: 8 }}>Account Details</h2>

            {/* Google Sign Up */}
            <div style={{ marginBottom: 4 }}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => toast.error('Google sign-in failed.')}
                theme="filled_black"
                shape="rectangular"
                size="large"
                width="416"
                text="signup_with"
              />
            </div>

            {/* Divider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '8px 0' }}>
              <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
              <span style={{ color: '#555', fontSize: 12 }}>or register with email</span>
              <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
            </div>

            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 12, fontWeight: 500, marginBottom: 6 }}>Full Name *</label>
              <div style={{ position: 'relative' }}>
                <User size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#555' }} />
                <input className="input" style={{ paddingLeft: 36, width: '100%', boxSizing: 'border-box' }} value={form.name} onChange={e => update('name', e.target.value)} placeholder="John Doe" />
              </div>
              {errors.name && <p style={{ color: '#FCA5A5', fontSize: 12, marginTop: 4 }}>{errors.name}</p>}
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 12, fontWeight: 500, marginBottom: 6 }}>Work Email *</label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#555' }} />
                <input className="input" style={{ paddingLeft: 36, width: '100%', boxSizing: 'border-box' }} type="email" value={form.email} onChange={e => update('email', e.target.value)} placeholder="you@company.com" />
              </div>
              {errors.email && <p style={{ color: '#FCA5A5', fontSize: 12, marginTop: 4 }}>{errors.email}</p>}
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 12, fontWeight: 500, marginBottom: 6 }}>Password *</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#555' }} />
                <input className="input" style={{ paddingLeft: 36, width: '100%', boxSizing: 'border-box' }} type="password" value={form.password} onChange={e => update('password', e.target.value)} placeholder="Min 8 characters" />
              </div>
              {errors.password && <p style={{ color: '#FCA5A5', fontSize: 12, marginTop: 4 }}>{errors.password}</p>}
            </div>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 12, fontWeight: 500, marginBottom: 6 }}>Confirm Password *</label>
              <input className="input" style={{ width: '100%', boxSizing: 'border-box' }} type="password" value={form.confirmPassword} onChange={e => update('confirmPassword', e.target.value)} placeholder="Re-enter password" />
              {errors.confirmPassword && <p style={{ color: '#FCA5A5', fontSize: 12, marginTop: 4 }}>{errors.confirmPassword}</p>}
            </div>
          </div>
        )}

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 20, fontWeight: 700, color: '#EDEDED', marginBottom: 8 }}>Organization</h2>
            <div>
              <label style={{ display: 'block', color: '#888', fontSize: 12, fontWeight: 500, marginBottom: 6 }}>Company Name *</label>
              <input className="input" style={{ width: '100%', boxSizing: 'border-box' }} value={form.organizationName} onChange={e => update('organizationName', e.target.value)} placeholder="Acme Corp" />
              {errors.organizationName && <p style={{ color: '#FCA5A5', fontSize: 12, marginTop: 4 }}>{errors.organizationName}</p>}
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 20, fontWeight: 700, color: '#EDEDED', marginBottom: 8 }}>Select Role</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {ROLES.map(r => (
                <button key={r.value} onClick={() => update('role', r.value)}
                  style={{
                    padding: 16, borderRadius: 12, textAlign: 'left',
                    background: form.role === r.value ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.03)',
                    border: form.role === r.value ? '1px solid #6366F1' : '1px solid rgba(255,255,255,0.1)',
                    cursor: 'pointer', transition: 'all 0.2s',
                  }}>
                  <r.icon size={24} style={{ marginBottom: 8, color: form.role === r.value ? '#8B5CF6' : '#888' }} />
                  <h3 style={{ fontSize: 14, fontWeight: 600, color: '#EDEDED' }}>{r.label}</h3>
                  <p style={{ fontSize: 11, color: '#888', marginTop: 4 }}>{r.desc}</p>
                </button>
              ))}
            </div>
            {errors.role && <p style={{ color: '#FCA5A5', fontSize: 12, marginTop: 4 }}>{errors.role}</p>}
          </div>
        )}

        {/* Navigation Buttons */}
        <div style={{ display: 'flex', gap: 12, marginTop: 32 }}>
          {step > 0 && (
            <button onClick={() => setStep(s => s - 1)} className="btn-secondary" style={{ flex: 1, padding: '10px 16px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
              <ArrowLeft size={16} /> Back
            </button>
          )}
          <button onClick={handleNext} disabled={loading} className="btn-primary" style={{ flex: 1, padding: '10px 16px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
            {loading ? <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} /> : null}
            {step === 2 ? 'Create Account' : 'Next'} <ArrowRight size={16} />
          </button>
        </div>

        {step < 2 && (
          <p style={{ textAlign: 'center', marginTop: 20, color: '#555', fontSize: 13 }}>
            Already have an account? <Link to="/login" style={{ color: '#6366F1', textDecoration: 'none', fontWeight: 500 }}>Sign in</Link>
          </p>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
    </GoogleOAuthProvider>
  );
}
