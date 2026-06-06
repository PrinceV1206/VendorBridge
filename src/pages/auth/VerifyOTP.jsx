import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function VerifyOTP() {
  const location = useLocation();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const email = location.state?.email;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef([]);

  // Redirect if no email in state
  useEffect(() => {
    if (!email) navigate('/login');
  }, [email, navigate]);

  // Countdown timer for resend button
  useEffect(() => {
    if (resendCooldown <= 0) { setCanResend(true); return; }
    const t = setTimeout(() => setResendCooldown(r => r - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  function handleOtpChange(index, value) {
    // Accept only digits
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    // Auto-advance
    if (digit && index < 5) inputRefs.current[index + 1]?.focus();
    // Auto-submit when all 6 filled
    if (digit && index === 5 && next.every(d => d)) {
      submitOTP(next.join(''));
    }
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      submitOTP(pasted);
    }
  }

  async function submitOTP(code) {
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', { email, otp: code });
      setAuth(res.data.user, res.data.accessToken);
      toast.success('Email verified! Welcome to VendorBridge.');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error || 'Verification failed.';
      toast.error(msg);
      if (err.response?.data?.locked) {
        toast.error('OTP locked. Requesting a new code...');
        await handleResend();
      }
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    try {
      const res = await api.post('/auth/resend-otp', { email });
      toast.success('New code sent to your email.');
      setResendCooldown(60);
      setCanResend(false);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
      if (res.data.devOtp) console.log('[DEV] OTP:', res.data.devOtp);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to resend code.');
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#09090B',
      backgroundImage: 'radial-gradient(ellipse at 50% -20%, rgba(99,102,241,0.12) 0%, transparent 60%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24, fontFamily: 'Inter, sans-serif',
    }}>
      <div style={{
        width: '100%', maxWidth: 400,
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 16, padding: 32,
        boxShadow: '0 25px 80px rgba(0,0,0,0.6)',
        textAlign: 'center',
      }}>
        {/* Icon */}
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'rgba(99,102,241,0.12)',
          border: '1px solid rgba(99,102,241,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 20px',
        }}>
          <ShieldCheck size={26} color="#6366F1" />
        </div>

        <h1 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 22, fontWeight: 700, color: '#EDEDED', letterSpacing: '-0.03em', marginBottom: 8 }}>
          Check your email
        </h1>
        <p style={{ color: '#888', fontSize: 13, marginBottom: 4 }}>
          We sent a 6-digit code to
        </p>
        <p style={{ color: '#EDEDED', fontSize: 14, fontWeight: 600, marginBottom: 28 }}>
          {email}
        </p>

        {/* 6-box OTP input */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 24 }} onPaste={handlePaste}>
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={el => inputRefs.current[i] = el}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={1}
              value={digit}
              onChange={e => handleOtpChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
              style={{
                width: 48, height: 56,
                background: 'rgba(255,255,255,0.04)',
                border: digit ? '1.5px solid rgba(99,102,241,0.6)' : '1px solid rgba(255,255,255,0.1)',
                borderRadius: 10,
                color: '#EDEDED',
                fontSize: 22, fontWeight: 700,
                textAlign: 'center',
                outline: 'none',
                fontFamily: 'JetBrains Mono, monospace',
                transition: 'border-color 150ms ease',
                boxSizing: 'border-box'
              }}
            />
          ))}
        </div>

        <button
          onClick={() => submitOTP(otp.join(''))}
          disabled={loading || otp.some(d => !d)}
          className="btn-primary"
          style={{ width: '100%', padding: '11px 16px', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxSizing: 'border-box' }}
        >
          {loading ? <span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite', display: 'inline-block' }} /> : null}
          {loading ? 'Verifying...' : 'Verify Email'}
        </button>

        <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <RefreshCw size={13} color={canResend ? '#6366F1' : '#444'} />
          {canResend ? (
            <button onClick={handleResend} style={{ background: 'none', border: 'none', color: '#6366F1', fontSize: 13, cursor: 'pointer', fontWeight: 500, padding: 0 }}>
              Resend code
            </button>
          ) : (
            <span style={{ color: '#555', fontSize: 13 }}>
              Resend in <span style={{ color: '#888', fontWeight: 600 }}>{resendCooldown}s</span>
            </span>
          )}
        </div>

        <button
          onClick={() => navigate('/login')}
          style={{ background: 'none', border: 'none', color: '#555', fontSize: 12, cursor: 'pointer', marginTop: 16, display: 'block', width: '100%' }}
        >
          ← Back to sign in
        </button>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
