import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { Eye, EyeOff, Mail, Lock, Zap } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/api';
import toast from 'react-hot-toast';

// Demo role quick-access config
const DEMO_ROLES = [
  { label: 'Admin', email: 'admin@vendorbridge.com', password: 'admin123', color: 'rgba(239,68,68,0.15)', border: 'rgba(239,68,68,0.3)', text: '#FCA5A5' },
  { label: 'Officer', email: 'officer@vendorbridge.com', password: 'officer123', color: 'rgba(99,102,241,0.15)', border: 'rgba(99,102,241,0.3)', text: '#A5B4FC' },
  { label: 'Manager', email: 'manager@vendorbridge.com', password: 'manager123', color: 'rgba(245,158,11,0.15)', border: 'rgba(245,158,11,0.3)', text: '#FCD34D' },
  { label: 'Vendor', email: 'vendor@techsupply.com', password: 'vendor123', color: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.3)', text: '#6EE7B7' },
];

export default function Login() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });

      if (res.data.verificationRequired) {
        toast.error(res.data.error || 'Please verify your email first.');
        navigate('/verify-otp', { state: { email, fromLogin: true } });
        return;
      }

      setAuth(res.data.user, res.data.accessToken);
      toast.success(`Welcome back, ${res.data.user.name.split(' ')[0]}!`);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed. Please try again.';
      if (err.response?.data?.verificationRequired) {
        toast.error('Please verify your email.');
        navigate('/verify-otp', { state: { email } });
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }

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

  function fillDemo(role) {
    setEmail(role.email);
    setPassword(role.password);
  }

  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || 'dummy'}>
      {/* Full-screen dark bg with ambient glow */}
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
          <p style={{ color: '#555555', fontSize: 13 }}>Procurement. Simplified. Powerful.</p>
        </div>

        {/* Glass Card */}
        <div style={{
          width: '100%', maxWidth: 420,
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 16,
          padding: '32px',
          boxShadow: '0 25px 80px rgba(0,0,0,0.6)',
        }}>
          <h1 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 22, fontWeight: 700, color: '#EDEDED', marginBottom: 4, letterSpacing: '-0.03em' }}>
            Sign in
          </h1>
          <p style={{ color: '#888', fontSize: 13, marginBottom: 24 }}>
            Enter your credentials to access your workspace.
          </p>

          {/* Google Sign In */}
          <div style={{ marginBottom: 20 }}>
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => toast.error('Google sign-in failed.')}
              theme="filled_black"
              shape="rectangular"
              size="large"
              width="356"
              text="signin_with"
            />
          </div>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
            <span style={{ color: '#555', fontSize: 12 }}>or continue with email</span>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
          </div>

          {/* Email/Password Form */}
          <form onSubmit={handleSubmit}>
            {/* Email */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', color: '#888', fontSize: 12, fontWeight: 500, marginBottom: 6 }}>
                Email address
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#555' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 36, width: '100%', boxSizing: 'border-box' }}
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <label style={{ color: '#888', fontSize: 12, fontWeight: 500 }}>Password</label>
                <Link to="/forgot-password" style={{ color: '#6366F1', fontSize: 12, textDecoration: 'none' }}>
                  Forgot password?
                </Link>
              </div>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#555' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 36, paddingRight: 40, width: '100%', boxSizing: 'border-box' }}
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#555', padding: 0 }}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
              style={{ width: '100%', marginTop: 20, padding: '10px 16px', fontSize: 14, justifyContent: 'center', display: 'flex', alignItems: 'center', gap: 8, boxSizing: 'border-box' }}
            >
              {loading ? (
                <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
              ) : null}
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          {/* Register link */}
          <p style={{ textAlign: 'center', marginTop: 20, color: '#555', fontSize: 13 }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: '#6366F1', textDecoration: 'none', fontWeight: 500 }}>
              Create one
            </Link>
          </p>

          {/* Demo Access Section */}
          <div style={{ marginTop: 28, borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 20 }}>
            <p style={{ color: '#444', fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 12, textAlign: 'center' }}>
              ⚡ Quick Demo Access
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {DEMO_ROLES.map(role => (
                <button
                  key={role.label}
                  onClick={() => fillDemo(role)}
                  style={{
                    background: role.color,
                    border: `1px solid ${role.border}`,
                    borderRadius: 8,
                    padding: '7px 12px',
                    color: role.text,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontFamily: 'Inter, sans-serif',
                    transition: 'all 150ms ease',
                  }}
                >
                  {role.label}
                </button>
              ))}
            </div>
            <p style={{ color: '#333', fontSize: 11, textAlign: 'center', marginTop: 8 }}>
              Click a role to auto-fill credentials
            </p>
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </GoogleOAuthProvider>
  );
}
